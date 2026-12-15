import { Pressable, View } from 'react-native';
import { useEnv } from '../platform/variant';
import { colors, fonts } from '../theme/theme';
import { focusRing, interaction } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import { T } from '../ui/T';
import { TABS, type Tab } from './nav';

type Props = { tab: Tab; onSelect: (tab: Tab) => void; badges?: Partial<Record<Tab, number>> };

/** iOS tab bar: icon over a 10pt label, translucent bar with a hairline. */
export function IOSTabBar({ tab, onSelect, badges }: Props) {
  const { insets } = useEnv();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        paddingBottom: insets.bottom,
        backgroundColor: 'rgba(250,253,251,0.96)',
        borderTopWidth: 0.5,
        borderTopColor: colors.separator,
      }}
    >
      {TABS.map((t) => {
        const selected = t.key === tab;
        const badge = badges?.[t.key];
        return (
          <Pressable
            key={t.key}
            onPress={() => onSelect(t.key)}
            accessibilityRole="tab"
            accessibilityLabel={badge ? `${t.label}, ${badge} due` : t.label}
            accessibilityState={{ selected }}
            style={{ flex: 1, height: 49, alignItems: 'center', justifyContent: 'center', paddingTop: 4 }}
          >
            <View>
              <Icon name={t.icon} size={25} color={selected ? colors.brand : colors.onSurfaceMuted} strokeWidth={selected ? 2.2 : 1.8} filled={selected} />
              {!!badge && (
                <View style={{ position: 'absolute', top: -3, right: -10, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                  <T style={{ fontFamily: fonts.semibold, fontSize: 12, lineHeight: 14, color: colors.white }}>{badge}</T>
                </View>
              )}
            </View>
            <T style={{ fontFamily: fonts.medium, fontSize: 10, lineHeight: 12, marginTop: 3, color: selected ? colors.brand : colors.onSurfaceMuted }}>{t.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Material 3 navigation bar: 80dp, pill indicator behind the active icon. */
export function AndroidNavBar({ tab, onSelect, badges }: Props) {
  const { insets } = useEnv();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: colors.surfaceContainer, paddingBottom: insets.bottom }}>
      {TABS.map((t) => {
        const selected = t.key === tab;
        const badge = badges?.[t.key];
        return (
          <Pressable
            key={t.key}
            onPress={() => onSelect(t.key)}
            accessibilityRole="tab"
            accessibilityLabel={badge ? `${t.label}, ${badge} due` : t.label}
            accessibilityState={{ selected }}
            android_ripple={{ color: colors.brandTint, borderless: true, radius: 40 }}
            style={{ flex: 1, height: 80, alignItems: 'center', justifyContent: 'center', gap: 4 }}
          >
            <View style={{ width: 64, height: 32, borderRadius: 16, backgroundColor: selected ? colors.brandContainer : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={t.icon} size={24} color={selected ? colors.onBrandContainer : colors.onSurfaceMuted} filled={selected} />
              {!!badge && (
                <View style={{ position: 'absolute', top: 0, left: 36, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                  <T style={{ fontFamily: fonts.medium, fontSize: 11, lineHeight: 14, color: colors.white }}>{badge}</T>
                </View>
              )}
            </View>
            <T style={{ fontFamily: selected ? fonts.semibold : fonts.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0.5, color: selected ? colors.onSurface : colors.onSurfaceMuted }}>{t.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Web site header: logo, then navigation links; links wrap below the logo on narrow screens. */
export function WebHeader({ tab, onSelect, badges }: Props) {
  const { width } = useEnv();
  const narrow = width < 640;
  const links = (
    <View role="navigation" accessibilityLabel="Main" style={{ flexDirection: 'row', gap: narrow ? 0 : 4 }}>
      {TABS.map((t) => {
        const selected = t.key === tab;
        const badge = badges?.[t.key];
        return (
          <Pressable
            key={t.key}
            onPress={() => onSelect(t.key)}
            accessibilityRole="link"
            accessibilityLabel={badge ? `${t.label}, ${badge} due` : t.label}
            accessibilityState={{ selected }}
            aria-current={selected ? 'page' : undefined}
            style={(state) => {
              const s = interaction(state);
              return [
                {
                  flex: narrow ? 1 : undefined,
                  minHeight: 44,
                  paddingHorizontal: narrow ? 4 : 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                  gap: 6,
                  borderRadius: narrow ? 0 : 8,
                  backgroundColor: s.hovered && !selected ? colors.surfaceSunken : selected && !narrow ? colors.brandTint : 'transparent',
                  borderBottomWidth: narrow ? 3 : 0,
                  borderBottomColor: selected ? colors.brand : 'transparent',
                },
                focusRing(s.focused, 8),
              ];
            }}
          >
            <T type="label" color={selected ? colors.onBrandContainer : colors.onSurface} style={{ fontFamily: selected ? fonts.semibold : fonts.medium }}>
              {t.label}
            </T>
            {!!badge && (
              <View style={{ minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
                <T style={{ fontFamily: fonts.semibold, fontSize: 12, lineHeight: 14, color: colors.white }}>{badge}</T>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
  return (
    <View role="banner" style={{ backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.outline }}>
      <View style={{ width: '100%', maxWidth: 1040, alignSelf: 'center', paddingHorizontal: narrow ? 16 : 32, height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable
          onPress={() => onSelect('today')}
          accessibilityRole="link"
          accessibilityLabel="Fern home"
          style={(state) => [{ minHeight: 44, justifyContent: 'center' }, focusRing(interaction(state).focused, 8)]}
        >
          <Logo size={26} />
        </Pressable>
        {!narrow && links}
      </View>
      {narrow && links}
    </View>
  );
}
