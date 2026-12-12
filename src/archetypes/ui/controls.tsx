import { Enter, NATIVE_DRIVER, Selectable, useMotion, framesOf, framesStyle } from './motion';
import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, TextInput, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import { useTheme } from '../../runtime/theme';
import { Icon, IconButton, IconTile, Swatch, type IconSource } from './kit';
import { Button, Divider, Row, Tap, Txt, useStackedFloat } from './primitives';
import { announce, useScreenReader } from '../../runtime/a11y';

/**
 * Elementary controls: the set every UI kit ships (Material 3, Apple HIG,
 * shadcn/ui, gluestack, React Native Paper). Each reads its genes from the
 * theme and its sizes from the design tokens, so a shuffle restyles all of
 * them together and the genome rules keep them consistent with each other.
 */

/** Spinner turn time. Motion tokens are for transitions; an indicator keeps turning even on still brands. */
const SPIN_MS = 900;
/** How long a snackbar stays (M3: 4–10 s; long enough to reach Undo). */
const SNACK_MS = 6000;
/** Screen-reader users need longer to find and reach the action (WCAG 2.2.1). */
const SNACK_READER_FACTOR = 3;

/** Switches, checks and radios move with the toggle role. */
const useAnimatedFlag = (on: boolean): Animated.Value => useMotion('toggle', on);

/* ------------------------------ Selection ------------------------------ */

/**
 * Switch. `thumb: plain` is the iOS look (light thumb on a filled track);
 * `thumb: icon` the Material 3 look (thumb carries a check or a cross).
 * Off tracks keep a 3:1 outline so the control is visible without colour.
 */
export const Switch = ({ value, onChange, label, hint }: { value: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) => {
  const theme = useTheme();
  const h = theme.ui.icon.xl;
  const w = h + theme.ui.icon.md;
  const pad = theme.ui.space.tight;
  const knob = h - 2 * pad;
  const x = useAnimatedFlag(value);
  const material = theme.genes.switch?.thumb === 'icon';
  // The thumb slides by transform so the move runs on the UI thread.
  const slide = x.interpolate({ inputRange: [0, 1], outputRange: [0, w - 2 * pad - knob] });
  return (
    <Tap role="switch" checked={value} label={label} onPress={() => onChange(!value)} align="stretch">
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Txt>{label}</Txt>
          {hint ? <Txt variant="caption">{hint}</Txt> : null}
        </View>
        <View
          style={{
            width: w,
            height: h,
            borderRadius: theme.shape.switchTrack,
            backgroundColor: value ? theme.colors.accent : theme.colors.surfaceAlt,
            borderWidth: value ? 0 : theme.ui.track.line,
            borderColor: theme.system.border.strong,
            justifyContent: 'center',
          }}
        >
          <Animated.View
            style={{
              position: 'absolute',
              left: pad,
              transform: [{ translateX: slide }],
              width: knob,
              height: knob,
              borderRadius: Math.max(0, theme.shape.switchTrack - pad),
              backgroundColor: material ? (value ? theme.colors.onAccent : theme.system.border.strong) : theme.ui.media.onMedia,
              alignItems: 'center',
              justifyContent: 'center',
              ...(material ? {} : theme.lift(1)),
            }}
          >
            {material ? <Icon name={value ? 'check' : 'close'} size="xs" color={value ? theme.colors.accentText : theme.colors.surface} /> : null}
          </Animated.View>
        </View>
      </Row>
    </Tap>
  );
};

/** Checkbox. `mark: check` fills the box and draws a check; `mark: fill` keeps the outline and fills an inner square. */
export const Checkbox = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => {
  const theme = useTheme();
  const box = theme.ui.icon.md;
  const mark = theme.genes.checkbox?.mark ?? 'check';
  const solid = checked && mark === 'check';
  return (
    <Tap role="checkbox" checked={checked} label={label} onPress={() => onChange(!checked)} align="stretch">
      <Row gap="inline">
        <View
          style={{
            width: box,
            height: box,
            borderRadius: theme.shape.checkbox,
            borderWidth: solid ? 0 : theme.ui.track.line,
            borderColor: checked ? theme.colors.accent : theme.system.border.strong,
            backgroundColor: solid ? theme.colors.accent : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {solid ? <Icon name="check" size="xs" color={theme.colors.onAccent} strokeWidth={theme.ui.track.thin / 2 + 1} /> : null}
          {checked && !solid ? (
            <View style={{ width: box / 2, height: box / 2, borderRadius: Math.max(0, theme.shape.checkbox - theme.ui.track.line), backgroundColor: theme.colors.accent }} />
          ) : null}
        </View>
        <Txt style={{ flex: 1 }}>{label}</Txt>
      </Row>
    </Tap>
  );
};

/** One radio group. `style: dot` draws a centre dot; `style: ring` thickens the ring. */
export const RadioGroup = <T extends string>({ value, options, onChange, label }: { value: T; options: readonly { value: T; label: string; swatch?: string }[]; onChange: (v: T) => void; label: string }) => {
  const theme = useTheme();
  const box = theme.ui.icon.md;
  const ring = theme.genes.radio?.style === 'ring';
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Tap key={o.value} role="radio" checked={on} label={o.label} onPress={() => onChange(o.value)} align="stretch">
            <Row gap="inline">
              <View
                style={{
                  width: box,
                  height: box,
                  borderRadius: box / 2,
                  borderWidth: on && ring ? box / 2 - theme.ui.track.thin : theme.ui.track.line,
                  borderColor: on ? theme.colors.accent : theme.system.border.strong,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {on && !ring ? <View style={{ width: box / 2, height: box / 2, borderRadius: box / 4, backgroundColor: theme.colors.accent }} /> : null}
              </View>
              {o.swatch ? <Swatch color={o.swatch} /> : null}
              <Txt style={{ flex: 1 }}>{o.label}</Txt>
            </Row>
          </Tap>
        );
      })}
    </View>
  );
};

/**
 * Segmented control: 2–5 mutually exclusive options shown at once.
 * sliding = iOS (a raised segment on a tinted track), outlined = M3 segmented
 * buttons (check on the selected one), underline = text with an indicator.
 */
export const Segmented = <T extends string>({ value, options, onChange, label }: { value: T; options: readonly { value: T; label: string; swatch?: string }[]; onChange: (v: T) => void; label: string }) => {
  const theme = useTheme();
  const style = theme.genes.segmented?.style ?? 'sliding';
  const outer = theme.shape.chip;
  const pad = style === 'sliding' ? theme.ui.space.hairline : 0;
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        borderRadius: outer,
        padding: pad,
        backgroundColor: style === 'sliding' ? theme.colors.surfaceAlt : 'transparent',
        borderWidth: style === 'outlined' ? theme.ui.track.line / 2 : 0,
        borderColor: theme.system.border.strong,
        overflow: 'hidden',
      }}
    >
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <Tap key={o.value} role="tab" selected={on} label={o.label} onPress={() => onChange(o.value)} style={{ flex: 1 }} align="stretch">
            <Selectable on={on} style={{ flex: 1 }}>
              <View
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: theme.ui.space.tight,
                  paddingHorizontal: theme.ui.space.stack,
                  borderRadius: style === 'sliding' ? Math.max(0, outer - pad) : 0,
                  backgroundColor: on ? (style === 'sliding' ? theme.colors.surface : style === 'outlined' ? theme.colors.accentSoft : 'transparent') : 'transparent',
                  borderLeftWidth: style === 'outlined' && i > 0 ? theme.ui.track.line / 2 : 0,
                  borderColor: theme.system.border.strong,
                  borderBottomWidth: style === 'underline' ? (on ? theme.ui.track.line : StyleSheet.hairlineWidth) : 0,
                  borderBottomColor: on ? theme.colors.accent : theme.colors.border,
                  ...(on && style === 'sliding' ? theme.lift(1) : {}),
                }}
              >
                {on && style === 'outlined' ? <Icon name="check" size="sm" color={theme.colors.accentText} /> : null}
                {o.swatch ? <Swatch color={o.swatch} /> : null}
                <Txt variant="headline" numberOfLines={1} color={on && style !== 'sliding' ? theme.colors.accentText : on ? theme.colors.text : theme.colors.textMuted}>
                  {o.label}
                </Txt>
              </View>
            </Selectable>
          </Tap>
        );
      })}
    </View>
  );
};

/**
 * Slider for a value on a short scale. Drag or tap the track; screen readers
 * get an adjustable control with increment/decrement. Thumb `round` (classic)
 * or `bar` (Material 3 expressive); the track weight follows the progress bar.
 */
export const Slider = ({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  labelHidden = false,
  format = (v: number) => String(v),
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  label: string;
  /** The row it sits in already says what it is: the label is only read out. */
  labelHidden?: boolean;
  format?: (v: number) => string;
}) => {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const track = theme.genes.slider?.track === 'thin' ? theme.ui.track.thin : theme.ui.track.thick;
  const bar = theme.genes.slider?.thumb === 'bar';
  const thumbW = bar ? theme.ui.track.thin : theme.ui.icon.md;
  const thumbH = bar ? theme.ui.icon.xl : theme.ui.icon.md;
  const share = (value - min) / Math.max(1e-9, max - min);
  const snap = (v: number) => Math.min(max, Math.max(min, Math.round((v - min) / step) * step + min));
  const fromX = (x: number) => (width > 0 ? onChange(snap(min + (Math.min(width, Math.max(0, x)) / width) * (max - min))) : undefined);
  return (
    <View style={{ gap: theme.ui.space.tight }}>
      <Row style={{ justifyContent: 'space-between' }}>
        {labelHidden ? <View /> : <Txt variant="label">{label}</Txt>}
        <Txt variant="headline" style={{ fontVariant: ['tabular-nums'] }}>{format(value)}</Txt>
      </Row>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={format(value)}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => onChange(snap(value + (e.nativeEvent.actionName === 'increment' ? step : -step)))}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => fromX(e.nativeEvent.locationX)}
        onResponderMove={(e) => fromX(e.nativeEvent.locationX)}
        style={{ height: theme.ui.hit, justifyContent: 'center' }}
      >
        <View pointerEvents="none" style={{ height: track, borderRadius: track / 2, backgroundColor: theme.colors.surfaceAlt, overflow: 'hidden' }}>
          <View style={{ width: `${Math.round(share * 100)}%`, height: '100%', backgroundColor: theme.colors.accent }} />
        </View>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: Math.max(0, share * width - thumbW / 2),
            width: thumbW,
            height: thumbH,
            borderRadius: thumbW / 2,
            backgroundColor: bar ? theme.colors.accent : theme.ui.media.onMedia,
            borderWidth: bar ? 0 : theme.ui.track.line,
            borderColor: theme.colors.accent,
            ...(bar ? {} : theme.lift(1)),
          }}
        />
      </View>
    </View>
  );
};

/* -------------------------------- Input -------------------------------- */

/**
 * Text field with a visible label (never placeholder-only, NN/g), focus ring in
 * the accent, error text under the field. Styles: outlined, filled, underline;
 * label above the field or inside it.
 */
export const TextField = ({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  error,
  leading,
  trailing,
  radius,
  onSubmit,
  labelHidden,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  error?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Override the corner (the search field uses its own shape gene). */
  radius?: number;
  onSubmit?: () => void;
  /** Search only: the magnifier and placeholder say what it is; the label stays for screen readers. */
  labelHidden?: boolean;
}) => {
  const theme = useTheme();
  const [focus, setFocus] = useState(false);
  const style = theme.genes['text-field']?.style ?? 'outlined';
  const inside = !labelHidden && theme.genes['text-field']?.label === 'inside';
  const r = radius ?? theme.shape.field;
  const line = error ? theme.colors.danger : focus ? theme.colors.accent : theme.system.border.strong;
  const box: ViewStyle =
    style === 'outlined'
      ? { borderWidth: focus || error ? theme.ui.track.line : theme.ui.track.line / 2, borderColor: line, borderRadius: r, backgroundColor: theme.colors.surface }
      : style === 'filled'
        ? { backgroundColor: theme.colors.surfaceAlt, borderTopLeftRadius: r, borderTopRightRadius: r, borderBottomWidth: focus || error ? theme.ui.track.line : theme.ui.track.line / 2, borderBottomColor: line }
        : { borderBottomWidth: focus || error ? theme.ui.track.line : theme.ui.track.line / 2, borderBottomColor: line };
  return (
    <View style={{ gap: theme.ui.space.tight }}>
      {inside || labelHidden ? null : <Txt variant="label">{label}</Txt>}
      <View
        style={[
          {
            minHeight: multiline ? theme.ui.chart.sm : theme.system.size.input,
            flexDirection: 'row',
            alignItems: multiline ? 'flex-start' : 'center',
            gap: theme.ui.space.inline,
            paddingHorizontal: style === 'underline' ? 0 : theme.ui.space.stack,
            paddingVertical: theme.ui.space.tight,
          },
          box,
        ]}
      >
        {leading}
        <View style={{ flex: 1 }}>
          {inside && (focus || value.length > 0) ? <Txt variant="micro" color={focus ? theme.colors.accentText : theme.colors.textMuted}>{label}</Txt> : null}
          <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={inside && !focus && value.length === 0 ? label : placeholder}
            placeholderTextColor={theme.colors.textMuted}
            multiline={multiline}
            accessibilityLabel={label}
            accessibilityHint={error}
            maxFontSizeMultiplier={theme.ui.textScale.body}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            onSubmitEditing={onSubmit}
            style={[theme.type.body, { flex: 1, color: theme.colors.text, outlineStyle: 'none' } as object]}
          />
        </View>
        {trailing}
      </View>
      {error ? (
        <View accessibilityLiveRegion="polite">
          <Txt variant="caption" color={theme.colors.danger}>{error}</Txt>
        </View>
      ) : null}
    </View>
  );
};

/** Search field: magnifier, query, and a clear control (an icon, or the word "Clear"). */
export const SearchField = ({ value, onChangeText, label }: { value: string; onChangeText: (v: string) => void; label: string }) => {
  const theme = useTheme();
  const clear =
    value.length === 0 ? null : theme.genes.search?.clear === 'text' ? (
      <Tap label="Clear search" onPress={() => onChangeText('')}>
        <Txt variant="headline" color={theme.colors.accentText}>Clear</Txt>
      </Tap>
    ) : (
      <Tap label="Clear search" onPress={() => onChangeText('')}>
        <Icon name="close" size="sm" color={theme.colors.textMuted} />
      </Tap>
    );
  return (
    <View accessibilityRole="search">
      <TextField
        label={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={label}
        radius={theme.shape.search}
        labelHidden
        leading={<Icon name="search" size="md" color={theme.colors.textMuted} />}
        trailing={clear}
      />
    </View>
  );
};

/* ---------------------------- Communication ---------------------------- */

/** Badge: a count or a short status. Without content it is a dot. `fill: solid` spends the accent budget. */
export const Badge = memo(({ value, tone = 'accent' }: { value?: string | number; tone?: 'accent' | 'neutral' }) => {
  const theme = useTheme();
  const solid = theme.genes.badge?.fill === 'solid' && tone === 'accent';
  const bg = tone === 'neutral' ? theme.colors.surfaceAlt : solid ? theme.colors.accent : theme.colors.accentSoft;
  const fg = tone === 'neutral' ? theme.colors.text : solid ? theme.colors.onAccent : theme.colors.accentText;
  if (value === undefined) return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: theme.ui.track.thick, height: theme.ui.track.thick, borderRadius: theme.ui.track.thick / 2, backgroundColor: theme.colors.accent }} />;
  return (
    <View style={{ minWidth: theme.ui.icon.md, height: theme.ui.icon.md, paddingHorizontal: theme.ui.space.tight, borderRadius: theme.shape.badge, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Txt variant="micro" color={fg} style={{ fontVariant: ['tabular-nums'] }}>{value}</Txt>
    </View>
  );
});
Badge.displayName = 'Badge';

/** Avatar: a person's initials or a person icon on the brand tint, shaped by its gene (round by default, rule people-not-icons). */
export const Avatar = memo(({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) => {
  const theme = useTheme();
  const px = theme.ui.avatar[size];
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={name} style={{ width: px, height: px, borderRadius: theme.shape.avatar(px), backgroundColor: theme.colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
      {theme.genes.avatar?.fallback === 'icon' ? (
        <Icon name="profile" size={size === 'lg' ? 'lg' : 'sm'} color={theme.colors.accentText} />
      ) : (
        <Txt
          variant={size === 'lg' ? 'title' : 'headline'}
          color={theme.colors.accentText}
          style={size === 'lg' ? { fontSize: theme.ui.type.initials.size, lineHeight: theme.ui.type.initials.lineHeight } : undefined}
        >
          {initials}
        </Txt>
      )}
    </View>
  );
});
Avatar.displayName = 'Avatar';

/** Indeterminate progress: a turning ring, or three pulsing dots (rule calm-motion-indicators). */
export const Spinner = ({ label = 'Loading' }: { label?: string }) => {
  const theme = useTheme();
  const t = useRef(new Animated.Value(0)).current;
  const dots = theme.genes.spinner?.style === 'dots';
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: SPIN_MS, easing: Easing.linear, useNativeDriver: NATIVE_DRIVER }));
    loop.start();
    return () => loop.stop();
  }, [t]);
  const size = theme.ui.icon.lg;
  if (dots) {
    return (
      <View accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-busy style={{ flexDirection: 'row', gap: theme.ui.space.tight, alignItems: 'center', height: size }}>
        {[0, 1, 2].map((i) => (
          <Animated.View
            key={i}
            style={{
              width: theme.ui.track.thick,
              height: theme.ui.track.thick,
              borderRadius: theme.ui.track.thick / 2,
              backgroundColor: theme.colors.accent,
              opacity: t.interpolate({ inputRange: [0, (i + 1) / 4, 1], outputRange: [0.3, 1, 0.3] }),
            }}
          />
        ))}
      </View>
    );
  }
  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      aria-busy
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: theme.ui.track.thin,
        borderColor: theme.colors.surfaceAlt,
        borderTopColor: theme.colors.accent,
        transform: [{ rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
      }}
    />
  );
};

/** In-page tabs (Material "secondary tabs"): underline or pill indicator, tabs fill the row or hug their labels. */
export const Tabs = <T extends string>({ value, options, onChange, label }: { value: T; options: readonly { value: T; label: string; count?: number }[]; onChange: (v: T) => void; label: string }) => {
  const theme = useTheme();
  const pill = theme.genes.tabs?.indicator === 'pill';
  const fill = theme.genes.tabs?.width !== 'hug';
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={{ flexDirection: 'row', gap: pill ? theme.ui.space.tight : 0, borderBottomWidth: pill ? 0 : StyleSheet.hairlineWidth, borderBottomColor: theme.colors.border }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Tap key={o.value} role="tab" selected={on} label={o.label} onPress={() => onChange(o.value)} style={fill ? { flex: 1 } : undefined}>
            <Selectable on={on} style={fill ? { flex: 1 } : undefined}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.ui.space.tight,
                  paddingHorizontal: theme.ui.space.stack,
                  paddingVertical: theme.ui.space.inline,
                  borderRadius: pill ? theme.shape.chip : 0,
                  backgroundColor: pill && on ? theme.colors.accent : 'transparent',
                  borderBottomWidth: !pill && on ? theme.ui.track.line : 0,
                  borderBottomColor: theme.colors.accent,
                  alignSelf: fill ? 'stretch' : 'auto',
                  justifyContent: 'center',
                }}
              >
                <Txt variant="headline" color={pill && on ? theme.colors.onAccent : on ? theme.colors.accentText : theme.colors.textMuted}>{o.label}</Txt>
                {o.count !== undefined ? <Badge value={o.count} tone={on ? 'accent' : 'neutral'} /> : null}
              </View>
            </Selectable>
          </Tap>
        );
      })}
    </View>
  );
};

/** Banner: an in-flow message that stays until dealt with. Tonal fill, a coloured edge bar, or an outline. */
export const Banner = ({ tone = 'info', title, body, action, onAction }: { tone?: 'info' | 'success' | 'danger'; title: string; body?: string; action?: string; onAction?: () => void }) => {
  const theme = useTheme();
  const style = theme.genes.banner?.style ?? 'tonal';
  const color = tone === 'success' ? theme.colors.success : tone === 'danger' ? theme.colors.danger : theme.colors.accentText;
  const frame: ViewStyle =
    style === 'tonal'
      ? { backgroundColor: theme.colors.accentSoft }
      : style === 'bar'
        ? { ...theme.surface(1), borderLeftWidth: theme.ui.track.thin, borderLeftColor: color }
        : { borderWidth: theme.ui.track.line / 2, borderColor: color };
  return (
    <View accessibilityRole={tone === 'danger' ? 'alert' : undefined} style={[{ flexDirection: 'row', gap: theme.ui.space.stack, padding: theme.ui.space.inset, borderRadius: theme.shape.surface, alignItems: 'flex-start' }, frame]}>
      <Icon name={tone} size="md" color={color} />
      <View style={{ flex: 1, gap: theme.ui.space.tight }}>
        <Txt variant="headline">{title}</Txt>
        {body ? <Txt variant="caption">{body}</Txt> : null}
        {action && onAction ? (
          <Tap role="button" label={action} onPress={onAction} align="flex-start" style={{ alignSelf: 'flex-start' }}>
            <Txt variant="headline" color={theme.colors.accentText}>{action}</Txt>
          </Tap>
        ) : null}
      </View>
    </View>
  );
};

/**
 * Snackbar: a brief message about an action just taken, with at most one
 * action (usually Undo). Leaves on its own. On its own it is pinned to the
 * bottom gutter of whatever contains it, raised by `offset` (to clear a bar or
 * a fab). In Page's `snackbar` slot it takes its place in the stack instead:
 * above Page's footer, under its fab.
 */
export const Snackbar = ({
  message,
  action,
  onAction,
  onDismiss,
  offset = 0,
}: {
  message: string | null;
  action?: string;
  onAction?: () => void;
  onDismiss: () => void;
  /** Extra room under it when pinned, e.g. the height of a bar it must not cover. Ignored in Page's slot. */
  offset?: number;
}) => {
  const theme = useTheme();
  const stacked = useStackedFloat();
  const shown = useMotion('overlayIn', message !== null, 'overlayOut');
  const [text, setText] = useState(message);
  // With a screen reader on, the message is spoken and stays long enough to reach the action.
  const reader = useScreenReader();
  useEffect(() => {
    if (message === null) return undefined;
    setText(message);
    if (reader) announce(action ? `${message}. ${action} available.` : message);
    const id = setTimeout(onDismiss, reader ? SNACK_MS * SNACK_READER_FACTOR : SNACK_MS);
    return () => clearTimeout(id);
  }, [message, onDismiss, reader, action]);
  // Once it has left, it gives its place back (in Page's stack the fab steps down again).
  const leaving = theme.ui.motion.roles.overlayOut.duration;
  useEffect(() => {
    if (message !== null) return undefined;
    const id = setTimeout(() => setText(null), leaving);
    return () => clearTimeout(id);
  }, [message, leaving]);
  if (message === null && text === null) return null;
  const inverse = theme.genes.snackbar?.tone !== 'surface';
  const bg = inverse ? theme.colors.text : theme.colors.surface;
  const fg = inverse ? theme.colors.bg : theme.colors.text;
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      pointerEvents={message === null ? 'none' : 'auto'}
      style={{
        ...(stacked
          ? null
          : { position: 'absolute', left: theme.ui.space.gutter, right: theme.ui.space.gutter, bottom: theme.ui.space.gutter + offset, zIndex: theme.ui.z.overlay }),
        ...framesStyle(shown, framesOf(theme, 'overlay', theme.ui.space.section)),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.stack, paddingLeft: theme.ui.space.inset, paddingRight: theme.ui.space.tight, minHeight: theme.ui.hit + theme.ui.space.inline, borderRadius: theme.shape.surface, backgroundColor: bg, ...theme.lift(3), borderWidth: inverse ? 0 : theme.system.border.width, borderColor: theme.colors.border }}>
        <Txt color={fg} style={{ flex: 1 }}>{text}</Txt>
        {action && onAction ? (
          theme.genes.snackbar?.action === 'button' ? (
            <Button label={action} kind="secondary" onPress={() => { onAction(); onDismiss(); }} />
          ) : (
            <Tap label={action} onPress={() => { onAction(); onDismiss(); }}>
              <Txt variant="headline" color={inverse ? theme.colors.accentSoft : theme.colors.accentText}>{action}</Txt>
            </Tap>
          )
        ) : null}
      </View>
    </Animated.View>
  );
};

/** Snackbar state for a screen: show(message, undo?) and the props to spread. */
export const useSnackbar = () => {
  const [state, setState] = useState<{ message: string; undo?: () => void } | null>(null);
  const dismiss = useRef(() => setState(null)).current;
  return {
    show: (message: string, undo?: () => void) => setState({ message, undo }),
    props: { message: state?.message ?? null, action: state?.undo ? 'Undo' : undefined, onAction: state?.undo, onDismiss: dismiss },
  };
};

/* ----------------------------- Containment ----------------------------- */

/**
 * Accordion: rows that expand in place. Chevron or plus/minus (rule
 * disclosure-vs-navigation keeps it apart from navigating rows); one open at a
 * time or many.
 */
export const Accordion = ({ items }: { items: readonly { title: string; body: string }[] }) => {
  const theme = useTheme();
  const [open, setOpen] = useState<readonly number[]>([]);
  const one = theme.genes.accordion?.open !== 'many';
  const plus = theme.genes.accordion?.icon === 'plus';
  const toggle = (i: number) => setOpen((o) => (o.includes(i) ? o.filter((x) => x !== i) : one ? [i] : [...o, i]));
  return (
    <View style={[{ borderRadius: theme.shape.surface, paddingHorizontal: theme.ui.space.inset }, theme.surface(1)]}>
      {items.map((it, i) => {
        const on = open.includes(i);
        return (
          <View key={it.title}>
            {i > 0 ? <Divider /> : null}
            <Tap role="button" label={it.title} expanded={on} onPress={() => toggle(i)} align="stretch">
              <Row style={{ justifyContent: 'space-between', paddingVertical: theme.ui.space.inline }}>
                <Txt variant="headline" style={{ flex: 1 }}>{it.title}</Txt>
                <View style={{ transform: [{ rotate: !plus && on ? '180deg' : '0deg' }] }}>
                  <Icon name={plus ? (on ? 'minus' : 'plus') : 'expand'} size="md" color={theme.colors.textMuted} />
                </View>
              </Row>
            </Tap>
            {on ? (
              <Enter role="expand">
                <Txt muted style={{ paddingBottom: theme.ui.space.inset }}>{it.body}</Txt>
              </Enter>
            ) : null}
          </View>
        );
      })}
    </View>
  );
};

/** Empty state: what is missing, why, and the one next step. */
export const EmptyState = ({ icon, title, body, action, onAction }: { icon: IconSource; title: string; body?: string; action?: string; onAction?: () => void }) => {
  const theme = useTheme();
  const center = theme.genes['empty-state']?.align !== 'start';
  return (
    <View style={{ alignItems: center ? 'center' : 'flex-start', gap: theme.ui.space.stack, paddingVertical: theme.ui.space.section }}>
      <IconTile icon={icon} large tone="soft" />
      <Txt variant="title" style={{ textAlign: center ? 'center' : 'left' }}>{title}</Txt>
      {body ? <Txt muted style={{ textAlign: center ? 'center' : 'left' }}>{body}</Txt> : null}
      {action && onAction ? <Button label={action} kind="secondary" onPress={onAction} /> : null}
    </View>
  );
};

const Scrim = ({ onPress, children, align }: { onPress: () => void; children: ReactNode; align: 'flex-end' | 'center' }) => {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, justifyContent: align }}>
      <Pressable accessibilityLabel="Close" onPress={onPress} style={[StyleSheet.absoluteFill, { backgroundColor: theme.ui.overlay }]} />
      {children}
    </View>
  );
};

/** Bottom sheet: a grabber, or a title with a close button (rule dismissible-sheet). Tapping outside closes it. */
export const Sheet = ({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) => {
  const theme = useTheme();
  const handle = theme.genes.sheet?.handle !== 'none';
  const close = theme.genes.sheet?.header === 'title-close';
  return (
    <Modal visible={visible} transparent animationType={theme.motion === 'still' ? 'none' : 'slide'} onRequestClose={onClose}>
      <Scrim onPress={onClose} align="flex-end">
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: theme.colors.surface,
            borderTopLeftRadius: theme.system.radius.xl,
            borderTopRightRadius: theme.system.radius.xl,
            padding: theme.ui.space.gutter,
            paddingTop: handle ? theme.ui.space.inline : theme.ui.space.gutter,
            paddingBottom: theme.ui.space.section,
            gap: theme.ui.space.inset,
          }}
        >
          {handle ? <View style={{ alignSelf: 'center', width: theme.ui.sheetHandle.width, height: theme.ui.sheetHandle.height, borderRadius: theme.ui.sheetHandle.height / 2, backgroundColor: theme.colors.border }} /> : null}
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="title">{title}</Txt>
            {close ? <IconButton icon="close" label="Close" tone="filled" onPress={onClose} /> : null}
          </Row>
          {children}
        </View>
      </Scrim>
    </Modal>
  );
};

/**
 * Dialog: a decision that blocks the task. Cancel is always the quiet option;
 * a destructive confirm is labelled with the verb and drawn in the danger colour.
 * Actions sit inline or stacked (full width, confirm first).
 */
export const Dialog = ({
  visible,
  title,
  body,
  confirm,
  cancel = 'Cancel',
  destructive,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  body?: string;
  confirm: string;
  cancel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  const theme = useTheme();
  const stacked = theme.genes.dialog?.actions === 'stacked';
  const center = theme.genes.dialog?.align === 'center';
  return (
    <Modal visible={visible} transparent animationType={theme.motion === 'still' ? 'none' : 'fade'} onRequestClose={onCancel}>
      <Scrim onPress={onCancel} align="center">
        <View
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={{ marginHorizontal: theme.ui.space.section, padding: theme.ui.space.gutter, gap: theme.ui.space.stack, borderRadius: theme.system.radius.xl, backgroundColor: theme.colors.surface, ...theme.lift(3) }}
        >
          <Txt variant="title" style={{ textAlign: center ? 'center' : 'left' }}>{title}</Txt>
          {body ? <Txt muted style={{ textAlign: center ? 'center' : 'left' }}>{body}</Txt> : null}
          <View style={{ flexDirection: stacked ? 'column' : 'row', justifyContent: 'flex-end', gap: theme.ui.space.inline, marginTop: theme.ui.space.inline }}>
            {stacked ? <Button label={confirm} kind={destructive ? 'danger' : 'primary'} onPress={onConfirm} /> : null}
            <Button label={cancel} kind="ghost" onPress={onCancel} />
            {stacked ? null : <Button label={confirm} kind={destructive ? 'danger' : 'primary'} onPress={onConfirm} />}
          </View>
        </View>
      </Scrim>
    </Modal>
  );
};
