import React, { useEffect, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../state';
import { Avatar, Header, Photo } from '../ui';
import * as api from '../api';

export default function CommentsScreen() {
  const { params, goBack, showToast, profileName, refreshAll } = useApp();
  const post = params.post!;
  const [comments, setComments] = useState<api.CommentRow[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => post.outfitId ? api.getComments(post.outfitId).then(setComments).catch((e) => showToast(e.message)) : Promise.resolve();
  useEffect(() => { load(); }, []);

  const send = async () => {
    const t = text.trim();
    if (!t || busy || !post.outfitId) return;
    setBusy(true);
    try { await api.addComment(post.outfitId, t); setText(''); refreshAll(); await load(); }
    catch (e: any) { showToast(e.message ?? 'Could not post'); }
    finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.paper }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header title="comments" onBack={goBack} />
      <View style={s.preview}>
        <Photo uri={post.photoUri} tone={post.tone} style={{ width: 44, height: 54, borderRadius: 4 }} />
        <View style={{ flex: 1 }}>
          <Text style={s.pHandle}>{post.handle}</Text>
          <Text style={s.pCaption} numberOfLines={1}>{post.caption}</Text>
        </View>
      </View>
      <FlatList
        data={comments}
        keyExtractor={(c) => c.id}
        ListEmptyComponent={<Text style={{ fontFamily: fonts.serifItalic, color: colors.muted, padding: 22 }}>No comments yet. Be the first.</Text>}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: '#F0EBE3' }} />}
        renderItem={({ item }) => (
          <View style={s.row}>
            <Avatar initials={api.initials(item.display_name)} color={api.colorFor(item.username)} size={32} />
            <View style={{ flex: 1 }}>
              <Text style={s.cName}>
                @{item.username} <Text style={s.cTime}>{api.ago(item.created_at)}</Text>
              </Text>
              <Text style={s.cText}>{item.body}</Text>
            </View>
          </View>
        )}
      />
      <View style={s.inputBar}>
        <Avatar initials={api.initials(profileName || "You")} color="#CDB89B" size={32} />
        <TextInput
          style={s.input}
          value={text}
          onChangeText={setText}
          placeholder="add a comment…"
          placeholderTextColor={colors.faint}
          onSubmitEditing={send}
        />
        <Pressable style={s.sendBtn} onPress={send}>
          <Text style={{ fontSize: 14, color: colors.paper }}>➤</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  preview: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F7F7F7', padding: 10 },
  pHandle: { fontFamily: fonts.sansMedium, fontSize: 12, color: colors.ink },
  pCaption: { fontFamily: fonts.serifItalic, fontSize: 13, color: colors.muted, marginTop: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingHorizontal: 22, paddingVertical: 12 },
  cName: { fontFamily: fonts.sansMedium, fontSize: 12, color: colors.ink },
  cTime: { fontFamily: fonts.sans, fontSize: 10, color: colors.faint },
  cText: { fontFamily: fonts.serif, fontSize: 14, color: colors.ink, marginTop: 2 },
  inputBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 22, paddingVertical: 10,
    borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.paper,
  },
  input: {
    flex: 1, backgroundColor: '#F7F7F7', borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 8,
    fontFamily: fonts.serif, fontSize: 14, color: colors.ink,
  },
  sendBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: colors.ink,
    alignItems: 'center', justifyContent: 'center',
  },
});
