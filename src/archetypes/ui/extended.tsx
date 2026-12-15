import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useUsageReport } from '../../runtime/design-registry';
import { Animated, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTheme } from '../../runtime/theme';
import { haptic } from './blocks';
import { Avatar, Sheet } from './controls';
import { Icon, IconTile, Swatch, type IconSource } from './kit';
import { Enter, NATIVE_DRIVER, pressedStyle, Selectable, useTween } from './motion';
import { Button, Row, Tap, Txt } from './primitives';
import { announce } from '../../runtime/a11y';
import { useStrings } from '../../runtime/strings';
import { useInSheet } from './overlay';
import { useMeasuredWidth } from './measure';
import { usePressFeedback } from './press';

/**
 * Components found in two or more of the libraries we surveyed (shadcn/ui,
 * HeroUI, Mantine, gluestack, Tamagui, React Native Paper, React Native
 * Elements) that this kit lacked. Like the rest of the kit, each reads its
 * genes from the theme and every size from the tokens.
 */

/* ------------------------------- Actions ------------------------------- */

/**
 * Floating action button: the screen's one primary action, floating above the
 * content (M3 FAB, Paper FAB, gluestack Fab). `label: extended` shows the label
 * next to the icon; `icon` keeps it as the accessible name only. `place: inline`
 * (iOS, which has no floating buttons) sets it in the page as the main button,
 * icon and label, without the lift.
 */
export const Fab = ({ icon, label, onPress }: { icon: IconSource; label: string; onPress: () => void }) => {
  const theme = useTheme();
  const inline = theme.genes.fab?.place === 'inline';
  const extended = inline || theme.genes.fab?.label === 'extended';
  const feedback = usePressFeedback();
  return (
    <Pressable
      {...feedback.props}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        haptic(theme, 'select');
        onPress();
      }}
      style={({ pressed }) => ({
        ...feedback.style,
        minWidth: inline ? theme.ui.hit : theme.ui.fab,
        height: inline ? theme.system.size.button : theme.ui.fab,
        paddingHorizontal: extended ? theme.ui.space.inset : 0,
        borderRadius: inline ? theme.shape.button : theme.shape.fab,
        backgroundColor: theme.colors.brand,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'flex-start',
        gap: theme.ui.space.inline,
        ...(inline ? null : theme.lift('glow')),
        ...(pressed ? pressedStyle(theme) : null),
      })}
    >
      <Icon name={icon} size="md" color={theme.colors.onBrand} />
      {extended ? <Txt variant="headline" color={theme.colors.onBrand}>{label}</Txt> : null}
    </Pressable>
  );
};

/** Inline text link. `underline: always` marks it at rest; `pressed` only while pressed (colour carries it at rest). */
export const Link = ({ children, onPress }: { children: string; onPress: () => void }) => {
  const theme = useTheme();
  const always = theme.genes.link?.underline !== 'pressed';
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={{ minHeight: theme.ui.hit, minWidth: theme.ui.hit, justifyContent: 'center', alignSelf: 'flex-start' }}>
      {({ pressed }) => (
        <Txt color={theme.colors.brandText} style={{ textDecorationLine: always || pressed ? 'underline' : 'none', opacity: pressed ? theme.ui.pressedOpacity : 1 }}>
          {children}
        </Txt>
      )}
    </Pressable>
  );
};

/* -------------------------------- Inputs ------------------------------- */

/**
 * Rating: 1 to `max` stars or hearts, fractions included (4.6 fills the fifth
 * glyph to 60%). Read-only without `onChange`. "On" glyphs are filled with the
 * accent; empty glyphs are outlined, or filled in a muted tone (`empty: muted`).
 * Screen readers get one adjustable control.
 */
export const Rating = ({ value, max = 5, onChange, label }: { value: number; max?: number; onChange?: (v: number) => void; label: string }) => {
  const theme = useTheme();
  const glyph = theme.genes.rating?.glyph === 'heart' ? 'heart' : 'star';
  const muted = theme.genes.rating?.empty === 'muted';
  const set = (v: number) => onChange?.(Math.max(1, Math.min(max, v)));
  const px = theme.ui.icon.md;
  const on = theme.colors.brand;
  const empty = muted ? <Icon name={glyph} px={px} color={theme.colors.surfaceSunken} fill={theme.colors.surfaceSunken} /> : <Icon name={glyph} px={px} color={theme.system.border.strong} />;
  const full = <Icon name={glyph} px={px} color={on} fill={on} />;
  return (
    <View
      accessible
      // Read-only ratings are an image with a value; only an editable one is adjustable.
      accessibilityRole={onChange ? 'adjustable' : 'image'}
      accessibilityLabel={onChange ? label : `${label}: ${value} of ${max}`}
      aria-valuemin={onChange ? 0 : undefined}
      aria-valuemax={onChange ? max : undefined}
      aria-valuenow={onChange ? value : undefined}
      aria-valuetext={onChange ? `${value} of ${max}` : undefined}
      accessibilityActions={onChange ? [{ name: 'increment' }, { name: 'decrement' }] : undefined}
      onAccessibilityAction={onChange ? (e) => set(value + (e.nativeEvent.actionName === 'increment' ? 1 : -1)) : undefined}
      style={{ flexDirection: 'row' }}
    >
      {Array.from({ length: max }, (_, i) => {
        // How much of this glyph is on: 0, 1, or a fraction drawn as a filled glyph clipped over the empty one.
        const share = Math.max(0, Math.min(1, value - i));
        const mark =
          share >= 1 ? (
            full
          ) : share <= 0 ? (
            empty
          ) : (
            <View style={{ width: px, height: px }}>
              {empty}
              <View style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: `${share * 100}%`, overflow: 'hidden' }}>{full}</View>
            </View>
          );
        return onChange ? (
          <Tap key={i} label={`${i + 1}`} onPress={() => set(i + 1)}>
            <Selectable on={share > 0}>{mark}</Selectable>
          </Tap>
        ) : (
          <View key={i} style={{ paddingHorizontal: theme.ui.space.hairline }}>{mark}</View>
        );
      })}
    </View>
  );
};

/**
 * Number stepper: a count changed one step at a time (reps, weight, guests).
 * `layout: inline` groups minus, value and plus in one track; `split` puts the
 * value between two separate buttons. Buttons are tonal or outlined.
 */
export const NumberStepper = ({
  value,
  onChange,
  label,
  labelHidden = false,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  unit,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
  /** The row it sits in already says what it counts (a bag line): the label is only read out. */
  labelHidden?: boolean;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}) => {
  useUsageReport('number-stepper', { label, hasMax: max < Number.MAX_SAFE_INTEGER ? 1 : 0 });
  const theme = useTheme();
  const inline = theme.genes['number-stepper']?.layout !== 'split';
  const outline = theme.genes['number-stepper']?.buttons === 'outline';
  const set = (v: number) => {
    const next = Math.max(min, Math.min(max, v));
    if (next !== value) haptic(theme, 'select');
    onChange(next);
  };
  const strings = useStrings();
  const size = theme.system.size.button;
  const btn = (icon: 'minus' | 'plus', delta: number, disabled: boolean) => (
    <Tap label={icon === 'minus' ? strings.decrease(label) : strings.increase(label)} disabled={disabled} onPress={() => set(value + delta)}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: inline ? Math.max(0, theme.shape.button - theme.ui.space.hairline) : theme.shape.button,
          backgroundColor: outline ? 'transparent' : theme.colors.brandContainer,
          borderWidth: outline ? theme.ui.track.line / 2 : 0,
          borderColor: theme.system.border.strong,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? theme.system.state.disabledContent : 1,
        }}
      >
        <Icon name={icon} size="sm" color={outline ? theme.colors.onSurface : theme.colors.brandText} />
      </View>
    </Tap>
  );
  return (
    <View style={{ gap: theme.ui.space.tight }}>
      {labelHidden ? null : <Txt variant="label">{label}</Txt>}
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={unit ? `${value} ${unit}` : `${value}`}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === 'increment' ? step : -step))}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          gap: theme.ui.space.inline,
          padding: inline ? theme.ui.space.hairline : 0,
          borderRadius: theme.shape.button,
          backgroundColor: inline ? theme.colors.surfaceSunken : 'transparent',
        }}
      >
        {btn('minus', -step, value <= min)}
        <View style={{ minWidth: theme.ui.column.narrow, alignItems: 'center' }}>
          <Txt variant="title" style={{ fontVariant: ['tabular-nums'] }}>{value}</Txt>
          {unit ? <Txt variant="micro" muted>{unit}</Txt> : null}
        </View>
        {btn('plus', step, value >= max)}
      </View>
    </View>
  );
};

/**
 * One-time code input: `length` cells filled from one hidden field, so paste
 * and SMS autofill work. Cells are boxes or underlines; `group: split` adds a
 * gap in the middle (123 456), easier to read back.
 */
export const OtpInput = ({ value, onChange, label, length = 6, error }: { value: string; onChange: (v: string) => void; label: string; length?: number; error?: string }) => {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const input = useRef<TextInput>(null);
  const underline = theme.genes['otp-input']?.cell === 'underline';
  const split = theme.genes['otp-input']?.group === 'split' && length % 2 === 0;
  const cell = theme.system.size.input;
  return (
    <View style={{ gap: theme.ui.space.tight }}>
      <Txt variant="label">{label}</Txt>
      <Pressable accessible={false} importantForAccessibility="no" onPress={() => input.current?.focus()} style={{ flexDirection: 'row', gap: theme.ui.space.inline, alignSelf: 'flex-start' }}>
        {Array.from({ length }, (_, i) => {
          const active = focused && (i === value.length || (i === length - 1 && value.length === length));
          const color = error ? theme.colors.danger : active ? theme.colors.brand : theme.system.border.strong;
          return (
            <View key={i} style={{ flexDirection: 'row', gap: theme.ui.space.inline }}>
              {split && i === length / 2 ? <View style={{ width: theme.ui.space.inline }} /> : null}
              <View
                style={{
                  width: cell,
                  height: cell,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: underline ? 0 : theme.shape.field,
                  borderWidth: underline ? 0 : active ? theme.ui.track.line : theme.ui.track.line / 2,
                  borderBottomWidth: active ? theme.ui.track.line : theme.ui.track.line / 2,
                  borderColor: color,
                  backgroundColor: underline ? 'transparent' : theme.colors.surface,
                }}
              >
                <Txt variant="title" style={{ fontVariant: ['tabular-nums'] }}>{value[i] ?? ''}</Txt>
              </View>
            </View>
          );
        })}
        <TextInput
          ref={input}
          value={value}
          onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, length))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          maxLength={length}
          // The one thing a screen reader focuses: the label, what is typed, and any error.
          accessibilityLabel={label}
          aria-valuetext={value.split('').join(' ')}
          accessibilityHint={error}
          caretHidden
          style={[StyleSheet.absoluteFill, { opacity: 0, color: 'transparent' }]}
        />
      </Pressable>
      {error ? (
        <View accessibilityLiveRegion="polite">
          <Txt variant="caption" color={theme.colors.danger}>{error}</Txt>
        </View>
      ) : null}
    </View>
  );
};

/** The option list a Select opens: rows in a sheet with a check or a radio on the chosen one. */
const OptionRows = <T extends string>({ value, options, onPick, label }: { value: T | null; options: readonly { value: T; label: string; swatch?: string }[]; onPick: (v: T) => void; label: string }) => {
  const theme = useTheme();
  const radio = theme.genes.select?.mark === 'radio';
  const box = theme.ui.icon.md;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <Tap key={o.value} role="radio" checked={on} label={o.label} onPress={() => onPick(o.value)} align="stretch">
            <Row
              style={{
                minHeight: theme.system.size.row,
                borderBottomWidth: i === options.length - 1 ? 0 : StyleSheet.hairlineWidth,
                borderColor: theme.colors.outline,
              }}
            >
              {o.swatch ? <Swatch color={o.swatch} /> : null}
              <Txt style={{ flex: 1 }} color={on ? theme.colors.brandText : undefined}>{o.label}</Txt>
              {radio ? (
                <View style={{ width: box, height: box, borderRadius: box / 2, borderWidth: theme.ui.track.line, borderColor: on ? theme.colors.brand : theme.system.border.strong, alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <View style={{ width: box / 2, height: box / 2, borderRadius: box / 2, backgroundColor: theme.colors.brand }} /> : null}
                </View>
              ) : on ? (
                <Icon name="check" size="sm" color={theme.colors.brandText} />
              ) : null}
            </Row>
          </Tap>
        );
      })}
    </View>
  );
};

/**
 * Select: pick one of several options. On a phone the list opens in a bottom
 * sheet (gluestack Actionsheet, HeroUI Native Select). Already inside a sheet,
 * it never stacks a second one: the options open in place under the trigger.
 * The trigger looks like a text field, or a compact chip for filters (`trigger: chip`).
 */
export const Select = <T extends string>({
  value,
  options,
  onChange,
  label,
  placeholder: given,
}: {
  value: T | null;
  options: readonly { value: T; label: string; swatch?: string }[];
  onChange: (v: T) => void;
  label: string;
  /** Shown before anything is chosen. Defaults to the library's "Choose". */
  placeholder?: string;
}) => {
  const theme = useTheme();
  const strings = useStrings();
  const placeholder = given ?? strings.choose;
  const inSheet = useInSheet();
  const [open, setOpen] = useState(false);
  const chip = theme.genes.select?.trigger === 'chip';
  const chosen = options.find((o) => o.value === value);
  const current = chosen?.label;
  const swatch = chosen?.swatch ? <Swatch color={chosen.swatch} /> : null;
  const trigger = chip ? (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: theme.ui.space.tight,
        minHeight: theme.system.size.chip,
        paddingHorizontal: theme.ui.space.stack,
        borderRadius: theme.shape.chip,
        backgroundColor: current ? theme.colors.brandContainer : theme.colors.surfaceSunken,
      }}
    >
      {swatch}
      <Txt variant="headline" color={current ? theme.colors.brandText : theme.colors.onSurface}>{current ?? label}</Txt>
      <Icon name="expand" size="sm" color={current ? theme.colors.brandText : theme.colors.onSurfaceMuted} />
    </View>
  ) : (
    <View style={{ gap: theme.ui.space.tight }}>
      <Txt variant="label">{label}</Txt>
      <Row
        style={{
          minHeight: theme.system.size.input,
          paddingHorizontal: theme.ui.space.stack,
          borderRadius: theme.shape.field,
          borderWidth: theme.ui.track.line / 2,
          borderColor: theme.system.border.strong,
          backgroundColor: theme.colors.surface,
        }}
      >
        {swatch}
        <Txt style={{ flex: 1 }} muted={!current} numberOfLines={1}>{current ?? placeholder}</Txt>
        <Icon name="expand" size="sm" color={theme.colors.onSurfaceMuted} />
      </Row>
    </View>
  );
  return (
    <>
      <Tap label={`${label}: ${current ?? placeholder}`} expanded={open} onPress={() => setOpen((o) => (inSheet ? !o : true))} align={chip ? 'flex-start' : 'stretch'}>
        {trigger}
      </Tap>
      {inSheet ? (
        open ? (
          <Enter role="expand">
            <OptionRows
              label={label}
              value={value}
              options={options}
              onPick={(v) => {
                onChange(v);
                setOpen(false);
              }}
            />
          </Enter>
        ) : null
      ) : (
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        <OptionRows
          label={label}
          value={value}
          options={options}
          onPick={(v) => {
            onChange(v);
            setOpen(false);
          }}
        />
      </Sheet>
      )}
    </>
  );
};

/**
 * Chip group: several filters on at once (HeroUI TagGroup, Mantine Chip.Group).
 * Wraps onto lines or scrolls sideways; a selected chip fills with the tint,
 * or keeps its look and gains a check.
 */
export const ChipGroup = <T extends string>({
  value,
  options,
  onChange,
  label,
  single = false,
  labelHidden = false,
}: {
  value: readonly T[];
  options: readonly { value: T; label: string; swatch?: string }[];
  onChange: (v: T[]) => void;
  label: string;
  /** One choice only: the chips read as radio buttons and a tap replaces the choice. */
  single?: boolean;
  /** The chips say it all (a single toggle chip): the label is only read out. */
  labelHidden?: boolean;
}) => {
  const theme = useTheme();
  const scroll = theme.genes['chip-group']?.layout === 'scroll';
  const check = theme.genes['chip-group']?.selected === 'check';
  const outline = theme.genes.chip?.fill === 'outline';
  const chips = options.map((o) => {
    const on = value.includes(o.value);
    return (
      <Tap key={o.value} role={single ? 'radio' : 'checkbox'} checked={on} label={o.label} onPress={() => onChange(single ? [o.value] : on ? value.filter((v) => v !== o.value) : [...value, o.value])}>
        <Selectable on={on}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.ui.space.tight,
              minHeight: theme.system.size.chip,
              paddingHorizontal: theme.ui.space.stack,
              borderRadius: theme.shape.chip,
              // A chosen chip is a selection: the accent container, so a second brand colour shows here.
              backgroundColor: on ? theme.colors.accentContainer : outline ? 'transparent' : theme.colors.surfaceSunken,
              borderWidth: outline || (on && check) ? theme.ui.track.line / 2 : 0,
              borderColor: on ? theme.colors.brand : theme.system.border.strong,
            }}
          >
            {on && check ? <Icon name="check" size="xs" color={theme.colors.onAccentContainer} /> : null}
            {o.swatch ? <Swatch color={o.swatch} /> : null}
            <Txt variant="headline" color={on ? theme.colors.onAccentContainer : theme.colors.onSurface}>{o.label}</Txt>
          </View>
        </Selectable>
      </Tap>
    );
  });
  return (
    // The visible label is read before the chips; a label on a plain View is ignored on iOS.
    <View style={{ gap: theme.ui.space.tight }} accessibilityLabel={labelHidden ? label : undefined}>
      {labelHidden ? null : <Txt variant="label">{label}</Txt>}
      {scroll ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: theme.ui.space.inline }}>
          {chips}
        </ScrollView>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: theme.ui.space.inline }}>{chips}</View>
      )}
    </View>
  );
};

/* ------------------------------- Display ------------------------------- */

/**
 * Avatar group: who is in (a class, a squad). Avatars overlap with a ring in
 * the surface colour, or sit apart; past `max`, a count tile or nothing.
 */
export const AvatarGroup = ({ names, max = 4, size = 'sm' }: { names: readonly string[]; max?: number; size?: 'sm' | 'md' | 'lg' }) => {
  useUsageReport('avatar-group', { shown: Math.min(names.length, max) });
  const theme = useTheme();
  const stack = theme.genes['avatar-group']?.overlap !== 'spaced';
  const count = theme.genes['avatar-group']?.overflow !== 'none';
  const px = theme.ui.avatar[size];
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  const ring = stack ? theme.ui.track.line : 0;
  // Stacked avatars overlap by at most a quarter of their size: the initials (half the width, centred) never touch.
  const shift = stack ? -Math.min(theme.ui.space.stack, Math.floor(px / 4)) : theme.ui.space.tight;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${names.length} people: ${names.join(', ')}`} style={{ flexDirection: 'row', alignItems: 'center' }}>
      {shown.map((n, i) => (
        <View key={`${n}-${i}`} style={{ marginLeft: i === 0 ? 0 : shift, borderRadius: theme.shape.avatar(px + 2 * ring), borderWidth: ring, borderColor: theme.colors.surface }}>
          <Avatar name={n} size={size} />
        </View>
      ))}
      {rest > 0 && count ? (
        <View
          style={{
            marginLeft: shift,
            width: px + 2 * ring,
            height: px + 2 * ring,
            borderRadius: theme.shape.avatar(px + 2 * ring),
            borderWidth: ring,
            borderColor: theme.colors.surface,
            backgroundColor: theme.colors.surfaceSunken,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Txt variant="micro">+{rest}</Txt>
        </View>
      ) : null}
    </View>
  );
};

/**
 * Number ticker: a number that changes in front of the user (a new total, a
 * streak). `change: count` rolls through the values with the fill motion;
 * `fade` cross-fades to the new value. Still brands just show it.
 */
export const NumberTicker = ({ value, format = (v) => String(Math.round(v)), variant = 'number' }: { value: number; format?: (v: number) => string; variant?: 'number' | 'title' | 'display' }) => {
  const theme = useTheme();
  const fade = theme.genes['number-ticker']?.change === 'fade';
  const tween = useTween(value, 'fill');
  const [shown, setShown] = useState(value);
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (fade) return undefined;
    // Re-render only when the visible text changes, not on every animation frame.
    let last: string | null = null;
    const id = tween.addListener(({ value: v }) => {
      const next = format(v);
      if (next !== last) {
        last = next;
        setShown(v);
      }
    });
    return () => tween.removeListener(id);
    // format is usually an inline arrow; the value it formats is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tween, fade]);
  const d = theme.ui.motion.roles.fade.duration;
  useEffect(() => {
    if (!fade) return;
    if (d === 0) {
      setShown(value);
      return;
    }
    Animated.timing(opacity, { toValue: 0, duration: d / 2, useNativeDriver: NATIVE_DRIVER }).start(() => {
      setShown(value);
      Animated.timing(opacity, { toValue: 1, duration: d / 2, useNativeDriver: NATIVE_DRIVER }).start();
    });
  }, [value, fade, d, opacity]);
  return (
    <Animated.View accessible accessibilityLabel={format(value)} accessibilityLiveRegion="polite" style={{ opacity }}>
      <Txt variant={variant} style={{ fontVariant: ['tabular-nums'] }}>{format(shown)}</Txt>
    </Animated.View>
  );
};

/** Number formatters cost real time on Hermes: one per locale and currency, shared. */
const formatters = new Map<string, Intl.NumberFormat>();
const moneyFormat = (locale: string | undefined, currency: string, whole: boolean): Intl.NumberFormat => {
  const key = `${locale ?? ''}|${currency}|${whole}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, { style: 'currency', currency, ...(whole ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {}) });
    formatters.set(key, f);
  }
  return f;
};

/** A price as text, the way Price draws it: whole amounts without ".00" unless `exact`. */
export const formatPrice = (amount: number, { currency = 'USD', locale, exact = false }: { currency?: string; locale?: string; exact?: boolean } = {}): string =>
  moneyFormat(locale, currency, !exact && Number.isInteger(amount)).format(amount);

/**
 * A price, formatted for the locale and currency (Intl). On a deal (`compareAt`
 * above `amount`) the current price takes the accent and the old one follows,
 * struck through and muted; `saving` adds "Save 20%". Screen readers hear
 * "$40, was $50". Figures are tabular so prices line up in lists.
 */
export const Price = ({
  amount,
  compareAt,
  currency = 'USD',
  locale,
  saving = false,
  size = 'md',
  exact = false,
}: {
  amount: number;
  /** The old price. Shown only when it is higher than `amount`. */
  compareAt?: number;
  /** ISO 4217 code. */
  currency?: string;
  /** BCP 47 tag. Defaults to the device's. */
  locale?: string;
  /** Show the saving as a percentage after the old price. */
  saving?: boolean;
  /** `lg` for a product page's main price. */
  size?: 'md' | 'lg';
  /** Always show cents (totals), instead of dropping ".00" from whole amounts. */
  exact?: boolean;
}) => {
  const theme = useTheme();
  const strings = useStrings();
  const deal = compareAt !== undefined && compareAt > amount;
  // The brand's locale unless the caller names one.
  const writtenIn = locale ?? theme.locale;
  const now = formatPrice(amount, { currency, locale: writtenIn, exact });
  const was = deal ? formatPrice(compareAt, { currency, locale: writtenIn, exact }) : null;
  const off = deal ? Math.round((1 - amount / compareAt) * 100) : 0;
  return (
    <View
      accessible
      accessibilityLabel={was ? strings.was(now, was) : now}
      style={{ flexDirection: 'row', alignItems: 'baseline', gap: theme.ui.space.inline, flexWrap: 'wrap' }}
    >
      <Txt variant={size === 'lg' ? 'title' : 'headline'} color={deal ? theme.colors.brandText : theme.colors.onSurface} style={{ fontVariant: ['tabular-nums'] }}>
        {now}
      </Txt>
      {was ? (
        <Txt variant="caption" style={{ textDecorationLine: 'line-through', fontVariant: ['tabular-nums'] }}>
          {was}
        </Txt>
      ) : null}
      {was && saving && off > 0 ? (
        <Txt variant="caption" color={theme.colors.brandText} style={{ fontWeight: theme.ui.weight.strong }}>
          {strings.save(off)}
        </Txt>
      ) : null}
    </View>
  );
};

/* ------------------------------ Organisms ------------------------------ */

const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Calendar: a month to pick a day from (shadcn Calendar, gluestack Calendar).
 * Weeks start on Monday; today is in the accent; the chosen day is filled or
 * ringed; `marks` put a dot under days that have something on.
 */
export const Calendar = ({ value, onChange, marks = [], month: start }: { value: string | null; onChange: (iso: string) => void; marks?: readonly string[]; month?: string }) => {
  const theme = useTheme();
  const ring = theme.genes.calendar?.selected === 'ring';
  const short = theme.genes.calendar?.weekdays === 'short';
  const [month, setMonth] = useState(() => {
    const d = start ? new Date(start) : value ? new Date(value) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const strings = useStrings();
  const [width, onLayout] = useMeasuredWidth();
  const cols = 7;
  // The days keep the touch size first and give up the space between them: the gap shrinks
  // (down to none) before a day gets smaller than a finger. hitSlop does not reach the web.
  const roomy = Math.floor((width - theme.ui.calendar.gap * (cols - 1)) / cols);
  const gap = roomy >= theme.ui.hit ? theme.ui.calendar.gap : Math.max(0, Math.floor((width - theme.ui.hit * cols) / (cols - 1)));
  const cell = width > 0 ? Math.floor((width - gap * (cols - 1)) / cols) : 0;
  const lead = (month.getDay() + cols - 1) % cols;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const today = isoDay(new Date());
  // Date formatting is slow on Hermes: format once per month, not per cell per render.
  const lang = theme.locale;
  const names = useMemo(() => Array.from({ length: cols }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(lang, { weekday: short ? 'short' : 'narrow' })), [short, lang]);
  const title = useMemo(() => month.toLocaleDateString(lang, { month: 'long', year: 'numeric' }), [month, lang]);
  const dayLabels = useMemo(
    () => Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1).toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' })),
    [month, days, lang],
  );
  const shift = (n: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + n, 1);
    setMonth(next);
    announce(next.toLocaleDateString(lang, { month: 'long', year: 'numeric' }));
  };
  // Small phones make cells narrower than a finger: the touch area still reaches the minimum.
  const slop = Math.max(0, Math.ceil((theme.ui.hit - cell) / 2));
  const cells = [...Array.from({ length: lead }, () => null), ...Array.from({ length: days }, (_, i) => i + 1)];
  return (
    <View style={{ gap: theme.ui.space.inline }} onLayout={onLayout}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Tap label={strings.previousMonth} onPress={() => shift(-1)}>
          <Icon name="back" size="md" color={theme.colors.onSurface} />
        </Tap>
        <Txt variant="headline" numberOfLines={1} style={{ flex: 1, textAlign: 'center' }}>{title}</Txt>
        <Tap label={strings.nextMonth} onPress={() => shift(1)}>
          <Icon name="next" size="md" color={theme.colors.onSurface} />
        </Tap>
      </Row>
      {cell > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
          {names.map((n, i) => (
            <View key={`h${i}`} style={{ width: cell, alignItems: 'center' }}>
              <Txt variant="micro" muted>{n}</Txt>
            </View>
          ))}
          {cells.map((day, i) => {
            if (day === null) return <View key={`e${i}`} style={{ width: cell, height: cell }} />;
            const iso = isoDay(new Date(month.getFullYear(), month.getMonth(), day));
            const on = iso === value;
            const isToday = iso === today;
            const marked = marks.includes(iso);
            return (
              <Pressable
                key={iso}
                accessibilityRole="button"
                accessibilityLabel={dayLabels[day - 1]}
                aria-selected={on}
                hitSlop={slop}
                onPress={() => onChange(iso)}
                style={{
                  width: cell,
                  height: cell,
                  borderRadius: theme.shape.chip,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on && !ring ? theme.colors.brand : 'transparent',
                  borderWidth: on && ring ? theme.ui.track.line : 0,
                  borderColor: theme.colors.brand,
                }}
              >
                <Txt
                  variant="headline"
                  color={on && !ring ? theme.colors.onBrand : isToday ? theme.colors.brandText : theme.colors.onSurface}
                  style={{ fontWeight: isToday || on ? theme.ui.weight.heavy : theme.ui.weight.regular }}
                >
                  {day}
                </Txt>
                <View style={{ width: theme.ui.dot, height: theme.ui.dot, borderRadius: theme.ui.dot / 2, backgroundColor: marked ? (on && !ring ? theme.colors.onBrand : theme.colors.brand) : 'transparent' }} />
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
};

export type SheetAction = { label: string; icon: IconSource; onPress: () => void; destructive?: boolean };

/**
 * Action sheet: what you can do with one thing (gluestack Actionsheet, Paper
 * Menu, RNE BottomSheet). Actions as rows or as a grid of icon tiles; Cancel
 * as its own button under them, or as the last row.
 */
export const ActionSheet = ({
  visible,
  title,
  actions,
  onClose,
  cancel: given,
}: {
  visible: boolean;
  title: string;
  actions: readonly SheetAction[];
  onClose: () => void;
  /** Defaults to the library's "Cancel" (provider `strings`). */
  cancel?: string;
}) => {
  useUsageReport('action-sheet', { title, count: actions.length, destructiveAt: Math.max(0, actions.findIndex((a) => a.destructive)) });
  const theme = useTheme();
  const strings = useStrings();
  const cancel = given ?? strings.cancel;
  const grid = theme.genes['action-sheet']?.layout === 'grid';
  const separate = theme.genes['action-sheet']?.cancel !== 'inline';
  const run = (a: SheetAction) => {
    onClose();
    a.onPress();
  };
  const list: ReactNode = grid ? (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: theme.ui.space.stack }}>
      {actions.map((a) => (
        <Tap key={a.label} label={a.label} onPress={() => run(a)} style={{ width: `${100 / Math.min(4, actions.length)}%` }}>
          <View style={{ alignItems: 'center', gap: theme.ui.space.tight }}>
            <IconTile icon={a.icon} tone={a.destructive ? 'alt' : 'soft'} />
            <Txt variant="caption" color={a.destructive ? theme.colors.danger : theme.colors.onSurface} numberOfLines={1}>{a.label}</Txt>
          </View>
        </Tap>
      ))}
    </View>
  ) : (
    <View>
      {actions.map((a, i) => (
        <Tap key={a.label} label={a.label} onPress={() => run(a)} align="stretch">
          <Row style={{ minHeight: theme.system.size.row, borderBottomWidth: i === actions.length - 1 && separate ? 0 : StyleSheet.hairlineWidth, borderColor: theme.colors.outline }}>
            <Icon name={a.icon} size="md" color={a.destructive ? theme.colors.danger : theme.colors.onSurface} />
            <Txt color={a.destructive ? theme.colors.danger : theme.colors.onSurface}>{a.label}</Txt>
          </Row>
        </Tap>
      ))}
      {separate ? null : (
        <Tap label={cancel} onPress={onClose} align="stretch">
          <Row style={{ minHeight: theme.system.size.row }}>
            <Icon name="close" size="md" color={theme.colors.onSurfaceMuted} />
            <Txt muted>{cancel}</Txt>
          </Row>
        </Tap>
      )}
    </View>
  );
  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      {list}
      {separate || grid ? <Button label={cancel} kind="secondary" onPress={onClose} /> : null}
    </Sheet>
  );
};

