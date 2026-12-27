import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, dnaColors, fonts } from '../theme';
import { DNA_DEFAULT } from '../data';
import { useApp } from '../state';
import * as api from '../api';
import { Avatar, DnaWheel, Photo, Rule, SectionLabel } from '../ui';

export default function TwinsScreen() {
  const { navigate, latestOutfit, showToast, live, refreshAll } = useApp();
  const hasDna = !!live.dna && live.dna.aesthetics.length > 0;
  const dna = hasDna ? live.dna!.aesthetics : DNA_DEFAULT;
  const top3 = dna.slice(0, 3);
  const twins = live.twins;
  const top = twins[0];
  const topPost = top ? live.feedPosts.find((p) => p.handle === '@' + top.username) : undefined;
  const myLatest = latestOutfit?.photoUri ?? live.myPosts[0]?.photoUri;
  const recs = live.recs;

  const follow = async (t: api.Twin) => {
    try {
      const now = await api.toggleFollow(t.user_id);
      showToast(now ? `following @${t.username}` : `unfollowed @${t.username}`);
      refreshAll();
    } catch (e: any) { showToast(e.message); }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 40 }}>
      {/* Your DNA card */}
      <Pressable style={s.dnaCard} onPress={() => navigate('dna')}>
        <View style={s.rowBetween}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink }}>Your DNA</Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', color: colors.faint }}>
            {hasDna ? `${live.dna!.outfit_count} fits` : 'sample · log a fit'}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
          <DnaWheel data={dna} size={130} />
          <View style={{ flex: 1, marginLeft: 16, gap: 10 }}>
            {top3.map((d, i) => (
              <View key={d.label} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dnaColors[i], marginRight: 8 }} />
                <Text style={{ flex: 1, fontFamily: fonts.sans, fontSize: 12, color: colors.muted }}>{d.label}</Text>
                <Text style={{ fontFamily: fonts.serif, fontSize: 16, color: colors.ink }}>{d.pct}%</Text>
              </View>
            ))}
          </View>
        </View>
      </Pressable>

      {/* Hero */}
      <View style={{ alignItems: 'center', marginTop: 32 }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 36, color: colors.ink, textAlign: 'center' }}>Your twins</Text>
        <Text style={{ fontFamily: fonts.serifItalic, fontSize: 15, color: colors.muted, textAlign: 'center', marginTop: 8 }}>
          People whose palettes, silhouettes, and moods echo your DNA.
        </Text>
      </View>

      {!hasDna && (
        <View style={s.explainer}>
          <Text style={{ fontFamily: fonts.serifItalic, fontSize: 14, color: colors.muted, textAlign: 'center' }}>
            Log your first outfit and we'll find the people who dress like you.
          </Text>
        </View>
      )}

      {/* Side-by-side match */}
      {top && (<>
        <SectionLabel style={{ marginTop: 32 }}>YOUR LATEST FIT · YOUR CLOSEST TWIN</SectionLabel>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          <View style={s.matchPhoto}>
            <Photo uri={myLatest} tone="#C4B098" style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 8 }} />
            <View style={s.captionBar}><Text style={s.captionText}>your fit</Text></View>
          </View>
          <View style={s.matchPhoto}>
            <Photo uri={topPost?.photoUri} tone="#DFDFDF" style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 8 }} />
            <View style={s.captionBar}><Text style={s.captionText}>@{top.username}</Text></View>
          </View>
        </View>
        <View style={{ alignItems: 'center', marginTop: 16 }}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.ink }}>{top.match}% echo</Text>
          <Rule style={{ width: 40, marginVertical: 8 }} />
          <Text style={{ fontFamily: fonts.sans, fontSize: 10, color: colors.faint }}>{(top.top_labels ?? []).join(' · ').toLowerCase()}</Text>
        </View>
      </>)}

      {/* People */}
      <SectionLabel style={{ marginTop: 32 }}>People whose fits often echo yours</SectionLabel>
      {twins.length === 0 && (
        <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.faint, marginTop: 12 }}>
          No twins yet. Beta members appear here once they share a fit.
        </Text>
      )}
      {twins.map((t) => (
        <View key={t.user_id} style={s.friendRow}>
          <Avatar initials={api.initials(t.display_name)} color={api.colorFor(t.username)} size={40} />
          <Pressable style={{ flex: 1, marginLeft: 12 }} onPress={() => navigate('otherProfile', { userId: t.user_id, username: t.username })}>
            <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.ink }}>@{t.username} · {t.match}%</Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.faint, marginTop: 2 }}>
              {t.outfit_count} fits · {(t.top_labels ?? []).slice(0, 2).join(', ').toLowerCase()}
            </Text>
          </Pressable>
          <Pressable onPress={() => follow(t)} style={[s.followPill, t.is_following && { backgroundColor: colors.ink, borderColor: colors.ink }]}>
            <Text style={[s.followText, t.is_following && { color: colors.paper }]}>{t.is_following ? 'following' : 'follow'}</Text>
          </Pressable>
        </View>
      ))}

      {/* Recommendations: friends, creators, brands */}
      <SectionLabel style={{ marginTop: 32 }}>Picked for your DNA</SectionLabel>
      {(recs?.friends ?? []).length > 0 && (
        <Text style={s.recHead}>From people you follow</Text>
      )}
      {(recs?.friends ?? []).map((f) => (
        <Text key={f.outfit_id} style={s.recLine}>@{f.username} — {f.caption || f.insight}</Text>
      ))}
      <Text style={s.recHead}>Brands that match</Text>
      {(recs?.brands ?? []).map((b) => (
        <Pressable key={b.id} style={s.brandCard} onPress={() => Linking.openURL(b.shop_url)}>
          <View style={{ width: 48, height: 60, borderRadius: 6, backgroundColor: b.tone }} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={s.brandKicker}>SPONSORED · {b.brand.toUpperCase()}</Text>
            <Text style={s.brandCaption}>{b.caption}</Text>
            <Text style={s.brandCopy}>{b.dna_copy}</Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dnaCard: { borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 16, marginTop: 16 },
  wrappedBanner: {
    backgroundColor: colors.ink, borderRadius: 12, padding: 16, marginTop: 14,
    flexDirection: 'row', alignItems: 'center',
  },
  explainer: { backgroundColor: colors.cream, borderRadius: 12, padding: 18, marginTop: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginTop: 16 },
  noteCard: { width: '48%', borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12 },
  matchPhoto: { flex: 1, position: 'relative' },
  captionBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(26,25,22,0.55)', paddingVertical: 6, paddingHorizontal: 8,
    borderBottomLeftRadius: 8, borderBottomRightRadius: 8,
  },
  captionText: { fontFamily: fonts.sans, fontSize: 9, color: colors.paper, letterSpacing: 0.5 },
  pctBadge: {
    position: 'absolute', top: 8, left: 8, backgroundColor: colors.paper,
    borderRadius: 999, paddingVertical: 3, paddingHorizontal: 8,
  },
  searchPill: {
    backgroundColor: colors.cream, borderRadius: 999, paddingVertical: 12, paddingHorizontal: 18,
    marginTop: 12, marginBottom: 6,
  },
  friendRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  followPill: {
    borderWidth: 1, borderColor: colors.ink, borderRadius: 999,
    paddingVertical: 7, paddingHorizontal: 16,
  },
  followText: { fontFamily: fonts.sansMedium, fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', color: colors.ink },
  recHead: { fontFamily: fonts.serifItalic, fontSize: 15, color: colors.muted, marginTop: 14, marginBottom: 6 },
  recLine: { fontFamily: fonts.sans, fontSize: 12, color: colors.ink, paddingVertical: 4 },
  brandCard: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12, marginTop: 8 },
  brandKicker: { fontFamily: fonts.sans, fontSize: 9, letterSpacing: 1.5, color: colors.taupe },
  brandCaption: { fontFamily: fonts.serif, fontSize: 15, color: colors.ink, marginTop: 3 },
  brandCopy: { fontFamily: fonts.sans, fontSize: 11, color: colors.faint, marginTop: 3 },
});
