import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useUsageReport } from '../../runtime/design-registry';
import { Animated, Dimensions, Modal, PanResponder, Pressable, RefreshControl, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent, type ViewStyle } from 'react-native';
import { useTheme, type Theme } from '../../runtime/theme';
import { useStrings } from '../../runtime/strings';
import { MONO_FAMILY } from '../../runtime/fonts';
import { StepIndicator } from './blocks';
import { Avatar, Sheet, TextField } from './controls';
import { Fab } from './extended';
import { Icon, IconButton, type IconSource } from './kit';
import { useMeasuredWidth } from './measure';
import { NATIVE_DRIVER, Selectable } from './motion';
import { Overlay } from './overlay';
import { Button, Chip, Divider, Row, Tap, Txt } from './primitives';

/**
 * Components from docs/research/component-gaps.md: what Flutter (Material 3,
 * Cupertino), Apple HIG and shadcn/ui ship that a gym app, its dashboard and
 * its docs need. Like the rest of the kit, each reads its genes from the theme
 * and every size from the tokens.
 */

/* -------------------------------- Menus -------------------------------- */

export type MenuItem = { label: string; icon?: IconSource; destructive?: boolean; onPress: () => void };

/**
 * Menu: what you can do with one thing, behind a "…" button. Genes: surface (a
 * popover under the trigger, or a bottom sheet), icons (before the label, after
 * it as on iOS, or none) and destructive (red and in a group of its own after a
 * divider, or red and last). The popover closes when an item runs or the
 * trigger is pressed again.
 */
export const Menu = ({ label, icon = 'more', items }: { label: string; icon?: IconSource; items: readonly MenuItem[] }) => {
  useUsageReport('menu', { label, count: items.length, withIcon: items.filter((i) => i.icon).length });
  const theme = useTheme();
  const strings = useStrings();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);
  const trigger = useRef<View>(null);
  const g = theme.genes.menu ?? {};
  const icons = g.icons ?? 'leading';
  const grouped = g.destructive !== 'red';
  const safe = items.filter((i) => !i.destructive);
  const danger = items.filter((i) => i.destructive);
  const sheet = g.surface === 'sheet';
  const row = (it: MenuItem) => {
    const color = it.destructive ? theme.colors.danger : theme.colors.onSurface;
    return (
      <Tap
        key={it.label}
        label={it.label}
        align="stretch"
        onPress={() => {
          setOpen(false);
          it.onPress();
        }}
      >
        <Row style={{ minHeight: theme.system.size.row, paddingHorizontal: sheet ? 0 : theme.ui.space.inset, flexDirection: icons === 'trailing' ? 'row-reverse' : 'row', justifyContent: icons === 'trailing' ? 'space-between' : 'flex-start' }}>
          {it.icon && icons !== 'none' ? <Icon name={it.icon} size="md" color={color} /> : null}
          <Txt color={color}>{it.label}</Txt>
        </Row>
      </Tap>
    );
  };
  const list = (
    <View role="menu" aria-label={label}>
      {safe.map(row)}
      {danger.length > 0 && grouped && safe.length > 0 ? <Divider /> : null}
      {danger.map(row)}
    </View>
  );
  // The popover opens in its own layer, under the trigger's place on screen, so no
  // card or scroll view around the trigger can clip it; a tap anywhere else closes it.
  const show = () => {
    if (sheet) return setOpen(true);
    trigger.current?.measureInWindow((x, y, w, h) => {
      setAt({ top: y + h, right: Math.max(theme.ui.space.gutter, Dimensions.get('window').width - (x + w)) });
      setOpen(true);
    });
  };
  return (
    <View ref={trigger} collapsable={false} style={{ alignSelf: 'flex-start' }}>
      <IconButton icon={icon} label={label} onPress={() => (open ? setOpen(false) : show())} selected={sheet ? undefined : open} />
      {sheet ? (
        <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
          {list}
        </Sheet>
      ) : (
        <Modal visible={open && at !== null} transparent animationType={theme.motion === 'still' ? 'none' : 'fade'} onRequestClose={() => setOpen(false)}>
          <Pressable accessibilityLabel={strings.close} onPress={() => setOpen(false)} style={StyleSheet.absoluteFill} />
          <View
            style={[
              { position: 'absolute', top: at?.top ?? 0, right: at?.right ?? 0, minWidth: theme.ui.layout.phone / 2, paddingVertical: theme.ui.space.tight, borderRadius: theme.shape.surface, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outline },
              theme.lift(2),
            ]}
          >
            {list}
          </View>
        </Modal>
      )}
    </View>
  );
};

/** Floating action with a menu: the main action opens two to six related ones above it (M3 FAB menu). */
export const FabMenu = ({ icon, label, actions }: { icon: IconSource; label: string; actions: readonly { label: string; icon: IconSource; onPress: () => void }[] }) => {
  useUsageReport('fab-menu', { count: actions.length });
  const theme = useTheme();
  const strings = useStrings();
  const [open, setOpen] = useState(false);
  const pills = theme.genes['fab-menu']?.items !== 'icons';
  return (
    <View style={{ alignItems: 'flex-end', gap: theme.ui.space.inline }}>
      {open
        ? actions.map((a) => (
            <Tap
              key={a.label}
              label={a.label}
              onPress={() => {
                setOpen(false);
                a.onPress();
              }}
            >
              <Row gap="inline">
                {pills ? null : <Txt variant="headline">{a.label}</Txt>}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: theme.ui.space.inline,
                    minHeight: theme.ui.hit,
                    minWidth: theme.ui.hit,
                    justifyContent: 'center',
                    paddingHorizontal: pills ? theme.ui.space.inset : 0,
                    borderRadius: theme.shape.fab,
                    backgroundColor: theme.colors.brandContainer,
                    ...theme.lift(1),
                  }}
                >
                  <Icon name={a.icon} size="md" color={theme.colors.brandText} />
                  {pills ? <Txt variant="headline" color={theme.colors.brandText}>{a.label}</Txt> : null}
                </View>
              </Row>
            </Tap>
          ))
        : null}
      <Fab icon={open ? 'close' : icon} label={open ? strings.close : label} onPress={() => setOpen((o) => !o)} />
    </View>
  );
};

/* ------------------------------- Pickers ------------------------------- */

const pad2 = (n: number) => String(n).padStart(2, '0');
const HOURS = Array.from({ length: 24 }, (_, i) => pad2(i));
/** Minutes on a wheel move in fives: nobody books 18:07. */
const MINUTE_STEP = 5;
const MINUTES = Array.from({ length: 60 / MINUTE_STEP }, (_, i) => pad2(i * MINUTE_STEP));
/** A wheel shows the chosen row and one above and below it. */
const WHEEL_ROWS = 3;

/** One wheel column: snaps to a row, and steps with the screen reader's adjust gestures. */
const Wheel = ({ values, value, onChange, label }: { values: readonly string[]; value: string; onChange: (v: string) => void; label: string }) => {
  const theme = useTheme();
  const h = theme.system.size.row;
  const index = Math.max(0, values.indexOf(value));
  const ref = useRef<ScrollView>(null);
  // contentOffset is ignored on the web: bring the chosen row into the band once laid out.
  const place = () => ref.current?.scrollTo({ y: index * h, animated: false });
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.min(values.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.y / h)));
    if (values[i] !== value) onChange(values[i]!);
  };
  const step = (d: number) => {
    const i = Math.min(values.length - 1, Math.max(0, index + d));
    onChange(values[i]!);
    ref.current?.scrollTo({ y: i * h, animated: theme.motion !== 'still' });
  };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: values.length - 1, now: index, text: value }}
      aria-valuemin={0}
      aria-valuemax={values.length - 1}
      aria-valuenow={index}
      aria-valuetext={value}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      style={{ flex: 1, height: h * WHEEL_ROWS }}
    >
      <View style={{ position: 'absolute', left: 0, right: 0, top: h, height: h, borderRadius: theme.shape.chip, backgroundColor: theme.colors.surfaceSunken }} />
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={h}
        decelerationRate="fast"
        contentOffset={{ x: 0, y: index * h }}
        contentContainerStyle={{ paddingVertical: h }}
        onLayout={place}
        onMomentumScrollEnd={settle}
        onScrollEndDrag={settle}
      >
        {values.map((v) => (
          <View key={v} style={{ height: h, alignItems: 'center', justifyContent: 'center' }}>
            <Txt variant="title" color={v === value ? theme.colors.onSurface : theme.colors.onSurfaceMuted} style={{ fontVariant: ['tabular-nums'] }}>{v}</Txt>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Time picker. Genes: style (wheels as on iOS and M3 scroll fields, a typed
 * field, or chips of the times on offer when `slots` are given) and present
 * (in the page, or in a sheet opened from a field). Without `slots`, a slots
 * brand shows wheels.
 */
export const TimePicker = ({ label, value, onChange, slots }: { label: string; value: string | null; onChange: (time: string) => void; slots?: readonly string[] }) => {
  useUsageReport('time-picker', { label, count: slots?.length ?? 0, sorted: !slots || slots.every((t, i) => i === 0 || slots[i - 1]! <= t) ? 1 : 0 });
  const theme = useTheme();
  const strings = useStrings();
  const g = theme.genes['time-picker'] ?? {};
  const style = g.style === 'slots' && !slots?.length ? 'wheel' : g.style ?? 'wheel';
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(value ?? '');
  const [h, m] = (value ?? '18:00').split(':') as [string, string];
  const nearest = MINUTES.reduce((best, x) => (Math.abs(Number(x) - Number(m)) < Math.abs(Number(best) - Number(m)) ? x : best), MINUTES[0]!);
  const body =
    style === 'slots' ? (
      <View role="radiogroup" aria-label={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.ui.space.inline }}>
        {slots!.map((s) => (
          <Chip key={s} label={s} active={s === value} onPress={() => onChange(s)} />
        ))}
      </View>
    ) : style === 'field' ? (
      <TextField
        label={label}
        value={typed}
        placeholder="18:30"
        keyboardType="numbers-and-punctuation"
        onChangeText={(t) => {
          setTyped(t);
          if (TIME.test(t)) onChange(t);
        }}
        error={typed.length >= 5 && !TIME.test(typed) ? 'HH:MM' : undefined}
      />
    ) : (
      <Row gap="inline">
        <Wheel values={HOURS} value={h} label={strings.hour} onChange={(x) => onChange(`${x}:${nearest}`)} />
        <Txt variant="title">:</Txt>
        <Wheel values={MINUTES} value={nearest} label={strings.minute} onChange={(x) => onChange(`${h}:${x}`)} />
      </Row>
    );
  if (g.present !== 'sheet' || style === 'field')
    return (
      <View style={{ gap: theme.ui.space.tight }}>
        {style === 'field' ? null : <Txt variant="label">{label}</Txt>}
        {body}
      </View>
    );
  return (
    <View style={{ gap: theme.ui.space.tight }}>
      <Txt variant="label">{label}</Txt>
      <Tap label={`${label}, ${value ?? strings.choose}`} expanded={open} onPress={() => setOpen(true)} align="stretch">
        <Row style={{ minHeight: theme.system.size.input, paddingHorizontal: theme.ui.space.stack, borderRadius: theme.shape.field, backgroundColor: theme.colors.surfaceSunken, justifyContent: 'space-between' }}>
          <Txt style={{ fontVariant: ['tabular-nums'] }}>{value ?? strings.choose}</Txt>
          <Icon name="clock" size="md" color={theme.colors.onSurfaceMuted} />
        </Row>
      </Tap>
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        {body}
        <Button label={strings.done} onPress={() => setOpen(false)} />
      </Sheet>
    </View>
  );
};

/* ------------------------------- Lists -------------------------------- */

/** A scroll view that refreshes when pulled down (iOS, Android). The spinner takes the brand's tint gene. */
export const RefreshScroll = ({ refreshing, onRefresh, children }: { refreshing: boolean; onRefresh: () => void; children: ReactNode }) => {
  const theme = useTheme();
  const tint = theme.genes.refresh?.tint === 'muted' ? theme.colors.onSurfaceMuted : theme.colors.brand;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={{ padding: theme.ui.space.gutter, gap: theme.ui.space.stack }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={tint} colors={[tint]} progressBackgroundColor={theme.colors.surface} />}
    >
      {children}
    </ScrollView>
  );
};

export type SwipeAction = { label: string; icon: IconSource; destructive?: boolean; onPress: () => void };

const actionColors = (theme: Theme, a: SwipeAction, solid: boolean) => {
  const hue = a.destructive ? theme.colors.danger : theme.colors.brand;
  return solid
    ? { bg: hue, fg: a.destructive ? theme.colors.surface : theme.colors.onBrand }
    : { bg: a.destructive ? theme.colors.surfaceSunken : theme.colors.brandContainer, fg: a.destructive ? theme.colors.danger : theme.colors.brandText };
};

/**
 * A row with actions behind it, revealed by swiping it to the left (iOS swipe
 * actions, M3 swipe to reveal). Genes: reveal (glyph and word, glyph, or word)
 * and fill (solid or tinted). Swiping is hidden, so the same actions are
 * offered to screen readers as the row's actions; give them a visible twin in a
 * Menu too.
 */
export const SwipeRow = ({ actions, children }: { actions: readonly SwipeAction[]; children: ReactNode }) => {
  const theme = useTheme();
  const g = theme.genes['swipe-row'] ?? {};
  const reveal = g.reveal ?? 'icon-label';
  const solid = g.fill !== 'tonal';
  const width = theme.system.size.row + (reveal === 'icon' ? 0 : theme.ui.space.inset);
  const total = width * actions.length;
  const x = useRef(new Animated.Value(0)).current;
  const at = useRef(0);
  const to = (v: number) => {
    at.current = v;
    if (theme.motion === 'still') x.setValue(v);
    else Animated.spring(x, { toValue: v, useNativeDriver: NATIVE_DRIVER, ...theme.ui.spring }).start();
  };
  const toRef = useRef(to);
  toRef.current = to;
  // The platform's touch (engine/gesture.ts): when a move becomes a drag, and a flick that opens or closes however short.
  const slopRef = useRef(theme.ui.gesture.slop);
  slopRef.current = theme.ui.gesture.slop;
  const flingRef = useRef(theme.ui.gesture.fling);
  flingRef.current = theme.ui.gesture.fling;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, s) => Math.abs(s.dx) > Math.abs(s.dy) && Math.abs(s.dx) > slopRef.current,
        onPanResponderMove: (_, s) => x.setValue(Math.min(0, Math.max(-total, at.current + s.dx))),
        onPanResponderRelease: (_, s) => {
          // A flick decides by its direction; a slow drag by whether it passed half the actions.
          const open = s.vx < -flingRef.current ? true : s.vx > flingRef.current ? false : at.current + s.dx < -total / 2;
          toRef.current(open ? -total : 0);
        },
        onPanResponderTerminate: () => toRef.current(at.current),
      }),
    [total, theme.ui.space.tight, x],
  );
  return (
    <View
      accessibilityActions={actions.map((a) => ({ name: a.label, label: a.label }))}
      onAccessibilityAction={(e) => actions.find((a) => a.label === e.nativeEvent.actionName)?.onPress()}
      style={{ overflow: 'hidden' }}
    >
      <View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, flexDirection: 'row' }}>
        {actions.map((a) => {
          const c = actionColors(theme, a, solid);
          return (
            <Pressable
              key={a.label}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              onPress={() => {
                to(0);
                a.onPress();
              }}
              style={{ width, alignItems: 'center', justifyContent: 'center', gap: theme.ui.space.hairline, backgroundColor: c.bg }}
            >
              {reveal === 'label' ? null : <Icon name={a.icon} size="md" color={c.fg} />}
              {reveal === 'icon' ? null : <Txt variant="micro" color={c.fg}>{a.label}</Txt>}
            </Pressable>
          );
        })}
      </View>
      <Animated.View {...pan.panHandlers} style={{ backgroundColor: theme.colors.surface, transform: [{ translateX: x }] }}>
        {children}
      </Animated.View>
    </View>
  );
};

/* -------------------------------- Chat -------------------------------- */

export type ChatMessage = { id: string; from: 'me' | 'them'; text: string; name?: string };

/**
 * A conversation (coach messages, the gym's assistant). Genes: bubble
 * (rounded, with a tail on the speaker's side, or squared), mine (accent filled
 * or tinted), theirs (a surface bubble or plain text) and sender (an avatar or
 * a name at each turn, or nothing).
 */
export const ChatThread = ({ messages, label }: { messages: readonly ChatMessage[]; label: string }) => {
  const theme = useTheme();
  const g = theme.genes.chat ?? {};
  const r = g.bubble === 'square' ? theme.system.radius.sm : theme.system.radius.lg;
  const tail = g.bubble === 'tail' ? theme.system.radius.sm : r;
  const sp = theme.ui.space;
  return (
    <View role="log" aria-label={label} style={{ gap: sp.inline }}>
      {messages.map((msg, i) => {
        const mine = msg.from === 'me';
        const turn = i === 0 || messages[i - 1]!.from !== msg.from;
        const plain = !mine && g.theirs === 'plain';
        const bubble: ViewStyle = mine ? { backgroundColor: g.mine === 'solid' ? theme.colors.brand : theme.colors.brandContainer } : plain ? {} : { backgroundColor: theme.colors.surfaceSunken };
        const ink = mine && g.mine === 'solid' ? theme.colors.onBrand : theme.colors.onSurface;
        const showAvatar = !mine && g.sender === 'avatar';
        return (
          <View key={msg.id} style={{ alignItems: mine ? 'flex-end' : 'flex-start', marginTop: turn && i > 0 ? sp.stack : 0, gap: sp.hairline }}>
            {turn && !mine && g.sender === 'name' && msg.name ? <Txt variant="caption">{msg.name}</Txt> : null}
            <Row gap="inline" style={{ alignItems: 'flex-end', maxWidth: '85%' }}>
              {showAvatar ? (
                <View style={{ opacity: turn ? 1 : 0 }}>
                  <Avatar name={msg.name ?? '?'} size="sm" />
                </View>
              ) : null}
              <View
                accessible
                accessibilityLabel={mine ? msg.text : `${msg.name ?? ''} ${msg.text}`.trim()}
                style={[
                  {
                    paddingHorizontal: plain ? 0 : sp.stack,
                    paddingVertical: plain ? 0 : sp.inline,
                    borderRadius: r,
                    ...(mine ? { borderBottomRightRadius: turn ? tail : r } : { borderBottomLeftRadius: turn ? tail : r }),
                  },
                  bubble,
                ]}
              >
                <Txt color={ink}>{msg.text}</Txt>
              </View>
            </Row>
          </View>
        );
      })}
    </View>
  );
};

/* ------------------------------ Carousel ------------------------------ */

/**
 * Pages that snap one at a time (class gallery, coach photos, a hero). Genes:
 * layout (pages that show part of the next one, or one full width) and pager
 * (the step indicator under it, or none).
 */
export const Carousel = <T,>({ items, keyOf, renderItem, label }: { items: readonly T[]; keyOf: (item: T) => string; renderItem: (item: T, index: number) => ReactNode; label: string }) => {
  useUsageReport('carousel', { label, count: items.length });
  const theme = useTheme();
  const g = theme.genes.carousel ?? {};
  const [width, onLayout] = useMeasuredWidth();
  const [index, setIndex] = useState(0);
  const full = g.layout === 'full';
  const gap = full ? 0 : theme.ui.space.inline;
  const page = full ? width : width - theme.ui.space.section;
  const track = (x: number) => setIndex(Math.min(items.length - 1, Math.max(0, Math.round(x / (page + gap)))));
  return (
    <View role="region" aria-label={label} onLayout={onLayout} style={{ gap: theme.ui.space.stack }}>
      {width > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={page + gap}
          decelerationRate="fast"
          disableIntervalMomentum
          contentContainerStyle={{ gap }}
          onScroll={(e) => track(e.nativeEvent.contentOffset.x)}
          scrollEventThrottle={theme.ui.motion.roles.select.duration}
        >
          {items.map((it, i) => (
            <View key={keyOf(it)} style={{ width: page }}>
              {renderItem(it, i)}
            </View>
          ))}
        </ScrollView>
      ) : null}
      {g.pager === 'none' || items.length < 2 ? null : <StepIndicator step={index} count={items.length} />}
    </View>
  );
};

/* --------------------------- Small controls --------------------------- */

/** An on/off icon button (save, follow, mute). On is tinted or accent-filled, by the brand's gene. */
export const IconToggle = ({ icon, label, value, onChange }: { icon: IconSource; label: string; value: boolean; onChange: (on: boolean) => void }) => {
  const theme = useTheme();
  const solid = theme.genes.toggle?.on === 'solid';
  return (
    <Tap label={label} pressed={value} onPress={() => onChange(!value)}>
      <Selectable on={value}>
        <View
          style={{
            width: theme.ui.hit,
            height: theme.ui.hit,
            borderRadius: theme.ui.hit / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: value ? (solid ? theme.colors.brand : theme.colors.brandContainer) : 'transparent',
          }}
        >
          <Icon name={icon} size="md" color={value ? (solid ? theme.colors.onBrand : theme.colors.brandText) : theme.colors.onSurfaceMuted} />
        </View>
      </Selectable>
    </Tap>
  );
};

/**
 * Tooltip: a short hint on hover or keyboard focus (web), or on a long press
 * (touch). Never the only place information lives. Its tone matches the
 * brand's floating messages (rule tooltip-tone-agrees).
 */
export const Tooltip = ({ label, children }: { label: string; children: ReactNode }) => {
  useUsageReport('tooltip', { label });
  const theme = useTheme();
  const [shown, setShown] = useState(false);
  const inverse = theme.genes.tooltip?.tone !== 'surface';
  return (
    <View style={{ alignSelf: 'flex-start', zIndex: shown ? theme.ui.z.overlay : 0 }}>
      <Pressable
        accessibilityHint={label}
        onHoverIn={() => setShown(true)}
        onHoverOut={() => setShown(false)}
        onFocus={() => setShown(true)}
        onBlur={() => setShown(false)}
        onLongPress={() => setShown(true)}
        delayLongPress={theme.ui.gesture.longPress}
        onPressOut={() => setShown(false)}
      >
        {children}
      </Pressable>
      {shown ? (
        <View
          role="tooltip"
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              bottom: '100%',
              left: 0,
              marginBottom: theme.ui.space.tight,
              paddingHorizontal: theme.ui.space.inline,
              paddingVertical: theme.ui.space.hairline,
              borderRadius: theme.system.radius.sm,
              backgroundColor: inverse ? theme.colors.onSurface : theme.colors.surface,
            },
            inverse ? null : { borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outline, ...theme.lift(2) },
          ]}
        >
          <Txt variant="caption" color={inverse ? theme.colors.bg : theme.colors.onSurface} numberOfLines={1}>{label}</Txt>
        </View>
      ) : null}
    </View>
  );
};

/** Where a page sits in the docs or a dashboard. The separator is a chevron, a slash or a dot, by the brand. */
export const Breadcrumb = ({ items, label }: { items: readonly { label: string; onPress?: () => void }[]; label: string }) => {
  useUsageReport('breadcrumb', { last: items[items.length - 1]?.label ?? '', lastPress: items[items.length - 1]?.onPress ? 1 : 0, missingPress: items.slice(0, -1).filter((i) => !i.onPress).length });
  const theme = useTheme();
  const sep = theme.genes.breadcrumb?.separator ?? 'chevron';
  return (
    <View role="navigation" aria-label={label} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.ui.space.tight }}>
      {items.map((it, i) => {
        const last = i === items.length - 1;
        return (
          <Row key={`${i}:${it.label}`} gap="tight">
            {i === 0 ? null : sep === 'chevron' ? <Icon name="next" size="sm" color={theme.colors.onSurfaceMuted} /> : <Txt muted aria-hidden>{sep === 'slash' ? '/' : '·'}</Txt>}
            {last || !it.onPress ? (
              <Txt variant="caption" color={last ? theme.colors.onSurface : theme.colors.onSurfaceMuted} aria-current={last ? 'page' : undefined}>{it.label}</Txt>
            ) : (
              <Tap role="link" label={it.label} onPress={it.onPress}>
                <Txt variant="caption" color={theme.colors.brandText}>{it.label}</Txt>
              </Tap>
            )}
          </Row>
        );
      })}
    </View>
  );
};

/** The page numbers around the current one, with gaps ("1 … 4 5 6 … 12"). */
export const pageWindow = (page: number, count: number): (number | null)[] => {
  const keep = [...new Set([1, count, page - 1, page, page + 1].filter((p) => p >= 1 && p <= count))].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  keep.forEach((p, i) => {
    if (i > 0 && p - keep[i - 1]! > 1) out.push(null);
    out.push(p);
  });
  return out;
};

/**
 * Pages of a long list (admin tables, docs search). Genes: style (page numbers,
 * or "Page 2 of 9" with previous and next). The current number is marked the
 * way the tabs mark theirs: a pill, a line under it, or a dot.
 */
export const Pagination = ({ page, count, onChange, label }: { page: number; count: number; onChange: (page: number) => void; label: string }) => {
  useUsageReport('pagination', { label, page, count });
  const theme = useTheme();
  const strings = useStrings();
  const numbers = theme.genes.pagination?.style !== 'prev-next';
  const tabs = theme.genes.tabs?.indicator ?? 'underline';
  const line = tabs === 'underline' || tabs === 'sub';
  const fill = !line && tabs !== 'dot';
  return (
    <View role="navigation" aria-label={label} style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.tight }}>
      <IconButton icon="back" label={strings.previousPage} onPress={() => onChange(Math.max(1, page - 1))} />
      {numbers ? (
        pageWindow(page, count).map((p, i) =>
          p === null ? (
            <Txt key={`gap${i}`} muted aria-hidden>{'…'}</Txt>
          ) : (
            <Tap key={p} label={strings.page(p, count)} selected={p === page} onPress={() => onChange(p)}>
              <View
                style={{
                  minWidth: theme.ui.hit,
                  alignItems: 'center',
                  paddingVertical: theme.ui.space.tight,
                  borderRadius: theme.shape.chip,
                  backgroundColor: p === page && fill ? (tabs === 'pill' ? theme.colors.brand : theme.colors.brandContainer) : 'transparent',
                  borderBottomWidth: p === page && line ? theme.ui.track.line : 0,
                  borderBottomColor: theme.colors.brand,
                }}
              >
                <Txt variant="headline" color={p === page ? (tabs === 'pill' ? theme.colors.onBrand : theme.colors.brandText) : theme.colors.onSurfaceMuted} style={{ fontVariant: ['tabular-nums'] }}>{String(p)}</Txt>
                {p === page && tabs === 'dot' ? <View style={{ width: theme.ui.track.thin, height: theme.ui.track.thin, borderRadius: theme.ui.track.thin / 2, backgroundColor: theme.colors.brand }} /> : null}
              </View>
            </Tap>
          ),
        )
      ) : (
        <Txt style={{ fontVariant: ['tabular-nums'] }}>{strings.page(page, count)}</Txt>
      )}
      <IconButton icon="next" label={strings.nextPage} onPress={() => onChange(Math.min(count, page + 1))} />
    </View>
  );
};

/**
 * Buttons that belong together (workout player controls, a toolbar). Spaced
 * apart, or connected in one outline with square inner corners (M3 button
 * groups; rule connected-group-fits-shape keeps pills out of it).
 */
export const ButtonGroup = ({ buttons, label }: { buttons: readonly { label: string; onPress: () => void }[]; label: string }) => {
  useUsageReport('button-group', { label, count: buttons.length, duplicates: new Set(buttons.map((b) => b.label)).size < buttons.length ? 1 : 0 });
  const theme = useTheme();
  if (theme.genes['button-group']?.join !== 'connected')
    return (
      <View role="group" aria-label={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.ui.space.inline }}>
        {buttons.map((b) => (
          <Button key={b.label} label={b.label} kind="secondary" onPress={b.onPress} />
        ))}
      </View>
    );
  return (
    <View role="group" aria-label={label} style={{ flexDirection: 'row', alignSelf: 'flex-start', borderRadius: theme.shape.button, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.system.border.strong, overflow: 'hidden' }}>
      {buttons.map((b, i) => (
        <Tap key={b.label} label={b.label} onPress={b.onPress} style={{ paddingHorizontal: theme.ui.space.inset, minHeight: theme.system.size.button, borderLeftWidth: i > 0 ? StyleSheet.hairlineWidth : 0, borderLeftColor: theme.system.border.strong }}>
          <Txt variant="headline">{b.label}</Txt>
        </Tap>
      ))}
    </View>
  );
};

/* ------------------------------ Choosing ------------------------------ */

/** How many matches a combobox or command palette lists at once. */
const MAX_MATCHES = 8;

const matches = <T extends { label: string }>(all: readonly T[], query: string): T[] => {
  const q = query.trim().toLowerCase();
  return (q ? all.filter((o) => o.label.toLowerCase().includes(q)) : all).slice(0, MAX_MATCHES);
};

/**
 * Combobox: pick one or several from a long list by typing (an exercise from a
 * thousand, a member in the dashboard). Genes: results (listed under the field,
 * or in a sheet) and multi (picked values as chips, or a count).
 */
export const Combobox = <T extends string>({
  label,
  options,
  value,
  onChange,
  multiple,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: readonly T[];
  onChange: (value: T[]) => void;
  multiple?: boolean;
}) => {
  useUsageReport('combobox', { label, count: options.length });
  const theme = useTheme();
  const strings = useStrings();
  const g = theme.genes.combobox ?? {};
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const found = matches(options, query);
  const pick = (v: T) => {
    if (!multiple) {
      onChange([v]);
      setQuery('');
      setOpen(false);
      return;
    }
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  };
  const chosen = options.filter((o) => value.includes(o.value));
  const search = <Icon name="search" size="md" color={theme.colors.onSurfaceMuted} />;
  const results = (
    <View role="list" aria-label={label}>
      {found.length === 0 ? <Txt muted>{strings.noMatches}</Txt> : null}
      {found.map((o) => {
        const on = value.includes(o.value);
        return (
          <Tap key={o.value} role={multiple ? 'checkbox' : 'radio'} checked={on} label={o.label} onPress={() => pick(o.value)} align="stretch">
            <Row style={{ minHeight: theme.system.size.row, justifyContent: 'space-between' }}>
              <Txt>{o.label}</Txt>
              {on ? <Icon name="check" size="md" color={theme.colors.brandText} /> : null}
            </Row>
          </Tap>
        );
      })}
    </View>
  );
  const picked =
    chosen.length === 0 ? null : multiple && g.multi === 'count' ? (
      <Txt variant="caption">{strings.chosen(chosen.length)}</Txt>
    ) : (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.ui.space.inline }}>
        {chosen.map((o) => (
          <Chip key={o.value} label={o.label} active onPress={multiple ? () => pick(o.value) : undefined} />
        ))}
      </View>
    );
  if (g.results === 'sheet')
    return (
      <View style={{ gap: theme.ui.space.tight }}>
        <Txt variant="label">{label}</Txt>
        <Tap label={label} expanded={open} onPress={() => setOpen(true)} align="stretch">
          <Row style={{ minHeight: theme.system.size.input, paddingHorizontal: theme.ui.space.stack, borderRadius: theme.shape.field, backgroundColor: theme.colors.surfaceSunken }}>
            {search}
            <Txt muted>{strings.choose}</Txt>
          </Row>
        </Tap>
        {picked}
        <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
          <TextField label={label} labelHidden value={query} onChangeText={setQuery} leading={search} />
          {results}
        </Sheet>
      </View>
    );
  return (
    <View style={{ gap: theme.ui.space.tight }}>
      <TextField
        label={label}
        value={query}
        onChangeText={(t) => {
          setQuery(t);
          setOpen(true);
        }}
        leading={search}
      />
      {picked}
      {open && query.length > 0 ? results : null}
    </View>
  );
};

export type Command = { id: string; label: string; group?: string; icon?: IconSource; onRun: () => void };

/**
 * Command palette (⌘K): find any page or action by typing. Genes: place (near
 * the top of the window, or in its middle) and groups (results under titles
 * drawn like the side menu's, or one list). Enter runs the first match.
 */
export const CommandPalette = ({ visible, onClose, commands, label }: { visible: boolean; onClose: () => void; commands: readonly Command[]; label: string }) => {
  useUsageReport('command', { emoji: commands.filter((c) => /\p{Extended_Pictographic}/u.test(c.label)).length });
  const theme = useTheme();
  const strings = useStrings();
  const g = theme.genes.command ?? {};
  const header = theme.genes['side-nav']?.header ?? 'caps';
  const [query, setQuery] = useState('');
  const found = matches(commands, query);
  const run = (c: Command | undefined) => {
    if (!c) return;
    onClose();
    setQuery('');
    c.onRun();
  };
  const titles = g.groups === 'none' ? [''] : [...new Set(found.map((c) => c.group ?? ''))];
  const groups = titles.map((t) => ({ title: t, items: g.groups === 'none' ? found : found.filter((c) => (c.group ?? '') === t) }));
  const top = g.place !== 'center';
  return (
    <Overlay
      visible={visible}
      onClose={onClose}
      kind="dialog"
      label={label}
      style={[
        { width: '100%', maxWidth: theme.ui.layout.readable, alignSelf: 'center', padding: theme.ui.space.stack, gap: theme.ui.space.stack, borderRadius: theme.system.radius.xl, backgroundColor: theme.colors.surface, ...theme.lift(3) },
        top ? { marginTop: theme.ui.space.section, marginBottom: 'auto' } : null,
      ]}
    >
      <TextField label={label} labelHidden value={query} onChangeText={setQuery} onSubmit={() => run(found[0])} leading={<Icon name="search" size="md" color={theme.colors.onSurfaceMuted} />} />
      <ScrollView style={{ maxHeight: theme.ui.layout.phone }} keyboardShouldPersistTaps="handled">
        {found.length === 0 ? <Txt muted>{strings.noMatches}</Txt> : null}
        {groups.map((grp) => (
          <View key={grp.title || 'all'} style={{ gap: theme.ui.space.hairline, marginBottom: theme.ui.space.stack }}>
            {grp.title ? (
              header === 'caps' ? (
                <Txt variant="micro" color={theme.colors.brandText} style={{ textTransform: 'uppercase', fontWeight: theme.ui.weight.bold }}>{grp.title}</Txt>
              ) : (
                <Txt variant={header === 'title' ? 'headline' : 'caption'} color={header === 'title' ? theme.colors.onSurface : theme.colors.onSurfaceMuted}>{grp.title}</Txt>
              )
            ) : null}
            {grp.items.map((c) => (
              <Tap key={c.id} label={c.label} onPress={() => run(c)} align="stretch">
                <Row style={{ minHeight: theme.system.size.row }}>
                  {c.icon ? <Icon name={c.icon} size="md" color={theme.colors.onSurfaceMuted} /> : null}
                  <Txt>{c.label}</Txt>
                </Row>
              </Tap>
            ))}
          </View>
        ))}
      </ScrollView>
    </Overlay>
  );
};

/* ------------------------------ Data table ------------------------------ */

export type TableColumn<T> = {
  key: string;
  label: string;
  numeric?: boolean;
  value: (row: T) => string;
  /** Share of the width against the other columns (default 1). */
  weight?: number;
  /** Shown in a monospaced face (code, ids). */
  mono?: boolean;
};

/**
 * Data table (members, payments, attendance). Genes: rows (divided by lines,
 * striped, or plain space), header (sticky inside `maxHeight`, or plain) and
 * narrow: when the columns do not fit the space it was given (a phone), each
 * row becomes a small card of label and value pairs (stack), or the table keeps
 * its columns and scrolls sideways (scroll). Numbers line up at the end in
 * tabular figures. `wrap` lets long cells take more lines instead of being cut.
 */
export const DataTable = <T,>({ columns, rows, keyOf, label, maxHeight, wrap }: { columns: readonly TableColumn<T>[]; rows: readonly T[]; keyOf: (row: T) => string; label: string; maxHeight?: number; wrap?: boolean }) => {
  const theme = useTheme();
  const g = theme.genes.table ?? {};
  const sp = theme.ui.space;
  const [width, onLayout] = useMeasuredWidth();
  const min = theme.ui.layout.column;
  const needed = columns.reduce((sum, c) => sum + min * Math.max(1, c.weight ?? 1), 0);
  const tight = width > 0 && width < needed;
  const lines = wrap ? undefined : 1;
  const frame = [{ borderRadius: theme.shape.surface, overflow: 'hidden' as const }, theme.surface(1)];

  if (tight && g.narrow !== 'scroll') {
    // Stacked: the first column titles each card, the rest are label and value pairs.
    const [first, ...rest] = columns;
    return (
      <View role="list" aria-label={label} onLayout={onLayout} style={{ gap: sp.inline }}>
        {rows.map((r) => (
          <View key={keyOf(r)} role="listitem" style={[frame, { paddingHorizontal: sp.inset, paddingVertical: sp.inline, gap: sp.tight }]}>
            {first ? <Txt variant="label" style={first.mono ? { fontFamily: MONO_FAMILY } : undefined}>{first.value(r)}</Txt> : null}
            {rest.map((c) => {
              const v = c.value(r);
              if (!v) return null;
              return (
                <View key={c.key} style={{ flexDirection: 'row', gap: sp.inline, alignItems: 'baseline' }}>
                  <Txt variant="caption" muted style={{ width: min, flexShrink: 0 }}>{c.label}</Txt>
                  <Txt variant="body" style={[{ flex: 1, minWidth: 0, textAlign: c.numeric ? 'right' : 'left', fontVariant: c.numeric ? ['tabular-nums'] : undefined }, c.mono ? { fontFamily: MONO_FAMILY } : null]}>{v}</Txt>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    );
  }

  const cell = (c: TableColumn<T>, text: string, head: boolean) => (
    <View key={c.key} role={head ? 'columnheader' : 'cell'} style={{ flex: c.weight ?? 1, minWidth: tight ? min * (c.weight ?? 1) : 0, paddingHorizontal: sp.inline, paddingVertical: g.rows === 'plain' ? sp.stack : sp.inline }}>
      <Txt variant={head ? 'label' : 'body'} numberOfLines={head ? 1 : lines} style={[{ textAlign: c.numeric ? 'right' : 'left', fontVariant: c.numeric ? ['tabular-nums'] : undefined }, !head && c.mono ? { fontFamily: MONO_FAMILY } : null]}>{text}</Txt>
    </View>
  );
  const head = (
    <View role="row" style={{ flexDirection: 'row', backgroundColor: theme.colors.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.system.border.strong }}>
      {columns.map((c) => cell(c, c.label, true))}
    </View>
  );
  const body = rows.map((r, i) => (
    <View
      key={keyOf(r)}
      role="row"
      style={{
        flexDirection: 'row',
        backgroundColor: g.rows === 'striped' && i % 2 === 1 ? theme.colors.surfaceSunken : 'transparent',
        borderBottomWidth: g.rows === 'lines' ? StyleSheet.hairlineWidth : 0,
        borderColor: theme.colors.outline,
      }}
    >
      {columns.map((c) => cell(c, c.value(r), false))}
    </View>
  ));
  const table = g.header !== 'plain' && maxHeight !== undefined ? (
    <ScrollView style={{ maxHeight }} stickyHeaderIndices={[0]}>
      {head}
      {body}
    </ScrollView>
  ) : (
    <>
      {head}
      {body}
    </>
  );
  return (
    <View role="table" aria-label={label} onLayout={onLayout} style={frame}>
      {tight ? (
        // Scroll: the columns keep their readable width and the table moves sideways.
        <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ minWidth: needed, flexDirection: 'column' }}>
          {table}
        </ScrollView>
      ) : (
        table
      )}
    </View>
  );
};

/* ------------------------------ Navigation ------------------------------ */

export type NavRailItem = { id: string; label: string; icon: IconSource };

/**
 * Navigation rail: the tab bar turned on its side for tablets and narrow
 * windows (M3). Labels under every icon or the current one only (they follow
 * the tab bar: rule rail-labels-like-tab-bar), an optional floating action at
 * the top, and the tab bar's indicator around the current icon.
 */
export const NavRail = ({ items, value, onChange, label, action }: { items: readonly NavRailItem[]; value: string; onChange: (id: string) => void; label: string; action?: ReactNode }) => {
  useUsageReport('nav-rail', { label, count: items.length });
  const theme = useTheme();
  const g = theme.genes['nav-rail'] ?? {};
  const bar = theme.genes['tab-bar']?.indicator ?? 'pill';
  const filled = bar === 'pill' || bar === 'solid';
  return (
    <View
      role="navigation"
      aria-label={label}
      style={{ alignItems: 'center', gap: theme.ui.space.stack, paddingVertical: theme.ui.space.gutter, paddingHorizontal: theme.ui.space.tight, borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: theme.colors.outline }}
    >
      {g.action === 'fab' && action ? <View style={{ marginBottom: theme.ui.space.stack }}>{action}</View> : null}
      {items.map((it) => {
        const on = it.id === value;
        return (
          <Tap key={it.id} role="tab" label={it.label} selected={on} onPress={() => onChange(it.id)}>
            <View style={{ alignItems: 'center', gap: theme.ui.space.hairline }}>
              <Selectable on={on}>
                <View
                  style={{
                    paddingHorizontal: theme.ui.space.stack,
                    paddingVertical: theme.ui.space.tight,
                    borderRadius: theme.shape.chip,
                    backgroundColor: on && filled ? (bar === 'solid' ? theme.colors.brand : theme.colors.brandContainer) : 'transparent',
                  }}
                >
                  <Icon name={it.icon} size="md" color={on ? (bar === 'solid' ? theme.colors.onBrand : theme.colors.brandText) : theme.colors.onSurfaceMuted} />
                </View>
              </Selectable>
              {g.labels !== 'active' || on ? <Txt variant="micro" color={on ? theme.colors.brandText : theme.colors.onSurfaceMuted}>{it.label}</Txt> : null}
            </View>
          </Tap>
        );
      })}
    </View>
  );
};
