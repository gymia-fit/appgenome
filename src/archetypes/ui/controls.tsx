import { Enter, NATIVE_DRIVER, Selectable, useMotion, framesOf, framesStyle } from './motion';
import { memo, useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { Animated, Easing, KeyboardAvoidingView, PanResponder, Platform, ScrollView, StyleSheet, TextInput, View, type LayoutChangeEvent, type TextInputProps, type ViewStyle } from 'react-native';
import { useOptionalTheme, useTheme } from '../../runtime/theme';
import { contrastRatio } from '../../engine/color';
import { Icon, IconButton, IconTile, Swatch, type IconSource } from './kit';
import { Button, Divider, Row, Tap, Txt, useStackedFloat } from './primitives';
import { announce, useScreenReader } from '../../runtime/a11y';
import { useStrings } from '../../runtime/strings';
import { Overlay, SheetContext } from './overlay';
import { useMeasuredWidth } from './measure';
import { useDesignReport, useUsageReport } from '../../runtime/design-registry';
import { useRules } from '../../runtime/rules-context';
import { paramOf } from '../../rules/config';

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
  useUsageReport('switch', { label });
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
            backgroundColor: value ? theme.colors.brand : theme.colors.surfaceSunken,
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
              backgroundColor: material ? (value ? theme.colors.onBrand : theme.system.border.strong) : theme.ui.media.onMedia,
              alignItems: 'center',
              justifyContent: 'center',
              ...(material ? {} : theme.lift(1)),
            }}
          >
            {material ? <Icon name={value ? 'check' : 'close'} size="xs" color={value ? theme.colors.brandText : theme.colors.surface} /> : null}
          </Animated.View>
        </View>
      </Row>
    </Tap>
  );
};

/** Checkbox. `mark: check` fills the box and draws a check; `mark: fill` keeps the outline and fills an inner square. */
export const Checkbox = ({
  checked,
  onChange,
  label,
  labelHidden = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  /** The box alone (a task row's mark): the label is only read out, and the touch area is the box's. */
  labelHidden?: boolean;
}) => {
  useUsageReport('checkbox', { label });
  const theme = useTheme();
  const box = theme.ui.icon.md;
  const mark = theme.genes.checkbox?.mark ?? 'check';
  const solid = checked && mark === 'check';
  return (
    <Tap role="checkbox" checked={checked} label={label} onPress={() => onChange(!checked)} align={labelHidden ? 'center' : 'stretch'}>
      <Row gap="inline">
        <Selectable on={labelHidden && checked}>
        <View
          style={{
            width: box,
            height: box,
            borderRadius: theme.shape.checkbox,
            borderWidth: solid ? 0 : theme.ui.track.line,
            borderColor: checked ? theme.colors.brand : theme.system.border.strong,
            backgroundColor: solid ? theme.colors.brand : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {solid ? <Icon name="check" size="xs" color={theme.colors.onBrand} strokeWidth={theme.ui.track.thin / 2 + 1} /> : null}
          {checked && !solid ? (
            <View style={{ width: box / 2, height: box / 2, borderRadius: Math.max(0, theme.shape.checkbox - theme.ui.track.line), backgroundColor: theme.colors.brand }} />
          ) : null}
        </View>
        </Selectable>
        {labelHidden ? null : <Txt style={{ flex: 1 }}>{label}</Txt>}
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
                  borderColor: on ? theme.colors.brand : theme.system.border.strong,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {on && !ring ? <View style={{ width: box / 2, height: box / 2, borderRadius: box / 4, backgroundColor: theme.colors.brand }} /> : null}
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
 * Segmented control: 2–5 mutually exclusive options shown at once. Genes:
 * style (sliding = iOS raised thumb on a tinted track, outlined = M3 segmented
 * buttons, underline = text over an indicator, solid = an accent-filled
 * segment) and mark (a check or a dot before the selected label, or none).
 */
/** The width of an average character of a label, in ems (a short word in Inter or a system face). */
const LABEL_EM = 0.6;

export const Segmented = <T extends string>({ value, options, onChange, label }: { value: T; options: readonly { value: T; label: string; swatch?: string }[]; onChange: (v: T) => void; label: string }) => {
  const theme = useTheme();
  const style = theme.genes.segmented?.style ?? 'sliding';
  const mark = theme.genes.segmented?.mark ?? 'none';
  const outer = theme.shape.chip;
  const pad = style === 'sliding' || style === 'solid' ? theme.ui.space.hairline : 0;
  const tracked = style === 'sliding' || style === 'solid';
  // Fit before cutting: when the longest label, the check and the padding do not fit a
  // segment, the check goes first (the chosen segment is still filled), then the padding tightens.
  const [width, onLayout] = useMeasuredWidth();
  const segment = (width - 2 * pad) / Math.max(1, options.length);
  const labelW = Math.max(0, ...options.map((o) => o.label.length)) * (theme.type.headline.fontSize ?? 0) * LABEL_EM;
  const checkW = theme.ui.icon.sm + theme.ui.space.tight;
  const fits = (inset: number, extra: number) => width === 0 || labelW + extra + 2 * inset <= segment;
  const showCheck = mark === 'check' && fits(theme.ui.space.stack, checkW);
  const inset = fits(theme.ui.space.stack, showCheck ? checkW : 0) ? theme.ui.space.stack : theme.ui.space.tight;
  return (
    <View
      onLayout={onLayout}
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        borderRadius: outer,
        padding: pad,
        backgroundColor: tracked ? theme.colors.surfaceSunken : 'transparent',
        borderWidth: style === 'outlined' ? theme.ui.track.line / 2 : 0,
        borderColor: theme.system.border.strong,
        overflow: 'hidden',
      }}
    >
      {options.map((o, i) => {
        const on = o.value === value;
        const ink = !on ? theme.colors.onSurfaceMuted : style === 'solid' ? theme.colors.onBrand : style === 'sliding' ? theme.colors.onSurface : theme.colors.brandText;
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
                  paddingHorizontal: inset,
                  borderRadius: tracked ? Math.max(0, outer - pad) : 0,
                  backgroundColor: on ? (style === 'sliding' ? theme.colors.surface : style === 'solid' ? theme.colors.brand : style === 'outlined' ? theme.colors.brandContainer : 'transparent') : 'transparent',
                  borderLeftWidth: style === 'outlined' && i > 0 ? theme.ui.track.line / 2 : 0,
                  borderColor: theme.system.border.strong,
                  borderBottomWidth: style === 'underline' ? (on ? theme.ui.track.line : StyleSheet.hairlineWidth) : 0,
                  borderBottomColor: on ? theme.colors.brand : theme.colors.outline,
                  ...(on && style === 'sliding' ? theme.lift(1) : {}),
                }}
              >
                {on && showCheck ? <Icon name="check" size="sm" color={ink} /> : null}
                {mark === 'dot' ? <View style={{ width: theme.ui.track.thin, height: theme.ui.track.thin, borderRadius: theme.ui.track.thin / 2, backgroundColor: on ? theme.colors.brand : 'transparent' }} /> : null}
                {o.swatch ? <Swatch color={o.swatch} /> : null}
                <Txt variant="headline" numberOfLines={1} color={ink}>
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
  useUsageReport('slider', { label, min, max, step });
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
        <View pointerEvents="none" style={{ height: track, borderRadius: track / 2, backgroundColor: theme.colors.surfaceSunken, overflow: 'hidden' }}>
          <View style={{ width: `${Math.round(share * 100)}%`, height: '100%', backgroundColor: theme.colors.brand }} />
        </View>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: Math.max(0, share * width - thumbW / 2),
            width: thumbW,
            height: thumbH,
            borderRadius: thumbW / 2,
            backgroundColor: bar ? theme.colors.brand : theme.ui.media.onMedia,
            borderWidth: bar ? 0 : theme.ui.track.line,
            borderColor: theme.colors.brand,
            ...(bar ? {} : theme.lift(1)),
          }}
        />
      </View>
    </View>
  );
};

/* -------------------------------- Input -------------------------------- */

/** The TextInput props a TextField passes through as they are. */
export type TextFieldInputProps = Pick<
  TextInputProps,
  'autoFocus' | 'maxLength' | 'keyboardType' | 'returnKeyType' | 'onSubmitEditing' | 'autoCapitalize' | 'autoComplete' | 'secureTextEntry'
>;

/**
 * Text field with a visible label (never placeholder-only, NN/g), focus ring in
 * the accent, error text under the field (one line, or a list when there are
 * several). Styles: outlined, filled, underline; label above the field or
 * inside it. `ref` reaches the input itself (focus it when a sheet opens).
 */
export const TextField = ({
  ref,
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
  unit,
  ...input
}: {
  /** The underlying TextInput: `ref.current?.focus()`. */
  ref?: Ref<TextInput>;
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  /** One message, or several (drawn as a list). Empty means no error. */
  error?: string | readonly string[];
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Override the corner (the search field uses its own shape gene). */
  radius?: number;
  onSubmit?: () => void;
  /** Search only: the magnifier and placeholder say what it is; the label stays for screen readers. */
  labelHidden?: boolean;
  /** The value's unit ("kg", "min"): inside the box after the value, or after the box, as the brand's unit gene says. */
  unit?: string;
} & TextFieldInputProps) => {
  useUsageReport('text-field', { label, error: Array.isArray(error) ? error.join(' ') : ((error as string | undefined) ?? '') });
  const theme = useTheme();
  const [focus, setFocus] = useState(false);
  const errors = (typeof error === 'string' ? [error] : error ?? []).filter((e) => e.length > 0);
  const failed = errors.length > 0;
  const style = theme.genes['text-field']?.style ?? 'outlined';
  const inside = !labelHidden && theme.genes['text-field']?.label === 'inside';
  const r = radius ?? theme.shape.field;
  const line = failed ? theme.colors.danger : focus ? theme.colors.brand : theme.system.border.strong;
  const box: ViewStyle =
    style === 'outlined'
      ? { borderWidth: focus || failed ? theme.ui.track.line : theme.ui.track.line / 2, borderColor: line, borderRadius: r, backgroundColor: theme.colors.surface }
      : style === 'filled'
        ? { backgroundColor: theme.colors.surfaceSunken, borderTopLeftRadius: r, borderTopRightRadius: r, borderBottomWidth: focus || failed ? theme.ui.track.line : theme.ui.track.line / 2, borderBottomColor: line }
        : { borderBottomWidth: focus || failed ? theme.ui.track.line : theme.ui.track.line / 2, borderBottomColor: line };
  const unitOutside = unit !== undefined && theme.genes['text-field']?.unit === 'outside';
  const unitText = unit === undefined ? null : <Txt muted>{unit}</Txt>;
  const field = (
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
          {inside && (focus || value.length > 0) ? <Txt variant="micro" color={focus ? theme.colors.brandText : theme.colors.onSurfaceMuted}>{label}</Txt> : null}
          <TextInput
            {...input}
            ref={ref}
            value={value}
            onChangeText={onChangeText}
            placeholder={inside && !focus && value.length === 0 ? label : placeholder}
            placeholderTextColor={theme.colors.onSurfaceMuted}
            multiline={multiline}
            accessibilityLabel={unit === undefined ? label : `${label}, ${unit}`}
            accessibilityHint={failed ? errors.join(' ') : undefined}
            aria-invalid={failed || undefined}
            maxFontSizeMultiplier={theme.ui.textScale.body}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            onSubmitEditing={(e) => {
              input.onSubmitEditing?.(e);
              onSubmit?.();
            }}
            style={[theme.type.body, { flex: 1, color: theme.colors.onSurface, outlineStyle: 'none' } as object]}
          />
        </View>
        {unitOutside ? null : unitText}
        {trailing}
      </View>
  );
  return (
    <View style={{ gap: theme.ui.space.tight }}>
      {inside || labelHidden ? null : <Txt variant="label">{label}</Txt>}
      {unitOutside ? (
        <Row gap="inline">
          <View style={{ flex: 1 }}>{field}</View>
          {unitText}
        </Row>
      ) : (
        field
      )}
      {failed ? (
        <View accessibilityLiveRegion="polite" style={{ gap: theme.ui.space.hairline }}>
          {errors.length === 1 ? (
            <Txt variant="caption" color={theme.colors.danger}>{errors[0]}</Txt>
          ) : (
            errors.map((e, i) => (
              <Row key={`${i}:${e}`} gap="tight" style={{ alignItems: 'flex-start' }}>
                <Txt variant="caption" color={theme.colors.danger}>{'\u2022'}</Txt>
                <Txt variant="caption" color={theme.colors.danger} style={{ flex: 1 }}>{e}</Txt>
              </Row>
            ))
          )}
        </View>
      ) : null}
    </View>
  );
};

/** Search field: magnifier, query, and a clear control (an icon, or the word "Clear"). */
export const SearchField = ({ value, onChangeText, label }: { value: string; onChangeText: (v: string) => void; label: string }) => {
  const theme = useTheme();
  const strings = useStrings();
  const clear =
    value.length === 0 ? null : theme.genes.search?.clear === 'text' ? (
      <Tap label={strings.clearSearch} onPress={() => onChangeText('')}>
        <Txt variant="headline" color={theme.colors.brandText}>{strings.clear}</Txt>
      </Tap>
    ) : (
      <Tap label={strings.clearSearch} onPress={() => onChangeText('')}>
        <Icon name="close" size="sm" color={theme.colors.onSurfaceMuted} />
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
        leading={<Icon name="search" size="md" color={theme.colors.onSurfaceMuted} />}
        trailing={clear}
      />
    </View>
  );
};

/* ---------------------------- Communication ---------------------------- */

export type BadgeTone = 'accent' | 'neutral' | 'success' | 'warning' | 'danger';

/**
 * Badge: a count or a short status. Without content it is a dot. `fill: solid`
 * spends the accent budget. `success`, `warning` and `danger` take the theme's
 * status colours (delivered, nearly over, failed): solid when the gene is solid,
 * else the status container with its own text colour. Both pairs are generated
 * to read at 4.5:1 on every brand, so a status badge never fails contrast.
 */
export const Badge = memo(({ value: given, tone = 'accent' }: { value?: string | number; tone?: BadgeTone }) => {
  const theme = useTheme();
  // A count past the badge's max shows as "99+" (rule badge-count); text is reported when too long.
  const max = paramOf<number>(useRules(), 'badge-count', 'max');
  const value = typeof given === 'number' && given > max ? `${max}+` : given;
  useDesignReport('badge-count', { text: typeof given === 'string' ? given : '' });
  const solidGene = theme.genes.badge?.fill === 'solid';
  const solid = solidGene && tone === 'accent';
  const c = theme.colors;
  // Each status as [solid, text on solid, container, text on container]: pairs the engine guarantees.
  const pair = tone === 'success' ? [c.success, c.onSuccess, c.successContainer, c.onSuccessContainer] : tone === 'warning' ? [c.warning, c.onWarning, c.warningContainer, c.onWarningContainer] : tone === 'danger' ? [c.danger, c.onDanger, c.dangerContainer, c.onDangerContainer] : null;
  const status = pair ? pair[0] : null;
  const bg = pair ? (solidGene ? pair[0] : pair[2]) : tone === 'neutral' ? c.surfaceSunken : solid ? c.brand : c.brandContainer;
  const fg = pair ? (solidGene ? pair[1] : pair[3]) : tone === 'neutral' ? c.onSurface : solid ? c.onBrand : c.brandText;
  if (value === undefined) return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: theme.ui.track.thick, height: theme.ui.track.thick, borderRadius: theme.ui.track.thick / 2, backgroundColor: status ?? theme.colors.brand }} />;
  return (
    <View style={{ minWidth: theme.ui.icon.md, height: theme.ui.icon.md, paddingHorizontal: theme.ui.space.tight, borderRadius: theme.shape.badge, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Txt variant="micro" color={fg} style={{ fontVariant: ['tabular-nums'] }}>{value}</Txt>
    </View>
  );
});
Badge.displayName = 'Badge';

/** Avatar: a person's initials or a person icon on the brand tint, shaped by its gene (round by default, rule people-not-icons). */
export const Avatar = memo(({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) => {
  useUsageReport('avatar', { name });
  const theme = useTheme();
  const px = theme.ui.avatar[size];
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={name} style={{ width: px, height: px, borderRadius: theme.shape.avatar(px), backgroundColor: theme.colors.brandContainer, alignItems: 'center', justifyContent: 'center' }}>
      {theme.genes.avatar?.fallback === 'icon' ? (
        <Icon name="profile" size={size === 'lg' ? 'lg' : 'sm'} color={theme.colors.brandText} />
      ) : (
        <Txt
          variant={size === 'lg' ? 'title' : 'headline'}
          color={theme.colors.brandText}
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
export const Spinner = ({ label: given }: { /** Read out while it turns. Defaults to the library's "Loading". */ label?: string }) => {
  useUsageReport('spinner', { label: given ?? '' });
  const theme = useTheme();
  const strings = useStrings();
  const label = given ?? strings.loading;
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
              backgroundColor: theme.colors.brand,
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
        borderColor: theme.colors.surfaceSunken,
        borderTopColor: theme.colors.brand,
        transform: [{ rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
      }}
    />
  );
};

/**
 * In-page tabs. Genes: indicator (full underline, a short bar under the label,
 * a dot at its left, an accent, tinted or outlined pill, or on iOS a segmented
 * control), width (tabs fill the row or hug their labels) and track (a
 * hairline baseline, or none).
 */
export const Tabs = <T extends string>({ value, options, onChange, label }: { value: T; options: readonly { value: T; label: string; count?: number }[]; onChange: (v: T) => void; label: string }) => {
  useUsageReport('tabs', { labels: options.map((o) => o.label).join('\n') });
  const theme = useTheme();
  const g = theme.genes.tabs ?? {};
  const indicator = g.indicator ?? 'underline';
  // iOS switches views with a segmented control; a count rides in the segment's label.
  if (indicator === 'segment')
    return <Segmented value={value} label={label} onChange={onChange} options={options.map((o) => ({ value: o.value, label: o.count === undefined ? o.label : `${o.label} ${o.count}` }))} />;
  const fill = g.width !== 'hug';
  const pill = indicator === 'pill' || indicator === 'tonal' || indicator === 'outline';
  const line = theme.ui.track.line;
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={{ flexDirection: 'row', gap: pill ? theme.ui.space.tight : 0, borderBottomWidth: g.track === 'line' ? StyleSheet.hairlineWidth : 0, borderBottomColor: theme.colors.outline }}
    >
      {options.map((o) => {
        const on = o.value === value;
        const ink = on ? (indicator === 'pill' ? theme.colors.onBrand : theme.colors.brandText) : theme.colors.onSurfaceMuted;
        return (
          <Tap key={o.value} role="tab" selected={on} label={o.label} onPress={() => onChange(o.value)} style={fill ? { flex: 1 } : undefined}>
            <Selectable on={on} style={fill ? { flex: 1 } : undefined}>
              <View
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: theme.ui.space.hairline,
                  paddingHorizontal: theme.ui.space.stack,
                  paddingTop: theme.ui.space.inline,
                  paddingBottom: indicator === 'sub' ? theme.ui.space.inline - line - theme.ui.space.hairline : theme.ui.space.inline,
                  borderRadius: pill ? theme.shape.chip : 0,
                  backgroundColor: on ? (indicator === 'pill' ? theme.colors.brand : indicator === 'tonal' ? theme.colors.brandContainer : 'transparent') : 'transparent',
                  borderWidth: indicator === 'outline' ? line / 2 : 0,
                  borderColor: on ? theme.colors.brand : indicator === 'outline' ? theme.system.border.strong : 'transparent',
                  borderBottomWidth: indicator === 'underline' ? (on ? line : 0) : indicator === 'outline' ? line / 2 : 0,
                  borderBottomColor: on ? theme.colors.brand : indicator === 'outline' ? theme.system.border.strong : 'transparent',
                  alignSelf: fill ? 'stretch' : 'auto',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.tight }}>
                  {indicator === 'dot' ? <View style={{ width: theme.ui.track.thin, height: theme.ui.track.thin, borderRadius: theme.ui.track.thin / 2, backgroundColor: on ? theme.colors.brand : 'transparent' }} /> : null}
                  <Txt variant="headline" color={ink}>{o.label}</Txt>
                  {o.count !== undefined ? <Badge value={o.count} tone={on ? 'accent' : 'neutral'} /> : null}
                </View>
                {indicator === 'sub' ? <View style={{ width: theme.ui.icon.lg, height: line, borderRadius: line / 2, backgroundColor: on ? theme.colors.brand : 'transparent' }} /> : null}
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
  useUsageReport('banner', { action: action ?? '', hasAction: onAction ? 1 : 0 });
  const theme = useTheme();
  const style = theme.genes.banner?.style ?? 'tonal';
  const color = tone === 'success' ? theme.colors.success : tone === 'danger' ? theme.colors.danger : theme.colors.brandText;
  const frame: ViewStyle =
    style === 'tonal'
      ? { backgroundColor: theme.colors.brandContainer }
      : style === 'bar'
        ? { ...theme.surface(1), borderLeftWidth: theme.ui.track.thin, borderLeftColor: color }
        : { borderWidth: theme.ui.track.line / 2, borderColor: color };
  return (
    <View {...BANNER_DATA} accessibilityRole={tone === 'danger' ? 'alert' : undefined} style={[{ flexDirection: 'row', gap: theme.ui.space.stack, padding: theme.ui.space.inset, borderRadius: theme.shape.surface, alignItems: 'flex-start' }, frame]}>
      <Icon name={tone} size="md" color={color} />
      <View style={{ flex: 1, gap: theme.ui.space.tight }}>
        <Txt variant="headline">{title}</Txt>
        {body ? <Txt variant="caption">{body}</Txt> : null}
        {action && onAction ? (
          <Tap role="button" label={action} onPress={onAction} align="flex-start" style={{ alignSelf: 'flex-start' }}>
            <Txt variant="headline" color={theme.colors.brandText}>{action}</Txt>
          </Tap>
        ) : null}
      </View>
    </View>
  );
};


/** Marks a banner for the design check (rule stacked-banners); react-native-web writes it as data-ag-block. */
const BANNER_DATA = { dataSet: { agBlock: 'banner' } } as const;

/** What a message reports: plain news, something done, or something that went wrong. */
export type SnackbarTone = 'info' | 'success' | 'danger';
const STATUS_ICON = { info: 'info', success: 'success', danger: 'danger' } as const;

/**
 * Snackbar (toast): a brief message about an action just taken, with at most
 * one action (usually Undo). Leaves on its own. Its genes place it at the
 * bottom (M3), at the top (iOS-style banner) or in a bottom corner (desktop
 * toast), with or without a status glyph. A close button takes it away at
 * once; on iOS and Android it can also be swiped away (sideways, or back
 * towards its edge). Pinned, it keeps `offset` clear of
 * its edge (a bar or a fab). In Page's `snackbar` slot it takes its place in
 * the stack instead: above Page's footer, under its fab.
 */
export const Snackbar = ({
  message,
  action,
  onAction,
  onDismiss,
  offset = 0,
  tone = 'info',
}: {
  message: string | null;
  action?: string;
  onAction?: () => void;
  onDismiss: () => void;
  /** Extra room at its edge when pinned, e.g. the height of a bar it must not cover. Ignored in Page's slot. */
  offset?: number;
  /** What it reports; shown as a glyph when the brand's status gene asks for one. */
  tone?: SnackbarTone;
}) => {
  useUsageReport('snackbar', { message: message ?? '' });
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
  const genes = theme.genes.snackbar;
  const place = genes?.place ?? 'bottom';
  // Swipe to hide (touch platforms): sideways either way, or back towards the edge it came from.
  const touch = theme.platform === 'ios' || theme.platform === 'android';
  const drag = useRef(new Animated.ValueXY()).current;
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;
  const placeRef = useRef(place);
  placeRef.current = place;
  // Swipe to hide reads the platform's touch (engine/gesture.ts): slop, commit distance, flick speed, how it leaves.
  const gRef = useRef(theme.ui.gesture);
  gRef.current = theme.ui.gesture;
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > gRef.current.slop || Math.abs(g.dy) > gRef.current.slop,
      onPanResponderMove: (_, g) => {
        // Only towards its own edge vertically: a bottom message goes down, a top one up.
        const toEdge = placeRef.current === 'top' ? Math.min(0, g.dy) : Math.max(0, g.dy);
        drag.setValue({ x: Math.abs(g.dx) > Math.abs(g.dy) ? g.dx : 0, y: Math.abs(g.dy) >= Math.abs(g.dx) ? toEdge : 0 });
      },
      onPanResponderRelease: (_, g) => {
        const { commit, fling, leave } = gRef.current;
        const sideways = Math.abs(g.dx) > commit || Math.abs(g.vx) > fling;
        const down = placeRef.current === 'top' ? g.dy < -commit / 2 || g.vy < -fling : g.dy > commit / 2 || g.vy > fling;
        if (sideways || down) {
          const to = sideways ? { x: Math.sign(g.dx || g.vx) * leave.distance, y: 0 } : { x: 0, y: ((placeRef.current === 'top' ? -1 : 1) * leave.distance) / 2 };
          Animated.timing(drag, { toValue: to, duration: leave.duration, useNativeDriver: NATIVE_DRIVER }).start(() => {
            dismissRef.current();
            drag.setValue({ x: 0, y: 0 });
          });
        } else Animated.spring(drag, { toValue: { x: 0, y: 0 }, useNativeDriver: NATIVE_DRIVER }).start();
      },
      onPanResponderTerminate: () => Animated.spring(drag, { toValue: { x: 0, y: 0 }, useNativeDriver: NATIVE_DRIVER }).start(),
    }),
  ).current;
  const strings = useStrings();
  if (message === null && text === null) return null;
  const inverse = genes?.tone !== 'surface';
  const bg = inverse ? theme.colors.onSurface : theme.colors.surface;
  const fg = inverse ? theme.colors.bg : theme.colors.onSurface;
  const edge = theme.ui.space.gutter + offset;
  const pinned: ViewStyle =
    place === 'top'
      ? { position: 'absolute', left: theme.ui.space.gutter, right: theme.ui.space.gutter, top: edge, zIndex: theme.ui.z.overlay }
      : place === 'corner'
        ? { position: 'absolute', right: theme.ui.space.gutter, bottom: edge, width: '100%', maxWidth: theme.ui.layout.phone - 2 * theme.ui.space.gutter, zIndex: theme.ui.z.overlay }
        : { position: 'absolute', left: theme.ui.space.gutter, right: theme.ui.space.gutter, bottom: edge, zIndex: theme.ui.z.overlay };
  // A top message never rises from below (rule toast-enters-from-its-edge): it fades or scales in.
  const frames = framesOf(theme, 'overlay', theme.ui.space.section);
  const glyph = genes?.status !== 'none' ? STATUS_ICON[tone] : null;
  const glyphColor = tone === 'danger' ? theme.colors.danger : tone === 'success' ? theme.colors.success : fg;
  return (
    <Animated.View
      accessibilityLiveRegion={tone === 'danger' ? 'assertive' : 'polite'}
      pointerEvents={message === null ? 'none' : 'auto'}
      style={{
        ...(stacked ? null : pinned),
        ...framesStyle(shown, frames),
      }}
    >
      <Animated.View
        {...(touch ? swipe.panHandlers : null)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.stack, paddingLeft: theme.ui.space.inset, paddingRight: theme.ui.space.tight, transform: [{ translateX: drag.x }, { translateY: drag.y }], opacity: drag.x.interpolate({ inputRange: [-theme.ui.gesture.leave.distance, 0, theme.ui.gesture.leave.distance], outputRange: [0, 1, 0] }), minHeight: theme.ui.hit + theme.ui.space.inline, borderRadius: theme.shape.surface, backgroundColor: bg, ...theme.lift(3), borderWidth: inverse ? 0 : theme.system.border.width, borderColor: theme.colors.outline }}>
        {glyph ? <Icon name={glyph} size="md" color={glyphColor} /> : null}
        <Txt color={fg} style={{ flex: 1 }}>{text}</Txt>
        {action && onAction ? (
          theme.genes.snackbar?.action === 'button' ? (
            <Button label={action} kind="secondary" onPress={() => { onAction(); onDismiss(); }} />
          ) : (
            <Tap label={action} onPress={() => { onAction(); onDismiss(); }}>
              <Txt variant="headline" color={inverse ? theme.colors.brandContainer : theme.colors.brandText}>{action}</Txt>
            </Tap>
          )
        ) : null}
        {/* Close: in the message's own ink, so it reads on the inverse fill. */}
        <Tap label={strings.close} onPress={onDismiss}>
          <Icon name="close" size="sm" color={fg} />
        </Tap>
      </Animated.View>
    </Animated.View>
  );
};

type SnackMessage = { message: string; undo?: () => void; tone?: SnackbarTone };

/**
 * Snackbar state for a screen: show(message, undo?, tone?) and the props to
 * spread. A second message replaces the one showing, or waits its turn when the
 * brand's `many` gene queues them.
 */
export const useSnackbar = () => {
  // May sit above the provider (one snackbar for the whole app): without a theme, a new message replaces the last.
  const queue = useOptionalTheme()?.genes.snackbar?.many === 'queue';
  const [items, setItems] = useState<readonly SnackMessage[]>([]);
  const dismiss = useRef(() => setItems((all) => all.slice(1))).current;
  const strings = useStrings();
  const head = items[0];
  return {
    show: (message: string, undo?: () => void, tone?: SnackbarTone) => setItems((all) => (queue ? [...all, { message, undo, tone }] : [{ message, undo, tone }])),
    props: { message: head?.message ?? null, action: head?.undo ? strings.undo : undefined, onAction: head?.undo, onDismiss: dismiss, tone: head?.tone },
  };
};

/* ----------------------------- Containment ----------------------------- */

/**
 * Accordion: rows that expand in place. Chevron or plus/minus (rule
 * disclosure-vs-navigation keeps it apart from navigating rows); one open at a
 * time or many.
 */
export const Accordion = ({ items }: { items: readonly { title: string; body: string }[] }) => {
  useUsageReport('accordion', { count: items.length });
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
                  <Icon name={plus ? (on ? 'minus' : 'plus') : 'expand'} size="md" color={theme.colors.onSurfaceMuted} />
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
  useUsageReport('empty-state', { action: action ?? '', hasAction: onAction ? 1 : 0 });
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

/**
 * Bottom sheet: a grabber, or a title with a close button (rule dismissible-sheet).
 * Tapping outside closes it, and so does Escape on the web. Its content scrolls,
 * and it never grows past `ui.layout.sheet` of the frame's height. Inside the
 * provider's frame it stays in the app column; a Select inside lists its options
 * in place rather than opening a second sheet.
 */
export const Sheet = ({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) => {
  const theme = useTheme();
  const strings = useStrings();
  const handle = theme.genes.sheet?.handle !== 'none';
  const close = theme.genes.sheet?.header === 'title-close';
  return (
    <Overlay
      visible={visible}
      onClose={onClose}
      kind="sheet"
      label={title}
      style={{
        maxHeight: `${Math.round(theme.ui.layout.sheet * 100)}%`,
        backgroundColor: theme.colors.surface,
        borderTopLeftRadius: theme.system.radius.xl,
        borderTopRightRadius: theme.system.radius.xl,
        paddingTop: handle ? theme.ui.space.inline : theme.ui.space.gutter,
        gap: theme.ui.space.inset,
      }}
    >
      <View style={{ paddingHorizontal: theme.ui.space.gutter, gap: theme.ui.space.inset }}>
        {handle ? <View style={{ alignSelf: 'center', width: theme.ui.sheetHandle.width, height: theme.ui.sheetHandle.height, borderRadius: theme.ui.sheetHandle.height / 2, backgroundColor: theme.colors.outline }} /> : null}
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt variant="title">{title}</Txt>
          {close ? <IconButton icon="close" label={strings.close} tone="filled" onPress={onClose} /> : null}
        </Row>
      </View>
      {/* The keyboard pushes the content up on iOS; elsewhere the scroll view brings the focused field into view. */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flexShrink: 1 }}>
        <ScrollView
          style={{ flexGrow: 0, flexShrink: 1 }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: theme.ui.space.gutter, paddingBottom: theme.ui.space.section, gap: theme.ui.space.inset }}
        >
          <SheetContext.Provider value>{children}</SheetContext.Provider>
        </ScrollView>
      </KeyboardAvoidingView>
    </Overlay>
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
  cancel,
  destructive,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  body?: string;
  confirm: string;
  /** The quiet way out. Defaults to the library's "Cancel" (provider `strings`). */
  cancel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  useUsageReport('dialog', { title, confirm });
  const theme = useTheme();
  const strings = useStrings();
  const cancelLabel = cancel ?? strings.cancel;
  const stacked = theme.genes.dialog?.actions === 'stacked';
  const center = theme.genes.dialog?.align === 'center';
  return (
    <Overlay
      visible={visible}
      onClose={onCancel}
      kind="dialog"
      label={title}
      alert
      style={{ marginHorizontal: theme.ui.space.section, padding: theme.ui.space.gutter, gap: theme.ui.space.stack, borderRadius: theme.system.radius.xl, backgroundColor: theme.colors.surface, ...theme.lift(3) }}
    >
      <Txt variant="title" style={{ textAlign: center ? 'center' : 'left' }}>{title}</Txt>
      {body ? <Txt muted style={{ textAlign: center ? 'center' : 'left' }}>{body}</Txt> : null}
      <View style={{ flexDirection: stacked ? 'column' : 'row', justifyContent: 'flex-end', gap: theme.ui.space.inline, marginTop: theme.ui.space.inline }}>
        {stacked ? <Button label={confirm} kind={destructive ? 'danger' : 'primary'} onPress={onConfirm} /> : null}
        <Button label={cancelLabel} kind="ghost" onPress={onCancel} />
        {stacked ? null : <Button label={confirm} kind={destructive ? 'danger' : 'primary'} onPress={onConfirm} />}
      </View>
    </Overlay>
  );
};
