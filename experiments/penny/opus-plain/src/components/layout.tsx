import React from 'react';
import { Platform, ScrollView, StatusBar, StyleSheet, View, useWindowDimensions } from 'react-native';
import { colors, maxContentWidth, space } from '../theme';
import { Txt } from './ui';

/**
 * Approximate safe-area insets. No safe-area library is installed, so this
 * uses the status bar height on Android (edge-to-edge is on) and the usual
 * notch / home-indicator sizes on iOS. The web has no insets.
 */
export function useInsets(): { top: number; bottom: number } {
  const { width, height } = useWindowDimensions();
  if (Platform.OS === 'android') return { top: StatusBar.currentHeight ?? 24, bottom: 16 };
  if (Platform.OS === 'ios') {
    const notched = Math.max(width, height) >= 812;
    return { top: notched ? 50 : 20, bottom: notched ? 28 : 0 };
  }
  return { top: 0, bottom: 0 };
}

export function ScreenHeader({
  title,
  subtitle,
  right,
  left,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  left?: React.ReactNode;
}) {
  return (
    <View style={styles.header}>
      {left}
      <View style={styles.headerText}>
        <Txt variant="title" accessibilityRole="header">
          {title}
        </Txt>
        {subtitle ? (
          <Txt variant="caption" color={colors.textMuted}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
    </View>
  );
}

/** Scrollable screen body with a centred column on wide screens. */
export function Screen({ children, header }: { children: React.ReactNode; header?: React.ReactNode }) {
  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.column}>
        {header}
        {children}
      </View>
    </ScrollView>
  );
}

export const layoutStyles = StyleSheet.create({
  column: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space.lg,
  },
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: { paddingBottom: space.xxl },
  column: { ...layoutStyles.column, gap: space.lg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingTop: space.lg,
  },
  headerText: { flex: 1 },
});
