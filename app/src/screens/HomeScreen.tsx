import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { Post } from '../data';
import * as api from '../api';
import { useApp } from '../state';
import { Avatar, Photo, Rule, SectionLabel } from '../ui';
import { SaveSheet } from '../ui-save-sheet';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function FeedArticle({ post, idx }: { post: Post; idx: number }) {
  const { navigate, isPostSaved, unsavePost, showToast } = useApp();
  const [liked, setLiked] = useState(!!post.liked);
  const [likeCount, setLikeCount] = useState(post.likes);
  const toggleLike = () => {
    if (!post.outfitId) return;
    const nl = !liked; setLiked(nl); setLikeCount((c) => c + (nl ? 1 : -1));
    api.setLike(post.outfitId, nl).catch((e) => { setLiked(!nl); setLikeCount((c) => c + (nl ? -1 : 1)); showToast(e.message); });
  };
  const [sheetOpen, setSheetOpen] = useState(false);
  const savedIn = isPostSaved(post);
  const onBookmark = () => {
    if (savedIn) {
      unsavePost(post, savedIn);
      showToast('removed from ' + savedIn.toLowerCase());
    } else {
      setSheetOpen(true);
    }
  };
  const goComments = () => navigate('comments', { post });
  const name = post.handle.replace('@', '');
  return (
    <View>
      <Pressable style={s.artHead} onPress={() => post.ownerId && navigate('otherProfile', { userId: post.ownerId, username: name })}>
        <Avatar initials={post.ava} color={post.color} size={32} />
        <Text style={s.artName}>{name}</Text>
        <Text style={s.artDate}>{post.date}</Text>
      </Pressable>
      <Photo uri={post.photoUri} tone={post.tone} style={s.artPhoto} />
      <Text style={s.artCaption}>{post.caption}</Text>
      <View style={s.artActions}>
        <Pressable onPress={toggleLike} hitSlop={8}>
          <Text style={{ fontSize: 18, color: liked ? colors.likeRed : colors.ink }}>{liked ? '♥' : '♡'}</Text>
        </Pressable>
        <Text style={{ fontSize: 12, color: colors.muted }}>{likeCount}</Text>
        <Pressable onPress={goComments} hitSlop={8}>
          <Text style={{ fontSize: 16, color: colors.ink }}>💬 {post.comments ?? 0}</Text>
        </Pressable>
        <Pressable onPress={onBookmark} hitSlop={8}>
          <Text style={{ fontSize: 16, color: colors.ink }}>{savedIn ? '▣' : '▢'}</Text>
        </Pressable>
      </View>
      <SaveSheet post={post} visible={sheetOpen} onClose={() => setSheetOpen(false)} />

    </View>
  );
}

export default function HomeScreen() {
  const { navigate, profileName, latestOutfit, live, showToast } = useApp();
  const firstName = profileName.split(' ')[0];
  const st = live.streakInfo;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const todayPost = live.myPosts[0];
  const todayUri = latestOutfit?.photoUri ?? todayPost?.photoUri;
  const insight = latestOutfit?.result.insight ?? live.myPosts.find((p) => p.dna)?.dna
    ?? 'Log your first outfit to see your Style DNA take shape.';
  const echoes = live.feedPosts.slice(0, 6);
  const friends = live.feedPosts.slice(0, 5);
  const streakSub = st.logged_today ? 'logged today · streak safe'
    : st.current > 0 ? 'log today to keep it alive' : 'log an outfit to start your streak';
  // last 7 days ending today: filled when inside the current streak
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const ago = 6 - i;
    const startAgo = st.logged_today ? 0 : 1;
    const filled = st.current > 0 && ago >= startAgo && ago < startAgo + st.current;
    return { label: DAYS[(d.getDay() + 6) % 7], filled, today: ago === 0 };
  });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={s.content}>
      {/* Header */}
      <View style={s.headerRow}>
        <Text style={s.wordmark}>outft.</Text>
        <View style={{ flexDirection: 'row', gap: 18 }}>
          <Pressable onPress={() => navigate('messages')} hitSlop={8}>
            <Text style={s.headerGlyph}>✉</Text>
          </Pressable>
          <Pressable onPress={() => navigate('activity')} hitSlop={8}>
            <Text style={s.headerGlyph}>🔔</Text>
          </Pressable>
        </View>
      </View>

      {/* Greeting */}
      <Text style={s.h1}>{greeting}{firstName ? `, ${firstName}` : ""}.</Text>
      <Text style={s.h1Italic}>Your trace continues.</Text>

      {/* Streak card */}
      <Pressable style={s.streakCard} onPress={() => navigate('profile')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Text style={s.streakNum}>{st.current}</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.streakLabel}>Day streak · best {st.longest}</Text>
            <Text style={s.streakSub}>{streakSub}</Text>
          </View>
        </View>
        <View style={s.daysRow}>
          {days.map((d, i) => d.filled ? (
            <View key={i} style={[s.dayCircle, s.dayFilled]}><Text style={[s.dayText, { color: colors.paper }]}>{d.label}</Text></View>
          ) : d.today ? (
            <Pressable key={i} style={[s.dayCircle, s.dayToday]} onPress={() => navigate('camera')}><Text style={s.dayText}>{d.label}</Text></Pressable>
          ) : (
            <View key={i} style={[s.dayCircle, s.dayFuture]}><Text style={[s.dayText, { color: colors.faint }]}>{d.label}</Text></View>
          ))}
        </View>
      </Pressable>

      {/* Today's trace */}
      <SectionLabel style={{ marginTop: 30, marginBottom: 12 }}>TODAY'S TRACE</SectionLabel>
      <Pressable onPress={() => (todayPost ? navigate('postDetail', { post: todayPost }) : navigate('camera'))}>
        <Photo uri={todayUri} tone="#DFDFDF" style={s.todayPhoto} />
        <View style={s.todayBar}>
          <Text style={s.todayBarText}>{todayUri ? "Today's trace · " + new Date().toDateString().slice(4, 10) : 'Tap to log your first outfit'}</Text>
          <Pressable onPress={() => navigate('camera')} hitSlop={10}>
            <Text style={{ fontSize: 14, color: colors.ink }}>✎</Text>
          </Pressable>
        </View>
      </Pressable>

      {/* Recent echoes */}
      <View style={s.sectionRow}>
        <Text style={s.sectionTitle}>Recent echoes</Text>
        <Text style={s.sectionAside}>FITS THAT MATCH YOURS</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {echoes.length === 0 && <Text style={s.streakSub}>No echoes yet — they appear as other people share fits.</Text>}
        {echoes.map((p) => (
          <Pressable key={p.idx} onPress={() => navigate('postDetail', { post: p })}>
            <Photo uri={p.photoUri} tone={p.tone} style={s.echoPhoto} />
            <View style={s.echoBadge}>
              <Text style={s.echoBadgeText}>{p.handle}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>

      {/* Insight card */}
      <View style={s.insightCard}>
        <Text style={s.insightText}>{insight}</Text>
      </View>

      {/* Friends' traces */}
      <View style={s.sectionRow}>
        <Text style={s.sectionTitle}>Friends' traces</Text>
        <Text style={s.sectionDate}>{new Date().toDateString().slice(4, 10)}</Text>
      </View>
      {friends.length === 0 && <Text style={s.streakSub}>Nothing here yet. Share a fit and invite friends to join the beta.</Text>}
      {friends.map((post, idx) => (
        <View key={post.idx}>
          <FeedArticle post={post} idx={idx} />
          {idx < friends.length - 1 ? <Rule style={{ marginVertical: 24 }} /> : null}
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  content: { paddingHorizontal: 22, paddingTop: 16, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wordmark: { fontFamily: fonts.serif, fontSize: 22, color: colors.ink },
  headerGlyph: { fontSize: 17, color: colors.ink },
  h1: { fontFamily: fonts.serif, fontSize: 28, color: colors.ink, marginTop: 22 },
  h1Italic: { fontFamily: fonts.serifItalic, fontSize: 28, color: colors.ink },
  streakCard: { borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 16, marginTop: 22 },
  streakNum: { fontFamily: fonts.serif, fontSize: 44, color: colors.ink },
  streakLabel: { fontFamily: fonts.sansMedium, fontSize: 13, color: colors.ink },
  streakSub: { fontFamily: fonts.sans, fontSize: 11, color: colors.sand, marginTop: 2 },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  dayCircle: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dayFilled: { backgroundColor: colors.ink },
  dayToday: { borderWidth: 1.5, borderColor: colors.ink },
  dayFuture: { borderWidth: 1, borderColor: colors.line },
  dayText: { fontFamily: fonts.sansMedium, fontSize: 11, color: colors.ink },
  todayPhoto: { width: '100%', height: 200, borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  todayBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.cream, borderBottomLeftRadius: 12, borderBottomRightRadius: 12,
    paddingVertical: 12, paddingHorizontal: 16,
  },
  todayBarText: { fontFamily: fonts.sans, fontSize: 12, color: colors.muted },
  sectionRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 32, marginBottom: 12 },
  sectionTitle: { fontFamily: fonts.serif, fontSize: 19, color: colors.ink },
  sectionAside: { fontFamily: fonts.sans, fontSize: 9, letterSpacing: 2, color: colors.faint },
  sectionDate: { fontFamily: fonts.sans, fontSize: 11, color: colors.faint },
  echoPhoto: { width: 72, height: 90, borderRadius: 8 },
  echoBadge: {
    position: 'absolute', bottom: 5, left: 5, backgroundColor: colors.paper,
    borderRadius: 999, paddingVertical: 2, paddingHorizontal: 6,
  },
  echoBadgeText: { fontFamily: fonts.sans, fontSize: 8, color: colors.ink },
  insightCard: { backgroundColor: colors.cream, borderRadius: 12, padding: 18, marginTop: 24 },
  insightText: { fontFamily: fonts.serifItalic, fontSize: 15, lineHeight: 22, color: colors.ink },
  wearCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderColor: colors.line,
    borderRadius: 12, padding: 14, marginTop: 14,
  },
  wearKicker: { fontFamily: fonts.sans, fontSize: 9, letterSpacing: 2, color: colors.faint },
  wearTitle: { fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 3 },
  wearCopy: { fontFamily: fonts.sans, fontSize: 11, color: colors.sand, marginTop: 2 },
  artHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  artName: { fontFamily: fonts.serif, fontSize: 20, color: colors.ink, textTransform: 'lowercase', flex: 1 },
  artDate: { fontFamily: fonts.sans, fontSize: 11, color: colors.faint },
  artPhoto: { width: '86%', aspectRatio: 3 / 4, borderRadius: 4, marginTop: 12 },
  artCaption: { fontFamily: fonts.serifItalic, fontSize: 15, color: colors.ink, marginTop: 10 },
  artActions: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 10 },
  artMeta: { fontFamily: fonts.sans, fontSize: 11, color: colors.sand },
  previewComment: { fontFamily: fonts.sans, fontSize: 12, color: colors.muted, marginTop: 6 },
  viewAll: { fontFamily: fonts.sans, fontSize: 11, color: colors.faint, marginTop: 8 },
});
