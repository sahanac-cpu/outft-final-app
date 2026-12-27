import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../state';
import { Avatar, Photo, SectionLabel } from '../ui';
import * as api from '../api';

export default function OtherProfileScreen() {
  const { navigate, goBack, params, showToast, live } = useApp();
  const userId = params.userId ?? '';
  const [card, setCard] = useState<api.ProfileCard | null | undefined>(undefined);
  const [photo, setPhoto] = useState<string | undefined>();
  const [following, setFollowing] = useState(false);

  useEffect(() => {
    api.getProfileCard(userId).then(async (c) => {
      setCard(c); setFollowing(!!c?.is_following);
      if (c?.latest?.path) { const u = await api.signedUrls([c.latest.path]); setPhoto(u[c.latest.path]); }
    }).catch((e) => { showToast(e.message); setCard(null); });
  }, [userId]);

  if (card === undefined) return <ActivityIndicator style={{ marginTop: 80 }} color={colors.ink} />;
  if (card === null) return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <Text style={{ fontFamily: fonts.serifItalic, fontSize: 16, color: colors.muted }}>This profile is private or unavailable.</Text>
      <Pressable onPress={goBack}><Text style={{ fontFamily: fonts.sansMedium, color: colors.ink }}>← back</Text></Pressable>
    </View>
  );
  const isMe = userId === live.userId;
  const key = card.username;
  const toggle = async () => {
    const prev = following; setFollowing(!prev);
    try { const now = await api.toggleFollow(userId); setFollowing(now); showToast(now ? 'following @' + key : 'unfollowed'); api.getProfileCard(userId).then(setCard); }
    catch (e: any) { setFollowing(prev); showToast(e.message); }
  };
  const open = async () => {
    if (!card.latest) return;
    const [post] = await api.postsByIds([card.latest.outfit_id]);
    if (post) navigate('postDetail', { post });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ paddingBottom: 48 }}>
      <View style={{ height: 240 }}>
        <Photo uri={photo} tone="#C4B098" style={{ width: '100%', height: 240 }} />
        <Pressable onPress={goBack} hitSlop={12} style={st.backBtn}>
          <Text style={{ fontSize: 17, color: colors.paper }}>←</Text>
        </Pressable>
      </View>

      <View style={{ alignItems: 'center', marginTop: 20, paddingHorizontal: 22 }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 30, color: colors.ink }}>{card.display_name}</Text>
        <Text style={{ fontFamily: fonts.sans, fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: colors.sand, marginTop: 4 }}>
          @{key} · tracing since {new Date(card.since).toDateString().slice(4, 7)} {new Date(card.since).getFullYear()}
        </Text>
      </View>

      {!isMe && (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 18 }}>
          <Pressable onPress={toggle} style={[st.pill, following && { backgroundColor: colors.ink }]}>
            <Text style={[st.pillText, following && { color: colors.paper }]}>{following ? 'following' : 'follow'}</Text>
          </Pressable>
          <Pressable onPress={() => navigate('chat', { userId, username: key })} style={st.pill}>
            <Text style={st.pillText}>message</Text>
          </Pressable>
        </View>
      )}

      <View style={st.stats}>
        <StatCell num={String(card.outfit_count)} label="fits shared" />
        <View style={st.statDiv} />
        <StatCell num={String(card.followers)} label="followers" />
        <View style={st.statDiv} />
        <StatCell num={String(card.streak)} label="day streak" />
      </View>

      <View style={{ paddingHorizontal: 22, gap: 12 }}>
        <SectionLabel>LATEST TRACE</SectionLabel>
        {card.latest ? (
          <Pressable onPress={open} style={{ gap: 12 }}>
            <Photo uri={photo} tone="#DFDFDF" style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 4 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar initials={api.initials(card.display_name)} color={api.colorFor(key)} size={32} />
              <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.ink }}>@{key}</Text>
            </View>
            {!!card.latest.caption && <Text style={{ fontFamily: fonts.serifItalic, fontSize: 15, color: colors.ink }}>{card.latest.caption}</Text>}
          </Pressable>
        ) : <Text style={{ fontFamily: fonts.serifItalic, color: colors.muted }}>No shared fits yet.</Text>}
      </View>
    </ScrollView>
  );
}

function StatCell({ num, label }: { num: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
      <Text style={{ fontFamily: fonts.serif, fontSize: 24, color: colors.ink }}>{num}</Text>
      <Text style={{ fontFamily: fonts.sans, fontSize: 8, letterSpacing: 1.2, color: colors.sand, textTransform: 'uppercase', marginTop: 2 }}>
        {label}
      </Text>
    </View>
  );
}

const st = StyleSheet.create({
  backBtn: {
    position: 'absolute', top: 54, left: 22, width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(26,25,22,0.35)', alignItems: 'center', justifyContent: 'center',
  },
  pill: {
    borderWidth: 1, borderColor: colors.ink, borderRadius: 999,
    paddingVertical: 9, paddingHorizontal: 26,
  },
  pillText: { fontFamily: fonts.sansMedium, fontSize: 11, letterSpacing: 1.5, color: colors.ink, textTransform: 'lowercase' },
  stats: {
    flexDirection: 'row', alignItems: 'center', marginVertical: 22,
    paddingHorizontal: 22, paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  statDiv: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: colors.line },
});
