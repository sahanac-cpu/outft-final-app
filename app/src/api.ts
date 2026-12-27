// Live backend: Supabase Auth + Storage + RPCs, Claude analysis via the analyze-outfit edge function.
import { supabase } from './supabase';
import { AnalysisResult, Post } from './data';
import { avatarColors } from './theme';

export const PERSONALITIES = [
  { key: 'minimalist', label: 'The Minimalist', blurb: 'Quiet, tonal, nothing extra.' },
  { key: 'maximalist', label: 'The Maximalist', blurb: 'Colour, print, more is more.' },
  { key: 'classic', label: 'The Classic', blurb: 'Tailored, timeless, heritage.' },
  { key: 'street', label: 'The Streetwear Head', blurb: 'Sneakers, layers, drops.' },
  { key: 'romantic', label: 'The Romantic', blurb: 'Soft drape, vintage, feeling.' },
  { key: 'experimenter', label: 'The Experimenter', blurb: 'A new look every week.' },
];
export const GOALS = ['Find my style', 'Look put-together', 'Discover brands', 'Find style twins', 'Build a daily habit', 'Get inspired'];

export interface Streak { current: number; longest: number; last_logged_on: string | null; logged_today: boolean }
export interface Dna { outfit_count: number; aesthetics: { label: string; pct: number }[]; tags: string[] }
export interface Twin { user_id: string; username: string; display_name: string; match: number; top_labels: string[]; outfit_count: number; is_following: boolean }
export interface Brand { id: string; brand: string; caption: string; dna_copy: string; tags: string[]; tone: string; shop_url: string; score: number }
export interface Recs { friends: FeedItem[]; twins: Twin[]; brands: Brand[] }
export interface FeedItem {
  outfit_id: string; owner_id: string; username: string; display_name: string; caption: string | null;
  category: string | null; captured_at: string; path: string; insight: string | null;
  scores: { label: string; pct: number }[]; is_following: boolean; match: number;
}

export function localDate(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
const err = (e: { message: string } | null) => { if (e) throw new Error(e.message); };

export async function signUp(p: {
  email: string; password: string; username: string; displayName: string;
  personality: string; goals: string[]; inspirations: string;
}) {
  const username = p.username.trim().toLowerCase();
  let { data, error } = await supabase.auth.signUp({ email: p.email.trim(), password: p.password });
  // A previous attempt may have created the auth user but failed before the profile insert: resume it.
  if (error && /already|registered/i.test(error.message)) {
    const r = await supabase.auth.signInWithPassword({ email: p.email.trim(), password: p.password });
    if (r.error) throw new Error('An account with this email already exists. Log in instead.');
    if (await getMyProfile()) throw new Error('An account with this email already exists. Log in instead.');
    data = r.data as any; error = null;
  }
  err(error);
  if (!data.session) throw new Error('Check your email to confirm your account, then log in.');
  const { error: pe } = await supabase.from('profiles').insert({
    user_id: data.user!.id, username, display_name: p.displayName.trim(),
    profile_visibility: 'public', style_personality: p.personality, style_goals: p.goals,
    inspirations: p.inspirations.trim() || null, onboarding_completed_at: new Date().toISOString(),
    terms_version: '2026-11-15', privacy_version: '2026-11-15',
  });
  if (pe) {
    await supabase.auth.signOut();
    throw new Error(/duplicate|unique/i.test(pe.message) ? 'That username is taken.' : pe.message);
  }
  return data.user!.id;
}
export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  err(error);
  return data.user!.id;
}
export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
  err(error);
}
export const signOut = () => supabase.auth.signOut();
export async function getMyProfile() {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const { data } = await supabase.from('profiles').select('*').eq('user_id', u.user.id).maybeSingle();
  return data;
}

export async function analyzeImage(base64: string, mediaType: string): Promise<AnalysisResult> {
  const { data, error } = await supabase.functions.invoke('analyze-outfit', { body: { imageBase64: base64, mediaType } });
  if (error) throw new Error('Style analysis is unavailable right now. Please try again.');
  if (!data?.aesthetics) throw new Error('The style analysis was incomplete. Please try again.');
  return data as AnalysisResult;
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });
}
const CAT_MAP: Record<string, string> = { night: 'night_out' };

export async function logOutfit(p: {
  base64: string; mediaType: string; category: string; caption: string; result: AnalysisResult; publish: boolean;
}): Promise<{ outfitId: string; streak: Streak }> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error('Please log in again.');
  const idem = uuid();
  const ext = p.mediaType.includes('png') ? 'png' : 'jpg';
  const path = `${u.user.id}/${idem}.${ext}`;
  const up = await supabase.storage.from('outfits').upload(path, b64ToBytes(p.base64), { contentType: p.mediaType });
  err(up.error);
  const { data, error } = await supabase.rpc('log_outfit', {
    p_idem: idem, p_category: CAT_MAP[p.category] ?? p.category, p_caption: p.caption,
    p_captured_at: new Date().toISOString(), p_local_date: localDate(), p_path: path,
    p_aesthetics: p.result.aesthetics, p_tags: p.result.tags, p_insight: p.result.insight, p_publish: p.publish,
  });
  err(error);
  return { outfitId: data.outfit_id, streak: data.streak };
}

export async function getStreak(): Promise<Streak> {
  const { data, error } = await supabase.rpc('get_my_streak', { p_local_date: localDate() });
  err(error); return data;
}
export async function getDna(): Promise<Dna> {
  const { data, error } = await supabase.rpc('get_my_dna'); err(error); return data;
}
export async function getTwins(): Promise<Twin[]> {
  const { data, error } = await supabase.rpc('get_style_twins', { p_limit: 20 }); err(error); return data ?? [];
}
export async function getFeed(): Promise<FeedItem[]> {
  const { data, error } = await supabase.rpc('get_feed', { p_limit: 30 }); err(error); return data ?? [];
}
export async function getRecs(): Promise<Recs> {
  const { data, error } = await supabase.rpc('get_recommendations'); err(error); return data;
}
export async function toggleFollow(userId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('toggle_follow', { p_user: userId }); err(error); return data;
}

export async function signedUrls(paths: string[]): Promise<Record<string, string>> {
  const uniq = [...new Set(paths.filter(Boolean))];
  if (!uniq.length) return {};
  const { data } = await supabase.storage.from('outfits').createSignedUrls(uniq, 3600);
  const m: Record<string, string> = {};
  (data ?? []).forEach((d) => { if (d.path && d.signedUrl) m[d.path] = d.signedUrl; });
  return m;
}

export async function getMyOutfits(): Promise<Post[]> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return [];
  const { data } = await supabase.from('outfits')
    .select('id, caption, category, captured_at, original_object_path, visibility, style_analyses!outfits_latest_analysis_fk(insight, scores, traits)')
    .eq('owner_id', u.user.id).order('captured_at', { ascending: false }).limit(60);
  const rows = (data ?? []) as any[];
  const urls = await signedUrls(rows.map((r) => r.original_object_path));
  const me = await getMyProfile();
  return rows.map((r, i) => {
    const a = Array.isArray(r.style_analyses) ? r.style_analyses[0] : r.style_analyses;
    return {
      idx: 1000 + i, handle: '@' + (me?.username ?? 'you'), ava: initials(me?.display_name ?? 'You'), color: avatarColors.you,
      date: new Date(r.captured_at).toDateString().slice(4), caption: r.caption || a?.insight || '',
      tags: (a?.traits ?? []).map((t: any) => t.label).slice(0, 3), likes: 0, dna: a?.insight ?? '', tone: '#DFDFDF',
      photoUri: urls[r.original_object_path], outfitId: r.id, ownerId: u.user!.id,
    } as Post;
  });
}

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?';
}
const PALETTE = Object.values(avatarColors);
export function colorFor(s: string): string {
  let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
export async function feedToPosts(items: FeedItem[]): Promise<Post[]> {
  const urls = await signedUrls(items.map((i) => i.path));
  return items.map((it, i) => ({
    idx: 2000 + i, handle: '@' + it.username, ava: initials(it.display_name), color: colorFor(it.username),
    date: new Date(it.captured_at).toDateString().slice(4), caption: it.caption || it.insight || '',
    tags: (it.scores ?? []).slice(0, 2).map((s) => s.label.toLowerCase()),
    likes: 0, dna: it.match ? `${it.match}% echo · ${it.insight ?? ''}` : it.insight ?? '', tone: '#DFDFDF',
    photoUri: urls[it.path], outfitId: it.outfit_id, ownerId: it.owner_id,
  }));
}

// ---------- social: likes, comments, saved boards, messages, profiles ----------
export interface Social { likes: number; comments: number; liked: boolean }
export async function getSocial(ids: string[]): Promise<Record<string, Social>> {
  const u = [...new Set(ids.filter(Boolean))];
  if (!u.length) return {};
  const { data, error } = await supabase.rpc('get_outfit_social', { p_ids: u }); err(error);
  const m: Record<string, Social> = {};
  (data ?? []).forEach((r: any) => { m[r.outfit_id] = { likes: Number(r.likes), comments: Number(r.comments), liked: r.liked }; });
  return m;
}
export async function withSocial(posts: Post[]): Promise<Post[]> {
  try {
    const m = await getSocial(posts.map((p) => p.outfitId!));
    return posts.map((p) => { const x = m[p.outfitId ?? '']; return x ? { ...p, likes: x.likes, comments: x.comments, liked: x.liked } : p; });
  } catch { return posts; }
}
export async function setLike(outfitId: string, like: boolean) {
  const { data: u } = await supabase.auth.getUser(); if (!u.user) throw new Error('Please log in again.');
  const r = like
    ? await supabase.from('outfit_likes').upsert({ outfit_id: outfitId, user_id: u.user.id }, { onConflict: 'outfit_id,user_id' })
    : await supabase.from('outfit_likes').delete().eq('outfit_id', outfitId).eq('user_id', u.user.id);
  err(r.error);
}

export interface CommentRow { id: string; body: string; created_at: string; author_id: string; username: string; display_name: string }
async function namesFor(ids: string[]): Promise<Record<string, { username: string; display_name: string }>> {
  const u = [...new Set(ids)]; if (!u.length) return {};
  const { data } = await supabase.from('profiles').select('user_id, username, display_name').in('user_id', u);
  const m: Record<string, any> = {};
  (data ?? []).forEach((p: any) => { m[p.user_id] = { username: String(p.username), display_name: p.display_name }; });
  return m;
}
export async function getComments(outfitId: string): Promise<CommentRow[]> {
  const { data, error } = await supabase.from('outfit_comments').select('id, body, created_at, author_id')
    .eq('outfit_id', outfitId).order('created_at', { ascending: true }).limit(200);
  err(error);
  const rows = data ?? [];
  const n = await namesFor(rows.map((r: any) => r.author_id));
  return rows.map((r: any) => ({ ...r, username: n[r.author_id]?.username ?? 'user', display_name: n[r.author_id]?.display_name ?? 'User' }));
}
export async function addComment(outfitId: string, body: string) {
  const { error } = await supabase.from('outfit_comments').insert({ outfit_id: outfitId, body: body.trim() }); err(error);
}

export const BOARDS = ['Night out', 'Work', 'Gym', 'Inspo'];
export async function postsByIds(ids: string[]): Promise<Post[]> {
  if (!ids.length) return [];
  const { data } = await supabase.from('outfits')
    .select('id, owner_id, caption, category, captured_at, original_object_path, style_analyses!outfits_latest_analysis_fk(insight, traits)').in('id', ids);
  const rows = (data ?? []) as any[];
  const urls = await signedUrls(rows.map((r) => r.original_object_path));
  const n = await namesFor(rows.map((r) => r.owner_id));
  const posts = rows.map((r, i) => {
    const a = Array.isArray(r.style_analyses) ? r.style_analyses[0] : r.style_analyses;
    const nm = n[r.owner_id];
    return {
      idx: 3000 + i, handle: '@' + (nm?.username ?? 'user'), ava: initials(nm?.display_name ?? 'User'), color: colorFor(nm?.username ?? 'u'),
      date: new Date(r.captured_at).toDateString().slice(4), caption: r.caption || a?.insight || '',
      tags: (a?.traits ?? []).map((t: any) => t.label).slice(0, 3), likes: 0, dna: a?.insight ?? '', tone: '#DFDFDF',
      photoUri: urls[r.original_object_path], outfitId: r.id, ownerId: r.owner_id,
    } as Post;
  });
  return withSocial(posts);
}
export async function getSaved(): Promise<Record<string, Post[]>> {
  const { data, error } = await supabase.from('saved_outfits').select('outfit_id, board, created_at').order('created_at', { ascending: false });
  err(error);
  const rows = data ?? [];
  const posts = await postsByIds(rows.map((r: any) => r.outfit_id));
  const byId = new Map(posts.map((p) => [p.outfitId, p]));
  const out: Record<string, Post[]> = Object.fromEntries(BOARDS.map((b) => [b, [] as Post[]]));
  rows.forEach((r: any) => { const p = byId.get(r.outfit_id); if (p) (out[r.board] ??= []).push(p); });
  return out;
}
export async function saveOutfit(outfitId: string, board: string) {
  const { data: u } = await supabase.auth.getUser(); if (!u.user) throw new Error('Please log in again.');
  const { error } = await supabase.from('saved_outfits').upsert({ user_id: u.user.id, outfit_id: outfitId, board }, { onConflict: 'user_id,outfit_id' }); err(error);
}
export async function unsaveOutfit(outfitId: string) {
  const { data: u } = await supabase.auth.getUser(); if (!u.user) return;
  const { error } = await supabase.from('saved_outfits').delete().eq('outfit_id', outfitId).eq('user_id', u.user.id); err(error);
}

export interface Conversation { partner_id: string; username: string | null; display_name: string | null; last_body: string; last_at: string; last_from_me: boolean }
export async function getConversations(): Promise<Conversation[]> {
  const { data, error } = await supabase.rpc('get_conversations'); err(error);
  return ((data ?? []) as Conversation[]).sort((a, b) => b.last_at.localeCompare(a.last_at));
}
export interface Msg { id: string; sender_id: string; body: string; created_at: string }
export async function getThread(partner: string): Promise<Msg[]> {
  const { data: u } = await supabase.auth.getUser(); if (!u.user) return [];
  const me = u.user.id;
  const { data, error } = await supabase.from('messages').select('id, sender_id, body, created_at')
    .or(`and(sender_id.eq.${me},recipient_id.eq.${partner}),and(sender_id.eq.${partner},recipient_id.eq.${me})`)
    .order('created_at', { ascending: true }).limit(300);
  err(error); return (data ?? []) as Msg[];
}
export async function sendMessage(partner: string, body: string) {
  const { error } = await supabase.from('messages').insert({ recipient_id: partner, body: body.trim() }); err(error);
}
export interface ProfileCard {
  user_id: string; username: string; display_name: string; since: string; outfit_count: number; followers: number; streak: number;
  is_following: boolean; latest: { outfit_id: string; caption: string | null; path: string; captured_at: string } | null;
}
export async function getProfileCard(userId: string): Promise<ProfileCard | null> {
  const { data, error } = await supabase.rpc('get_profile_card', { p_user: userId }); err(error); return data ?? null;
}
export function ago(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'now'; if (s < 3600) return Math.floor(s / 60) + 'm'; if (s < 86400) return Math.floor(s / 3600) + 'h';
  return Math.floor(s / 86400) + 'd';
}
export interface ActivityItem { icon: string; text: string; time: string; at: string; go: string }
export async function getActivity(): Promise<ActivityItem[]> {
  const { data: u } = await supabase.auth.getUser(); if (!u.user) return [];
  const { data: mine } = await supabase.from('outfits').select('id').eq('owner_id', u.user.id).is('deleted_at', null);
  const ids = (mine ?? []).map((o: any) => o.id); if (!ids.length) return [];
  const [c, l] = await Promise.all([
    supabase.from('outfit_comments').select('author_id, body, created_at').in('outfit_id', ids).neq('author_id', u.user.id).order('created_at', { ascending: false }).limit(20),
    supabase.from('outfit_likes').select('user_id, created_at').in('outfit_id', ids).neq('user_id', u.user.id).order('created_at', { ascending: false }).limit(20),
  ]);
  const n = await namesFor([...(c.data ?? []).map((r: any) => r.author_id), ...(l.data ?? []).map((r: any) => r.user_id)]);
  const items: ActivityItem[] = [
    ...(c.data ?? []).map((r: any) => ({ icon: 'echo', text: `@${n[r.author_id]?.username ?? 'someone'} commented: ${r.body.slice(0, 60)}`, time: ago(r.created_at), at: r.created_at, go: 'profile' })),
    ...(l.data ?? []).map((r: any) => ({ icon: 'echo', text: `@${n[r.user_id]?.username ?? 'someone'} liked your outfit`, time: ago(r.created_at), at: r.created_at, go: 'profile' })),
  ];
  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30);
}
