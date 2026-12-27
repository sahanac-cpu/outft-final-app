import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../state';
import { Header, Photo } from '../ui';

export default function CollectionScreen() {
  const { navigate, goBack, params, savedPosts } = useApp();
  const name = params.collectionName ?? 'Night out';
  const saved = savedPosts[name] ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Header title={name} onBack={goBack} />
      <Text style={{ fontFamily: fonts.sans, fontSize: 10, color: colors.sand, textAlign: 'center', marginBottom: 10 }}>
        {saved.length} fits saved
      </Text>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {saved.length === 0 && (
          <Text style={{ fontFamily: fonts.serifItalic, fontSize: 14, color: colors.muted, padding: 22, textAlign: 'center' }}>
            Nothing saved here yet. Tap the bookmark on any fit to save it.
          </Text>
        )}
        <View style={st.grid}>
          {saved.map((post) => (
            <Pressable key={post.outfitId ?? post.idx} onPress={() => navigate('postDetail', { post })} style={st.tile}>
              <Photo uri={post.photoUri} tone={post.tone} style={{ width: '100%', height: '100%' }} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 1 },
  tile: { width: '33%', aspectRatio: 1, flexGrow: 1, maxWidth: '33.4%' },
  row: {
    flexDirection: 'row', gap: 16, alignItems: 'center', paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line,
  },
});
