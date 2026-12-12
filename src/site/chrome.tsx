import { useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

/**
 * The website's own look (not part of the library): a dark docs site.
 * Generated brands only appear inside previews.
 */
export const C = {
  bg: '#0a0c10',
  panel: '#11141b',
  panelAlt: '#171b24',
  border: '#232836',
  text: '#eef1f6',
  muted: '#a3abba',
  faint: '#6b7383',
  accent: '#7cb2ff',
  ok: '#4cc38a',
  bad: '#ff7a7a',
  warn: '#f5b84a',
};
export const MONO = Platform.select({ web: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', default: 'monospace' });
export const MAX_W = 1180;

export const T = ({ children, size = 15, muted, faint, bold, mono, color, style, numberOfLines }: {
  children: ReactNode;
  size?: number;
  muted?: boolean;
  faint?: boolean;
  bold?: boolean;
  mono?: boolean;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) => (
  <Text numberOfLines={numberOfLines} style={[{ color: color ?? (faint ? C.faint : muted ? C.muted : C.text), fontSize: size, lineHeight: Math.round(size * (size > 28 ? 1.15 : 1.5)), fontWeight: bold ? '700' : '400', fontFamily: mono ? MONO : undefined }, style]}>
    {children}
  </Text>
);

export const H = ({ children, level = 2 }: { children: ReactNode; level?: 1 | 2 | 3 }) => (
  <T size={level === 1 ? 52 : level === 2 ? 34 : 20} bold style={{ letterSpacing: level === 1 ? -1.5 : -0.6 }}>{children}</T>
);

export const Eyebrow = ({ children }: { children: ReactNode }) => (
  <T size={12} bold color={C.accent} style={{ letterSpacing: 1.4, textTransform: 'uppercase' }}>{children}</T>
);

export const Btn = ({ label, onPress, kind = 'secondary' }: { label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'ghost' }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    style={({ pressed }) => [s.btn, kind === 'primary' && s.btnPrimary, kind === 'ghost' && s.btnGhost, pressed && { transform: [{ scale: 0.97 }] }]}
  >
    <T size={14} bold color={kind === 'primary' ? C.bg : C.text}>{label}</T>
  </Pressable>
);

export const Pill = ({ label, active, onPress, tone }: { label: string; active?: boolean; onPress: () => void; tone?: 'bad' }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!active }} style={[s.pill, active && s.pillOn, tone === 'bad' && !active && { borderColor: C.bad }]}>
    <T size={13} color={active ? C.bg : tone === 'bad' ? C.bad : C.text} bold={active}>{label}</T>
  </Pressable>
);

export const Link = ({ label, onPress, size = 14, active }: { label: string; onPress: () => void; size?: number; active?: boolean }) => {
  const [hover, setHover] = useState(false);
  return (
    <Pressable onPress={onPress} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)} accessibilityRole="link">
      <T size={size} color={hover || active ? C.text : C.muted} bold={active}>{label}</T>
    </Pressable>
  );
};

export const openUrl = (url: string) => void Linking.openURL(url);

const copy = (text: string) => {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) void navigator.clipboard.writeText(text);
};

/** A code block with a copy button. */
export const Code = ({ code, title }: { code: string; title?: string }) => {
  const [copied, setCopied] = useState(false);
  return (
    <View style={s.code}>
      <View style={s.codeHead}>
        <T size={12} faint mono>{title ?? ''}</T>
        <Pressable
          onPress={() => {
            copy(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          accessibilityRole="button"
          accessibilityLabel="Copy code"
        >
          <T size={12} color={copied ? C.ok : C.muted}>{copied ? 'Copied' : 'Copy'}</T>
        </Pressable>
      </View>
      <ScrollView horizontal contentContainerStyle={{ padding: 16 }}>
        <T size={13} mono style={{ lineHeight: 20 }}>{code}</T>
      </ScrollView>
    </View>
  );
};

export const Panel = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.panel, style]}>{children}</View>;

/** A page section: centred column with an eyebrow, title and intro. */
export const Section = ({ eyebrow, title, intro, children, onLayout }: { eyebrow?: string; title?: string; intro?: string; children: ReactNode; onLayout?: (y: number) => void }) => (
  <View style={s.section} onLayout={(e) => onLayout?.(e.nativeEvent.layout.y)}>
    {eyebrow || title || intro ? (
      <View style={{ gap: 10, maxWidth: 760 }}>
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        {title ? <H>{title}</H> : null}
        {intro ? <T size={17} muted>{intro}</T> : null}
      </View>
    ) : null}
    {children}
  </View>
);

const s = StyleSheet.create({
  btn: { minHeight: 44, paddingHorizontal: 18, borderRadius: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: C.border, backgroundColor: C.panelAlt },
  btnPrimary: { backgroundColor: C.accent, borderColor: C.accent },
  btnGhost: { backgroundColor: 'transparent', borderColor: 'transparent' },
  pill: { paddingHorizontal: 12, minHeight: 32, justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: C.border, backgroundColor: C.panelAlt },
  pillOn: { backgroundColor: C.text, borderColor: C.text },
  code: { backgroundColor: '#07090d', borderRadius: 12, borderWidth: 1, borderColor: C.border, overflow: 'hidden' },
  codeHead: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border },
  panel: { backgroundColor: C.panel, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 20, gap: 12 },
  section: { width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 24, paddingVertical: 56, gap: 28 },
});
