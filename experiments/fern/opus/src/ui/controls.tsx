import { useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  Switch,
  TextInput,
  View,
  type PressableStateCallbackType,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useVariant } from '../platform/variant';
import { colors, fonts, metrics, typeScale } from '../theme/theme';
import { Icon, type IconName } from './Icon';
import { T } from './T';

/** Hover and keyboard focus exist on the web (react-native-web adds them to the press state). */
export function interaction(state: PressableStateCallbackType) {
  const hovered = 'hovered' in state && state.hovered === true;
  const focused = 'focused' in state && state.focused === true;
  return { pressed: state.pressed, hovered, focused };
}

/** Like :focus-visible: the ring shows after keyboard use, not after a click or tap. */
let keyboardModality = false;
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) keyboardModality = true;
  }, true);
  document.addEventListener('pointerdown', () => {
    keyboardModality = false;
  }, true);
}

/** Visible focus ring for keyboard users on the web. */
export function focusRing(focused: boolean, radius?: number): ViewStyle | null {
  if (!focused || Platform.OS !== 'web' || !keyboardModality) return null;
  return { outlineColor: colors.focus, outlineWidth: 3, outlineStyle: 'solid', outlineOffset: 2, borderRadius: radius };
}

type ButtonKind = 'filled' | 'tonal' | 'outline' | 'text' | 'danger';

type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: ButtonKind;
  icon?: IconName;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  disabled?: boolean;
  /** Stretch to the container width. */
  block?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  kind = 'filled',
  icon,
  accessibilityLabel,
  accessibilityHint,
  disabled,
  block,
  style,
}: ButtonProps) {
  const variant = useVariant();
  const m = metrics[variant];

  const palette: Record<ButtonKind, { bg: string; fg: string; border?: string; hover: string }> = {
    filled: { bg: colors.brand, fg: colors.onBrand, hover: colors.onBrandContainer },
    tonal: { bg: variant === 'android' ? colors.brandContainer : colors.brandTint, fg: colors.onBrandContainer, hover: '#cfe6d8' },
    outline: { bg: 'transparent', fg: colors.brandText, border: colors.outlineStrong, hover: colors.brandTint },
    text: { bg: 'transparent', fg: colors.brandText, hover: colors.brandTint },
    danger: {
      bg: variant === 'ios' ? colors.dangerContainer : colors.danger,
      fg: variant === 'ios' ? colors.onDangerContainer : colors.onDanger,
      hover: '#b02a33',
    },
  };
  const p = palette[kind];

  // Visual heights follow each platform; the pressable area is never below the touch minimum.
  const visualHeight = variant === 'ios' ? (kind === 'text' ? 44 : 50) : variant === 'android' ? 40 : 44;
  const radius = variant === 'ios' ? 12 : variant === 'android' ? 20 : 10;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      android_ripple={kind === 'text' || kind === 'outline' ? { color: colors.brandTint } : { color: '#ffffff33' }}
      style={(state) => {
        const s = interaction(state);
        return [
          { minHeight: m.touch, justifyContent: 'center', alignSelf: block ? 'stretch' : 'flex-start' },
          focusRing(s.focused, radius),
          style,
        ];
      }}
    >
      {(state) => {
        const s = interaction(state);
        return (
          <View
            style={{
              height: visualHeight,
              borderRadius: radius,
              backgroundColor: disabled ? colors.surfaceSunken : s.hovered && variant === 'web' ? p.hover : p.bg,
              borderWidth: p.border ? 1 : 0,
              borderColor: p.border,
              paddingHorizontal: kind === 'text' ? (variant === 'ios' ? 4 : 12) : variant === 'android' ? 24 : 20,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              opacity: s.pressed && variant === 'ios' ? 0.6 : 1,
              transform: s.pressed && variant === 'web' ? [{ scale: 0.98 }] : undefined,
            }}
          >
            {icon && <Icon name={icon} size={variant === 'ios' ? 20 : 18} color={disabled ? colors.onSurfaceMuted : s.hovered && kind === 'filled' ? colors.white : p.fg} />}
            <T
              type="button"
              color={disabled ? colors.onSurfaceMuted : kind === 'filled' || (kind === 'danger' && variant !== 'ios') ? (s.hovered && variant === 'web' ? colors.white : p.fg) : p.fg}
              numberOfLines={1}
            >
              {label}
            </T>
          </View>
        );
      }}
    </Pressable>
  );
}

type IconButtonProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  /** Filled circle background (iOS-style accessory or Android tonal icon button). */
  tone?: 'plain' | 'tonal' | 'filled';
  size?: number;
  selected?: boolean;
};

export function IconButton({ icon, label, onPress, color, tone = 'plain', size, selected }: IconButtonProps) {
  const variant = useVariant();
  const touch = metrics[variant].touch;
  const visual = tone === 'plain' ? touch : variant === 'android' ? 40 : 36;
  const bg = tone === 'filled' ? colors.brand : tone === 'tonal' ? colors.brandTint : 'transparent';
  const fg = color ?? (tone === 'filled' ? colors.onBrand : variant === 'ios' ? colors.brandText : colors.onSurface);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      hitSlop={4}
      android_ripple={{ color: colors.brandTint, borderless: true, radius: 24 }}
      style={(state) => {
        const s = interaction(state);
        return [
          { width: touch, height: touch, alignItems: 'center', justifyContent: 'center', borderRadius: touch / 2 },
          s.hovered && tone === 'plain' && { backgroundColor: colors.surfaceSunken },
          focusRing(s.focused, touch / 2),
        ];
      }}
    >
      {(state) => (
        <View
          style={{
            width: visual,
            height: visual,
            borderRadius: visual / 2,
            backgroundColor: bg,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: state.pressed && variant === 'ios' ? 0.5 : 1,
          }}
        >
          <Icon name={icon} size={size ?? (variant === 'ios' ? 22 : 24)} color={fg} />
        </View>
      )}
    </Pressable>
  );
}

type ChipProps = { label: string; selected: boolean; onPress: () => void; count?: number; accessibilityLabel?: string };

/** Filter chip: capsule on iOS and web, Material filter chip on Android. */
export function Chip({ label, selected, onPress, count, accessibilityLabel }: ChipProps) {
  const variant = useVariant();
  const isAndroid = variant === 'android';
  const bg = selected ? (isAndroid ? colors.brandContainer : colors.brand) : isAndroid ? colors.surface : variant === 'ios' ? colors.surfaceSunken : colors.surface;
  const fg = selected ? (isAndroid ? colors.onBrandContainer : colors.onBrand) : colors.onSurface;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={variant === 'web' ? 'radio' : 'button'}
      accessibilityLabel={accessibilityLabel ?? (count === undefined ? label : `${label}, ${count} plants`)}
      accessibilityState={{ selected, checked: variant === 'web' ? selected : undefined }}
      style={(state) => [{ minHeight: metrics[variant].touch, justifyContent: 'center' }, focusRing(interaction(state).focused, 18)]}
    >
      {(state) => {
        const s = interaction(state);
        return (
          <View
            style={{
              height: isAndroid ? 32 : 34,
              borderRadius: isAndroid ? 8 : 17,
              paddingHorizontal: isAndroid ? (selected ? 8 : 16) : 14,
              paddingRight: isAndroid ? 16 : 14,
              backgroundColor: s.hovered && !selected ? colors.brandTint : bg,
              borderWidth: isAndroid ? (selected ? 0 : 1) : variant === 'web' ? 1 : 0,
              borderColor: variant === 'web' && selected ? colors.brand : colors.outlineStrong,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              opacity: s.pressed && variant === 'ios' ? 0.7 : 1,
            }}
          >
            {isAndroid && selected && <Icon name="check" size={18} color={fg} />}
            <T type={variant === 'ios' ? 'subhead' : 'label'} color={fg} style={variant === 'ios' ? { fontFamily: fonts.medium } : undefined}>
              {label}
              {count !== undefined && <T type={variant === 'ios' ? 'subhead' : 'label'} color={selected ? fg : colors.onSurfaceMuted}>{`  ${count}`}</T>}
            </T>
          </View>
        );
      }}
    </Pressable>
  );
}

type SegmentedProps<V extends string> = {
  options: { value: V; label: string; icon?: IconName }[];
  value: V;
  onChange: (value: V) => void;
  label: string;
};

/** iOS segmented control, Material segmented buttons, or a web radio group. */
export function Segmented<V extends string>({ options, value, onChange, label }: SegmentedProps<V>) {
  const variant = useVariant();
  if (variant === 'ios') {
    return (
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', backgroundColor: colors.surfaceSunken, borderRadius: 10, padding: 2 }}>
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(o.value)}
              accessibilityRole="radio"
              accessibilityLabel={o.label}
              accessibilityState={{ checked: selected, selected }}
              style={{
                flex: 1,
                minHeight: 40,
                borderRadius: 8,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: selected ? colors.surface : 'transparent',
                shadowColor: '#000',
                shadowOpacity: selected ? 0.12 : 0,
                shadowRadius: 4,
                shadowOffset: { width: 0, height: 2 },
                elevation: selected ? 1 : 0,
              }}
            >
              <T type="subhead" style={{ fontFamily: selected ? fonts.semibold : fonts.medium }}>
                {o.label}
              </T>
            </Pressable>
          );
        })}
      </View>
    );
  }
  const isAndroid = variant === 'android';
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row' }}>
      {options.map((o, i) => {
        const selected = o.value === value;
        const first = i === 0;
        const last = i === options.length - 1;
        const r = isAndroid ? 20 : 10;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ checked: selected, selected }}
            style={(state) => [{ flex: 1, minHeight: isAndroid ? 48 : 44, justifyContent: 'center' }, focusRing(interaction(state).focused, r)]}
          >
            {(state) => (
              <View
                style={{
                  height: isAndroid ? 40 : 44,
                  borderWidth: 1,
                  borderColor: isAndroid ? colors.outlineStrong : selected ? colors.brand : colors.outlineStrong,
                  marginLeft: first ? 0 : -1,
                  borderTopLeftRadius: first ? r : 0,
                  borderBottomLeftRadius: first ? r : 0,
                  borderTopRightRadius: last ? r : 0,
                  borderBottomRightRadius: last ? r : 0,
                  backgroundColor: selected ? (isAndroid ? colors.brandContainer : colors.brand) : interaction(state).hovered ? colors.brandTint : colors.surface,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  zIndex: selected ? 1 : 0,
                }}
              >
                {isAndroid && selected && <Icon name="check" size={18} color={colors.onBrandContainer} />}
                <T type="label" color={selected ? (isAndroid ? colors.onBrandContainer : colors.onBrand) : colors.onSurface}>
                  {o.label}
                </T>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

type StepperProps = { value: number; min: number; max: number; onChange: (v: number) => void; label: string; format: (v: number) => string };

/** − value + control. Each button is a full touch target and announces the result. */
export function Stepper({ value, min, max, onChange, label, format }: StepperProps) {
  const variant = useVariant();
  const isIOS = variant === 'ios';
  const btn = (dir: -1 | 1) => {
    const disabled = dir < 0 ? value <= min : value >= max;
    return (
      <Pressable
        onPress={() => onChange(Math.min(max, Math.max(min, value + dir)))}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${dir < 0 ? 'Decrease' : 'Increase'} ${label}`}
        accessibilityState={{ disabled }}
        style={(state) => {
          const s = interaction(state);
          return [
            {
              width: isIOS ? 47 : 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: isIOS ? 0 : 22,
              borderWidth: isIOS ? 0 : 1,
              borderColor: colors.outlineStrong,
              backgroundColor: s.hovered ? colors.brandTint : isIOS ? 'transparent' : colors.surface,
              opacity: disabled ? 0.35 : s.pressed ? 0.6 : 1,
            },
            focusRing(s.focused, 22),
          ];
        }}
      >
        <Icon name="plus" size={20} color={colors.onSurface} />
      </Pressable>
    );
  };
  // Decrease uses a minus glyph drawn as a plain bar.
  const minus = (
    <Pressable
      onPress={() => onChange(Math.max(min, value - 1))}
      disabled={value <= min}
      accessibilityRole="button"
      accessibilityLabel={`Decrease ${label}`}
      accessibilityState={{ disabled: value <= min }}
      style={(state) => {
        const s = interaction(state);
        return [
          {
            width: isIOS ? 47 : 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: isIOS ? 0 : 22,
            borderWidth: isIOS ? 0 : 1,
            borderColor: colors.outlineStrong,
            backgroundColor: s.hovered ? colors.brandTint : isIOS ? 'transparent' : colors.surface,
            opacity: value <= min ? 0.35 : s.pressed ? 0.6 : 1,
          },
          focusRing(s.focused, 22),
        ];
      }}
    >
      <View style={{ width: 14, height: 2, borderRadius: 1, backgroundColor: colors.onSurface }} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: isIOS ? 10 : 12 }}>
      <T type="body" accessibilityLiveRegion="polite" style={{ minWidth: 72, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
        {format(value)}
      </T>
      <View
        style={
          isIOS
            ? { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceSunken, borderRadius: 9, overflow: 'hidden' }
            : { flexDirection: 'row', gap: 8 }
        }
      >
        {minus}
        {isIOS && <View style={{ width: 1, height: 18, backgroundColor: colors.outline }} />}
        {btn(1)}
      </View>
    </View>
  );
}

type FieldProps = TextInputProps & { label: string; error?: string; suffix?: string; inline?: boolean };

/**
 * Text field. iOS: plain input inside a grouped row. Android: Material outlined field.
 * Web: label above a bordered input.
 */
export function TextField({ label, error, suffix, inline, style, ...rest }: FieldProps) {
  const variant = useVariant();
  const [focused, setFocused] = useState(false);
  const ts = typeScale[variant];
  if (variant === 'ios' || inline) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 8 }}>
        <TextInput
          {...rest}
          accessibilityLabel={label}
          placeholder={rest.placeholder ?? label}
          placeholderTextColor={colors.onSurfaceMuted}
          style={[ts.body, { flex: 1, color: colors.onSurface, paddingVertical: 11, minHeight: 44 }, Platform.OS === 'web' && { outlineColor: 'transparent' }, style]}
        />
        {suffix && <T muted>{suffix}</T>}
      </View>
    );
  }
  const isAndroid = variant === 'android';
  const borderColor = error ? colors.danger : focused ? colors.brand : colors.outlineStrong;
  return (
    <View style={{ gap: 6 }}>
      {!isAndroid && (
        <T type="label">
          {label}
        </T>
      )}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderWidth: focused ? 2 : 1,
          borderColor,
          borderRadius: isAndroid ? 4 : 10,
          paddingHorizontal: focused ? 15 : 16,
          minHeight: isAndroid ? 56 : 44,
          backgroundColor: colors.surface,
        }}
      >
        {isAndroid && (
          <View style={{ position: 'absolute', left: 12, top: -10, backgroundColor: colors.surface, paddingHorizontal: 4 }}>
            <T type="caption" color={error ? colors.danger : focused ? colors.brandText : colors.onSurfaceMuted}>
              {label}
            </T>
          </View>
        )}
        <TextInput
          {...rest}
          accessibilityLabel={label}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          placeholderTextColor={colors.onSurfaceMuted}
          style={[ts.body, { flex: 1, color: colors.onSurface, paddingVertical: 10 }, Platform.OS === 'web' && ({ outlineColor: 'transparent' }), style]}
        />
        {suffix && <T muted>{suffix}</T>}
      </View>
      {error && (
        <T type="footnote" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </T>
      )}
    </View>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const variant = useVariant();
  // Native switches keep their system size; in the browser, draw them at each platform's size.
  const size = variant === 'ios' ? { width: 51, height: 31 } : variant === 'android' ? { width: 52, height: 32 } : { width: 48, height: 28 };
  return (
    <Switch
      style={Platform.OS === 'web' ? size : undefined}
      value={value}
      onValueChange={onChange}
      accessibilityLabel={label}
      trackColor={{ true: colors.brand, false: colors.outlineStrong }}
      thumbColor={Platform.OS === 'android' ? (value ? colors.white : colors.surface) : undefined}
      // react-native-web colours the thumb separately.
      {...(Platform.OS === 'web' ? { activeThumbColor: colors.white } : {})}
    />
  );
}

export function Spacer({ h = 16 }: { h?: number }) {
  return <View style={{ height: h }} />;
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>{children}</View>;
}
