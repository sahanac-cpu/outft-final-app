import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AnalysisResult, Post } from './data';
import { supabase } from './supabase';
import * as api from './api';
import { Linking } from 'react-native';
import { updateWidget } from './widget';

const LIVE_KEY = 'outft.live-cache.v1';

export type ScreenKey =
  | 'signin' | 'home' | 'camera' | 'twins' | 'profile' | 'dna' | 'wrapped'
  | 'premium' | 'messages' | 'activity' | 'postDetail' | 'collection'
  | 'chat' | 'comments' | 'otherProfile';

export interface LatestOutfit {
  id: string;
  photoUri: string;
  result: AnalysisResult;
  category: string;
  capturedAt: string;
}

export interface SentMessage { person: string; text: string; time: string }

interface PersistedState {
  signedIn: boolean;
  guestMode: boolean;
  email: string;
  profileName: string;
  streak: number;
  outfitCount: number; // captures made in-app, added to base 87
  latestOutfit: LatestOutfit | null;
  following: string[];
  isPremium: boolean;
  collections: Record<string, number>; // board name -> seed count from the demo
  savedPosts: Record<string, Post[]>; // board name -> posts the user actually saved
  captures: LatestOutfit[]; // every analyzed outfit, newest first
  sentMessages: SentMessage[];
}

const DEFAULT_STATE: PersistedState = {
  signedIn: false,
  guestMode: false,
  email: '',
  profileName: '',
  streak: 0,
  outfitCount: 0,
  latestOutfit: null,
  following: [],
  isPremium: false,
  collections: { 'Night out': 12, Work: 8, Gym: 5, Inspo: 24 },
  savedPosts: { 'Night out': [], Work: [], Gym: [], Inspo: [] },
  captures: [],
  sentMessages: [],
};

const STORAGE_KEY = 'outft.app-state.v2';

// Navigation params passed alongside screen changes
export interface NavParams {
  post?: import('./data').Post;
  personKey?: string;
  commentsKey?: string;
  collectionName?: string;
  userId?: string;
  username?: string;
}

export interface LiveData {
  userId: string | null;
  username: string;
  streakInfo: api.Streak;
  dna: api.Dna | null;
  feedPosts: Post[];
  feedItems: api.FeedItem[];
  twins: api.Twin[];
  recs: api.Recs | null;
  myPosts: Post[];
  saved: Record<string, Post[]>;
  loading: boolean;
}
const EMPTY_LIVE: LiveData = {
  userId: null, username: '', streakInfo: { current: 0, longest: 0, last_logged_on: null, logged_today: false },
  dna: null, feedPosts: [], feedItems: [], twins: [], recs: null, myPosts: [], saved: {}, loading: false,
};

interface AppContextValue extends PersistedState {
  live: LiveData;
  refreshAll: () => Promise<void>;
  onSignedIn: (userId: string) => Promise<void>;
  logout: () => Promise<void>;
  screen: ScreenKey;
  params: NavParams;
  navigate: (s: ScreenKey, params?: NavParams) => void;
  goBack: () => void;
  update: (patch: Partial<PersistedState>) => void;
  toggleFollow: (personKey: string) => void;
  savePost: (post: Post, collection: string) => void;
  unsavePost: (post: Post, collection: string) => void;
  isPostSaved: (post: Post) => string | null;
  toast: string | null;
  showToast: (msg: string) => void;
  hydrated: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [screen, setScreen] = useState<ScreenKey>('signin');
  const [params, setParams] = useState<NavParams>({});
  const [history, setHistory] = useState<{ screen: ScreenKey; params: NavParams }[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 1800); };
  const [live, setLive] = useState<LiveData>(EMPTY_LIVE);

  const refreshAll = async () => {
    setLive((l) => ({ ...l, loading: true }));
    const safe = async <T,>(f: () => Promise<T>, d: T): Promise<T> => { try { return await f(); } catch (e) { console.warn(e); return d; } };
    const [streakInfo, dna, feedItems, twins, recs, myPosts0, saved] = await Promise.all([
      safe(api.getStreak, EMPTY_LIVE.streakInfo), safe(api.getDna, null as api.Dna | null),
      safe(api.getFeed, [] as api.FeedItem[]), safe(api.getTwins, [] as api.Twin[]),
      safe(api.getRecs, null as api.Recs | null), safe(api.getMyOutfits, [] as Post[]),
      safe(api.getSaved, {} as Record<string, Post[]>),
    ]);
    const [feedPosts, myPosts] = await Promise.all([
      safe(async () => api.withSocial(await api.feedToPosts(feedItems)), [] as Post[]),
      safe(() => api.withSocial(myPosts0), myPosts0),
    ]);
    setLive((l) => ({ ...l, streakInfo, dna, feedItems, feedPosts, twins, recs, myPosts, saved, loading: false }));
    updateWidget(streakInfo, state.profileName.split(' ')[0]);
    // cache for instant paint on next launch (photo URLs refresh on load)
    AsyncStorage.setItem(LIVE_KEY, JSON.stringify({ streakInfo, dna, feedItems, feedPosts, twins, recs, myPosts, saved })).catch(() => {});
  };

  const onSignedIn = async (userId: string) => {
    // paint cached data immediately, then refresh from the server
    try {
      const c = await AsyncStorage.getItem(LIVE_KEY);
      if (c) setLive((l) => ({ ...l, ...JSON.parse(c) }));
    } catch {}
    const prof = await api.getMyProfile();
    setLive((l) => ({ ...l, userId, username: prof?.username ?? '' }));
    setState((st) => {
      const next = { ...st, signedIn: true, guestMode: false, profileName: prof?.display_name ?? st.profileName };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
    await refreshAll();
  };

  const logout = async () => {
    await api.signOut();
    AsyncStorage.removeItem(LIVE_KEY).catch(() => {});
    updateWidget(EMPTY_LIVE.streakInfo, '');
    setLive(EMPTY_LIVE);
    persist({ ...DEFAULT_STATE });
    setHistory([]); setParams({}); setScreen('signin');
  };

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) setState({ ...DEFAULT_STATE, ...JSON.parse(raw) } as PersistedState);
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          setScreen('home');
          setHydrated(true);
          await onSignedIn(data.session.user.id);
          return;
        }
      } catch {}
      setHydrated(true);
    })();
  }, []);

  // Widget / deep links: outft://camera, outft://home
  useEffect(() => {
    const go = (url: string | null) => {
      if (!url || !signedInRef.current) return;
      if (/\/\/camera/.test(url)) { setHistory([]); setParams({}); setScreen('camera'); }
      else if (/\/\/home/.test(url)) { setHistory([]); setParams({}); setScreen('home'); }
    };
    Linking.getInitialURL().then(go).catch(() => {});
    const sub = Linking.addEventListener('url', (e) => go(e.url));
    return () => sub.remove();
  }, []);
  const signedInRef = React.useRef(false);
  signedInRef.current = state.signedIn;

  const persist = (next: PersistedState) => {
    setState(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  };

  const value = useMemo<AppContextValue>(() => ({
    ...state,
    savedPosts: Object.fromEntries(api.BOARDS.map((b) => [b, live.saved[b] ?? []])),
    collections: {},
    live, refreshAll, onSignedIn, logout,
    screen,
    params,
    hydrated,
    toast,
    navigate: (s, p = {}) => {
      setHistory((h) => [...h, { screen, params }]);
      setScreen(s);
      setParams(p);
    },
    goBack: () => {
      setHistory((h) => {
        if (h.length === 0) { setScreen('home'); setParams({}); return h; }
        const prev = h[h.length - 1];
        setScreen(prev.screen);
        setParams(prev.params);
        return h.slice(0, -1);
      });
    },
    update: (patch) => persist({ ...state, ...patch }),
    toggleFollow: (personKey) => {
      // personKey is the other user's id; persisted server-side
      api.toggleFollow(personKey).then(() => refreshAll()).catch((e) => showToast(e.message));
    },
    savePost: (post, collection) => {
      if (!post.outfitId) { showToast('this post can\'t be saved'); return; }
      setLive((l) => ({ ...l, saved: { ...l.saved, [collection]: [post, ...(l.saved[collection] ?? []).filter((p) => p.outfitId !== post.outfitId)] } }));
      api.saveOutfit(post.outfitId, collection).then(() => refreshAll()).catch((e) => { showToast(e.message); refreshAll(); });
    },
    unsavePost: (post, collection) => {
      if (!post.outfitId) return;
      setLive((l) => ({ ...l, saved: { ...l.saved, [collection]: (l.saved[collection] ?? []).filter((p) => p.outfitId !== post.outfitId) } }));
      api.unsaveOutfit(post.outfitId).catch((e) => { showToast(e.message); refreshAll(); });
    },
    isPostSaved: (post) => {
      for (const [name, posts] of Object.entries(live.saved)) {
        if (posts.some((p) => p.outfitId && p.outfitId === post.outfitId)) return name;
      }
      return null;
    },
    showToast,
  }), [state, screen, params, history, toast, hydrated, live]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp outside AppProvider');
  return ctx;
}
