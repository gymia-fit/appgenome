import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { useVariant } from '../platform/variant';
import { colors, fonts, metrics } from '../theme/theme';
import { focusRing, interaction } from './controls';
import { Icon } from './Icon';
import { T } from './T';

type GroupProps = {
  title?: string;
  footer?: string;
  children: ReactNode;
  /** Left inset of separators on iOS (aligns with the text, past any leading avatar). */
  separatorInset?: number;
  action?: ReactNode;
  tone?: 'default' | 'danger';
  style?: StyleProp<ViewStyle>;
};

/** A list section: iOS inset-grouped, Android plain list with a subheader, web bordered card. */
export function Group({ title, footer, children, separatorInset = 16, action, tone = 'default', style }: GroupProps) {
  const variant = useVariant();
  const items = Children.toArray(children).filter(Boolean);
  const gutter = metrics[variant].gutter;

  const header = title ? (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        paddingHorizontal: variant === 'ios' ? gutter + 16 : variant === 'android' ? gutter : 0,
        paddingBottom: variant === 'ios' ? 6 : 4,
        paddingTop: variant === 'android' ? 8 : 0,
        minHeight: variant === 'android' ? 48 : undefined,
      }}
    >
      <T
        accessibilityRole="header"
        type={variant === 'web' ? 'overline' : variant === 'ios' ? 'overline' : 'label'}
        color={tone === 'danger' ? colors.danger : variant === 'android' ? colors.brandText : colors.onSurfaceMuted}
        style={variant === 'android' ? { fontFamily: fonts.semibold } : undefined}
      >
        {title}
      </T>
      {action}
    </View>
  ) : null;

  if (variant === 'android') {
    return (
      <View style={[{ marginBottom: 8 }, style]}>
        {header}
        {items}
        {footer && (
          <T type="footnote" muted style={{ paddingHorizontal: gutter, paddingTop: 4 }}>
            {footer}
          </T>
        )}
      </View>
    );
  }

  const isIOS = variant === 'ios';
  return (
    <View style={[{ marginBottom: isIOS ? 28 : 28, paddingHorizontal: isIOS ? gutter : 0 }, style]}>
      {isIOS ? <View style={{ marginHorizontal: -gutter }}>{header}</View> : header}
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: isIOS ? 12 : 12,
          borderWidth: isIOS ? 0 : 1,
          borderColor: colors.outline,
          overflow: 'hidden',
        }}
      >
        {items.map((child, i) => (
          <Fragment key={i}>
            {i > 0 && (
              <View
                style={{
                  height: isIOS ? 0.5 : 1,
                  backgroundColor: isIOS ? colors.separator : colors.outline,
                  marginLeft: isIOS ? separatorInset : 0,
                }}
              />
            )}
            {child}
          </Fragment>
        ))}
      </View>
      {footer && (
        <T type="footnote" muted style={{ paddingHorizontal: isIOS ? 16 : 0, paddingTop: 8 }}>
          {footer}
        </T>
      )}
    </View>
  );
}

type ItemProps = {
  title: string;
  subtitle?: string;
  meta?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Text value shown at the end (iOS "value1" style). */
  value?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  chevron?: boolean;
  titleColor?: string;
  dim?: boolean;
};

export function ListItem({
  title,
  subtitle,
  meta,
  leading,
  trailing,
  value,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  chevron,
  titleColor,
  dim,
}: ItemProps) {
  const variant = useVariant();
  const isIOS = variant === 'ios';
  const isAndroid = variant === 'android';
  const minHeight = subtitle ? (isAndroid ? 72 : isIOS ? 60 : 64) : metrics[variant].rowMin;
  const showChevron = chevron ?? (isIOS && !!onPress && !trailing);

  const body = (pressed: boolean, hovered: boolean) => (
    <View
      style={{
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        minHeight,
        paddingLeft: isIOS ? 16 : metrics[variant].gutter,
        paddingRight: trailing ? 4 : isIOS ? 12 : metrics[variant].gutter,
        paddingVertical: 8,
        gap: isAndroid ? 16 : 12,
        backgroundColor: pressed && isIOS ? colors.surfaceSunken : hovered ? '#f5faf7' : 'transparent',
        opacity: dim ? 0.6 : 1,
      }}
    >
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <T type={isAndroid ? 'body' : isIOS ? 'body' : 'headline'} color={titleColor} numberOfLines={1}>
          {title}
        </T>
        {subtitle && (
          <T type={isIOS ? 'subhead' : 'subhead'} muted numberOfLines={2}>
            {subtitle}
          </T>
        )}
        {meta}
      </View>
      {value && (
        <T type={isIOS ? 'body' : 'subhead'} muted numberOfLines={1}>
          {value}
        </T>
      )}
      {showChevron && <Icon name="chevronRight" size={18} color={colors.outlineStrong} strokeWidth={2.5} />}
    </View>
  );

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: isAndroid ? 'transparent' : colors.surface }}>
      {onPress ? (
        <Pressable
          onPress={onPress}
          accessibilityRole={variant === 'web' ? 'link' : 'button'}
          accessibilityLabel={accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(', ')}
          accessibilityHint={accessibilityHint}
          android_ripple={{ color: colors.surfaceSunken }}
          style={(state) => [{ flex: 1 }, focusRing(interaction(state).focused, 8)]}
        >
          {(state) => {
            const s = interaction(state);
            return body(s.pressed, s.hovered);
          }}
        </Pressable>
      ) : (
        <View
          style={{ flex: 1 }}
          accessible
          accessibilityLabel={accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(', ')}
        >
          {body(false, false)}
        </View>
      )}
      {trailing && <View style={{ paddingRight: isIOS ? 8 : metrics[variant].gutter - 4 }}>{trailing}</View>}
    </View>
  );
}

/** Coloured initial for a plant: deterministic tint from the name. */
export function PlantAvatar({ name, size = 40 }: { name: string; size?: number }) {
  const tones = [
    { bg: colors.brandContainer, fg: colors.onBrandContainer },
    { bg: colors.accentContainer, fg: colors.onAccentContainer },
    { bg: colors.successContainer, fg: colors.onSuccessContainer },
    { bg: '#dcebe3', fg: colors.logoDark },
  ];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 997;
  const t = tones[h % tones.length];
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}
    >
      <T style={{ fontFamily: fonts.displaySemi, fontSize: size * 0.45, lineHeight: size * 0.6, color: t.fg }}>{name.slice(0, 1).toUpperCase()}</T>
    </View>
  );
}

/** Small status pill such as "2 days late". */
export function Badge({ label, tone }: { label: string; tone: 'danger' | 'warning' | 'brand' | 'neutral' | 'success' }) {
  const map = {
    danger: { bg: colors.dangerContainer, fg: colors.onDangerContainer },
    warning: { bg: colors.warningContainer, fg: colors.onWarningContainer },
    brand: { bg: colors.brandContainer, fg: colors.onBrandContainer },
    neutral: { bg: colors.surfaceSunken, fg: colors.onSurface },
    success: { bg: colors.successContainer, fg: colors.onSuccessContainer },
  }[tone];
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: map.bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
      <T type="caption" color={map.fg}>
        {label}
      </T>
    </View>
  );
}

/** Round icon tile used in rows (water drop, feed sprout, sun...). */
export function IconTile({ name, tone = 'brand', size = 32 }: { name: Parameters<typeof Icon>[0]['name']; tone?: 'brand' | 'accent' | 'warning'; size?: number }) {
  const map = {
    brand: { bg: colors.brandContainer, fg: colors.onBrandContainer },
    accent: { bg: colors.accentContainer, fg: colors.onAccentContainer },
    warning: { bg: colors.warningContainer, fg: colors.onWarningContainer },
  }[tone];
  const variant = useVariant();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: variant === 'ios' ? size * 0.28 : size / 2,
        backgroundColor: map.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={name} size={size * 0.58} color={map.fg} />
    </View>
  );
}
