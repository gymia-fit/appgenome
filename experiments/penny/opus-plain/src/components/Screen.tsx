import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { colors, space } from '../theme';
import { insets } from './insets';

/** Scrollable page body, centred with a max width so it reads well on wide web screens. */
export const Screen = ({ children }: { children: ReactNode }) => (
  <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <View style={styles.inner}>{children}</View>
  </ScrollView>
);

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bg },
  content: { paddingTop: insets.top + space.lg, paddingBottom: space.xxl, paddingHorizontal: space.lg },
  inner: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: space.lg },
});
