import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../state';
import { Avatar, Header } from '../ui';
import * as api from '../api';

export default function MessagesScreen() {
  const { navigate, showToast } = useApp();
  const [rows, setRows] = useState<api.Conversation[] | null>(null);
  useEffect(() => {
    api.getConversations().then(setRows).catch((e) => { showToast(e.message); setRows([]); });
  }, []);
  return (
    <View style={s.root}>
      <Header title="messages" onClose={() => navigate('home')} />
      {rows === null ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.ink} /> : (
        <ScrollView>
          {rows.length === 0 && (
            <Text style={s.empty}>No messages yet. Open someone's profile from your feed or twins and tap message.</Text>
          )}
          {rows.map((c) => {
            const uname = c.username ?? 'user';
            return (
              <Pressable key={c.partner_id} style={s.row} onPress={() => navigate('chat', { userId: c.partner_id, username: uname })}>
                <Avatar initials={api.initials(c.display_name ?? uname)} color={api.colorFor(uname)} size={44} />
                <View style={s.col}>
                  <Text style={s.name}>@{uname}</Text>
                  <Text style={s.last} numberOfLines={1}>{c.last_from_me ? 'you: ' : ''}{c.last_body}</Text>
                </View>
                <Text style={s.time}>{api.ago(c.last_at)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  empty: { fontFamily: fonts.serifItalic, fontSize: 14, color: colors.muted, padding: 22 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 14, paddingHorizontal: 22,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line,
  },
  col: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.sans, fontSize: 13, color: colors.ink },
  last: { fontFamily: fonts.serifItalic, fontSize: 13, color: colors.muted },
  time: { fontFamily: fonts.sans, fontSize: 10, color: colors.sand },
});
