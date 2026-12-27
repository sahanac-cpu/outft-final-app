import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../state';
import { CATEGORIES, Post, SIGNATURE_COLORS } from '../data';
import { Photo, PillButton, Polaroid, SectionLabel, Tag } from '../ui';

const TABS = ['Trace', 'Saves', 'Backlog', 'Badges'] as const;
type TabKey = (typeof TABS)[number];

const BADGE_DEFS = [
  { name: 'First Fit', desc: 'Log your first outfit.', ok: (n: number, _l: number) => n >= 1 },
  { name: 'Three in a Row', desc: 'Reach a 3-day streak.', ok: (_n: number, l: number) => l >= 3 },
  { name: 'Week Warrior', desc: 'Reach a 7-day streak.', ok: (_n: number, l: number) => l >= 7 },
  { name: 'Ten Fits', desc: 'Log 10 outfits.', ok: (n: number, _l: number) => n >= 10 },
  { name: 'Archivist', desc: 'Log 30 outfits.', ok: (n: number, _l: number) => n >= 30 },
  { name: 'Fortnight', desc: 'Reach a 14-day streak.', ok: (_n: number, l: number) => l >= 14 },
];
const BOARD_NAMES = ['Night out', 'Work', 'Gym', 'Inspo'];
const BADGE_GLYPHS = ['✦', '◆', '○', '◇', '✧', '★'];
const GROUPINGS = ['occasions', 'months', 'years'] as const;

const LIGHT_DOT = (c: string) => ['#FFFFFF', '#F0EBE3', '#E8D8C4'].includes(c.toUpperCase()) || ['#FFFFFF', '#F0EBE3', '#E8D8C4'].includes(c);

export default function ProfileScreen() {
  const { navigate, showToast, latestOutfit, profileName, savedPosts, live, logout } = useApp();
  const streak = live.streakInfo.current;
  const [confirmDel, setConfirmDel] = useState(false);
  const [tab, setTab] = useState<TabKey>('Trace');
  const [grouping, setGrouping] = useState<(typeof GROUPINGS)[number]>('occasions');

  const BADGES = BADGE_DEFS.map((b) => ({ name: b.name, desc: b.desc, unlocked: b.ok(live.dna?.outfit_count ?? 0, live.streakInfo.longest) }));
  const sigTags = live.dna?.tags?.length ? live.dna.tags.slice(0, 4) : latestOutfit?.result.tags ?? ['log a fit', 'to see', 'your tags'];
  const totalFits = live.dna?.outfit_count ?? 0;
  const byMonth: Record<string, Post[]> = {};
  live.myPosts.forEach((p) => { const k = p.date.slice(0, 3) + ' ' + p.date.slice(-4); (byMonth[k] ??= []).push(p); });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ paddingBottom: 48 }}>
      {/* Cover */}
      <View style={{ height: 240 }}>
        <Photo uri={latestOutfit?.photoUri ?? live.myPosts[0]?.photoUri} tone="#C4B098" style={{ width: '100%', height: 240 }} />
        <Pressable
          onPress={() => showToast('settings')}
          hitSlop={12}
          style={{ position: 'absolute', top: 54, right: 22 }}
        >
          <Text style={{ fontSize: 20, color: colors.paper }}>☰</Text>
        </Pressable>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
          <View style={{ height: 18, backgroundColor: colors.paper, opacity: 0.25 }} />
          <View style={{ height: 16, backgroundColor: colors.paper, opacity: 0.55 }} />
          <View style={{ height: 14, backgroundColor: colors.paper, opacity: 0.85 }} />
        </View>
      </View>

      {/* Name */}
      <View style={{ alignItems: 'center', marginTop: -6, paddingHorizontal: 22 }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 32, color: colors.ink }}>{profileName}</Text>
        <Text style={{ fontFamily: fonts.sans, fontSize: 9, letterSpacing: 2, color: colors.sand, marginTop: 4 }}>
          @{live.username.toUpperCase()}
        </Text>
      </View>

      {/* Stats strip */}
      <View style={st.stats}>
        <StatCell num={String(totalFits)} label="outfits traced" />
        <View style={st.statDiv} />
        <StatCell num={String(live.streakInfo.longest)} label="best streak" />
        <View style={st.statDiv} />
        <StatCell num={String(live.twins.length)} label="twins found" onPress={() => navigate('twins')} />
        <View style={st.statDiv} />
        <StatCell num={String(streak)} label="day streak" />
      </View>

      {/* Sub-tabs */}
      <View style={st.tabRow}>
        {TABS.map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[st.tabBtn, tab === t && st.tabBtnActive]}>
            <Text style={[st.tabText, tab === t && { color: colors.ink }]}>{t}</Text>
          </Pressable>
        ))}
      </View>

      {tab === 'Trace' && (
        <View style={{ paddingHorizontal: 22, paddingTop: 24, gap: 18 }}>
          <SectionLabel>YOUR SIGNATURE TRACE</SectionLabel>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {sigTags.slice(0, 3).map((t) => <Tag key={t} label={t} />)}
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {SIGNATURE_COLORS.map((c) => (
              <View
                key={c}
                style={{
                  width: 24, height: 24, borderRadius: 12, backgroundColor: c,
                  borderWidth: LIGHT_DOT(c) ? 1 : 0, borderColor: colors.line,
                }}
              />
            ))}
          </View>

          <Pressable onPress={() => navigate('dna')} style={st.card}>
            <SectionLabel>THIS MONTH</SectionLabel>
            <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 8 }}>
              {live.dna?.aesthetics?.[0] ? `Leaning ${live.dna.aesthetics[0].label.toLowerCase()} (${live.dna.aesthetics[0].pct}%).` : 'Log a fit to see your DNA.'}
            </Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted, marginTop: 6 }}>
              Your Style DNA is the average of every fit you log.
            </Text>
          </Pressable>

          <Pressable onPress={() => navigate('camera')} style={[st.card, { flexDirection: 'row', alignItems: 'center', gap: 14 }]}>
            <Text style={{ fontFamily: fonts.serif, fontSize: 28, color: colors.ink }}>{streak}</Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted, flex: 1 }}>
              day streak · best {live.streakInfo.longest} · {live.streakInfo.logged_today ? 'logged today' : 'log today to keep it alive'}
            </Text>
          </Pressable>

          <PillButton label="EXPLORE FULL ARCHIVE" onPress={() => setTab('Backlog')} />

          <Pressable onPress={() => navigate('dna')} style={st.miniRow}>
            <Text style={st.miniRowText}>Fashion DNA</Text>
            <Text style={{ fontSize: 16, color: colors.sand }}>›</Text>
          </Pressable>
          <Pressable onPress={() => navigate('premium')} style={st.miniRow}>
            <Text style={st.miniRowText}>DNA Premium</Text>
            <Text style={{ fontSize: 16, color: colors.sand }}>›</Text>
          </Pressable>
        </View>
      )}

      {tab === 'Saves' && (
        <View style={{ paddingHorizontal: 22, paddingTop: 28, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {BOARD_NAMES.map((name, i) => (
            <Pressable
              key={name}
              onPress={() => navigate('collection', { collectionName: name })}
              style={{ width: '48%', alignItems: 'center', marginBottom: 32 }}
            >
              <Polaroid
                width={150}
                tone={['#C4B098', '#B4A898', '#D8CFC4', '#E8D8C4'][i % 4]}
                tiltIndex={i}
                meta={'No. ' + String(savedPosts[name]?.length ?? 0).padStart(2, '0')}
                number={name}
                onPress={() => navigate('collection', { collectionName: name })}
              />
              <Text style={{ fontFamily: fonts.serifItalic, fontSize: 14, color: colors.ink, marginTop: 12 }}>{name}</Text>
              <Text style={{ fontFamily: fonts.sans, fontSize: 10, color: colors.faint, marginTop: 2 }}>
                {savedPosts[name]?.length ?? 0} fits
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {tab === 'Backlog' && (
        <View style={{ paddingHorizontal: 22, paddingTop: 24 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {GROUPINGS.map((g) => (
              <Pressable
                key={g}
                onPress={() => setGrouping(g)}
                style={[st.groupPill, grouping === g && { backgroundColor: colors.ink, borderColor: colors.ink }]}
              >
                <Text style={[st.groupPillText, grouping === g && { color: colors.paper }]}>{g.toUpperCase()}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={{ fontFamily: fonts.sans, fontSize: 10, color: colors.sand, marginTop: 12 }}>
            {grouping} rows · {totalFits} fits traced
          </Text>
          <Text style={{ fontFamily: fonts.serifItalic, fontSize: 15, color: colors.ink, marginTop: 12, marginBottom: 8 }}>
            Your wear archive. Every outfit becomes evidence of a style in motion.
          </Text>

          {live.myPosts.length === 0 && (
            <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.faint, marginTop: 18 }}>No fits yet. Capture your first outfit to start your archive.</Text>
          )}
          {Object.entries(byMonth).map(([k, posts]) => (
            <PolaroidGrid key={k} title={k} posts={posts} onTap={(p) => navigate('postDetail', { post: p })} />
          ))}

          <Pressable onPress={() => navigate('premium')} style={st.lockRow}>
            <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.sand }}>
              Unlock full archive · premium only
            </Text>
          </Pressable>
        </View>
      )}

      {tab === 'Badges' && (
        <View style={{ paddingHorizontal: 22, paddingTop: 24 }}>
          <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.sand, textAlign: 'center' }}>
            {BADGES.filter((b) => b.unlocked).length} of {BADGES.length} unlocked
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 18 }}>
            {BADGES.map((b, i) => (
              <Pressable
                key={b.name}
                onPress={() => showToast(b.desc)}
                style={[st.badgeCard, !b.unlocked && { borderStyle: 'dashed', opacity: 0.5 }]}
              >
                <View style={st.badgeCircle}>
                  <Text style={{ fontSize: 18, color: colors.ink }}>{BADGE_GLYPHS[i % BADGE_GLYPHS.length]}</Text>
                </View>
                <Text style={{ fontFamily: fonts.serif, fontSize: 15, color: colors.ink, marginTop: 10, textAlign: 'center' }}>
                  {b.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <View style={{ paddingHorizontal: 22, paddingTop: 8 }}>
          <Pressable onPress={logout} style={{ marginTop: 36, alignItems: 'center' }}>
            <Text style={{ fontFamily: fonts.sansMedium, fontSize: 11, letterSpacing: 2, color: colors.ink }}>LOG OUT</Text>
          </Pressable>
          <Pressable
            onPress={async () => {
              if (!confirmDel) { setConfirmDel(true); showToast('tap again to permanently delete'); return; }
              const { supabase } = await import('../supabase');
              const { error } = await supabase.rpc('delete_my_account');
              if (error) { showToast(error.message); return; }
              await logout();
            }}
            style={{ marginTop: 18, alignItems: 'center' }}
          >
            <Text style={{ fontFamily: fonts.sans, fontSize: 10, letterSpacing: 1.5, color: colors.error }}>
              {confirmDel ? 'TAP AGAIN TO DELETE ACCOUNT' : 'DELETE ACCOUNT'}
            </Text>
          </Pressable>

      </View>
    </ScrollView>
  );
}

function StatCell({ num, label, onPress }: { num: string; label: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
      <Text style={{ fontFamily: fonts.serif, fontSize: 24, color: colors.ink }}>{num}</Text>
      <Text style={{ fontFamily: fonts.sans, fontSize: 8, letterSpacing: 1.2, color: colors.sand, textTransform: 'uppercase', marginTop: 2 }}>
        {label}
      </Text>
    </Pressable>
  );
}

function PolaroidGrid({ title, posts, onTap }: {
  title: string; posts: Post[]; onTap: (p: Post) => void;
}) {
  return (
    <View style={{ marginTop: 22 }}>
      <SectionLabel>{title}</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 12 }}>
        {posts.map((p, j) => (
          <Polaroid
            key={p.idx}
            width={96}
            uri={p.photoUri}
            tone={p.tone}
            tiltIndex={j}
            meta={p.date.split(' · ')[1] ?? p.date}
            number={`No. ${String(j + 1).padStart(2, '0')}`}
            onPress={() => onTap(p)}
          />
        ))}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  stats: {
    flexDirection: 'row', alignItems: 'center', marginTop: 22,
    paddingHorizontal: 22, paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  statDiv: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: colors.line },
  tabRow: { flexDirection: 'row', paddingHorizontal: 22, borderBottomWidth: 1, borderBottomColor: colors.line },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 13, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabBtnActive: { borderBottomColor: colors.ink },
  tabText: { fontFamily: fonts.sans, fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', color: colors.faint },
  card: { borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 15 },
  miniRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line,
  },
  miniRowText: { fontFamily: fonts.serif, fontSize: 16, color: colors.ink },
  groupPill: {
    borderWidth: 1, borderColor: colors.tagBorder, borderRadius: 999,
    paddingVertical: 6, paddingHorizontal: 14,
  },
  groupPillText: { fontFamily: fonts.sans, fontSize: 10, letterSpacing: 1.5, color: colors.taupe },
  lockRow: {
    marginTop: 28, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.tagBorder,
    borderRadius: 12, padding: 14, alignItems: 'center',
  },
  badgeCard: {
    width: '48%', borderWidth: 1, borderColor: colors.line, borderRadius: 12,
    padding: 14, alignItems: 'center', marginBottom: 14,
  },
  badgeCircle: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#F7F7F7',
    alignItems: 'center', justifyContent: 'center',
  },
});
