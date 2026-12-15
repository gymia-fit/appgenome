import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { useEnv } from '../platform/variant';
import { colors, fonts, metrics } from '../theme/theme';
import { Button, focusRing, IconButton, interaction } from '../ui/controls';
import { Icon, type IconName } from '../ui/Icon';
import { T } from '../ui/T';

export type ScreenAction = {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** iOS shows a text button ("Edit") when given; web shows it as the button text. */
  text?: string;
  primary?: boolean;
};

type Props = {
  title: string;
  subtitle?: string;
  back?: { label: string; onPress: () => void };
  actions?: ScreenAction[];
  fab?: { label: string; icon: IconName; onPress: () => void };
  /** Shown under the title (search field, filters). */
  header?: ReactNode;
  children: ReactNode;
};

/** Maximum content width for the web layout. */
export const WEB_MAX = 1040;

export function useContentWidth(): number {
  const { variant, width } = useEnv();
  if (variant !== 'web') return width;
  return Math.min(width, WEB_MAX) - 2 * webPad(width);
}

export function webPad(width: number) {
  return width < 600 ? 16 : 32;
}

/**
 * The frame of one screen, drawn the way each platform does it:
 * iOS large title with a compact bar that appears on scroll, Android top app bar,
 * web page heading inside a centred column.
 */
export function Screen(props: Props) {
  const { variant } = useEnv();
  if (variant === 'ios') return <IOSScreen {...props} />;
  if (variant === 'android') return <AndroidScreen {...props} />;
  return <WebScreen {...props} />;
}

function IOSScreen({ title, subtitle, back, actions, header, children }: Props) {
  const { insets } = useEnv();
  const [scrolled, setScrolled] = useState(false);
  const large = !back;
  const showBarTitle = scrolled;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View
        style={{
          paddingTop: insets.top,
          backgroundColor: scrolled ? 'rgba(248,252,250,0.94)' : colors.bg,
          borderBottomWidth: scrolled ? 0.5 : 0,
          borderBottomColor: colors.separator,
          zIndex: 2,
        }}
      >
        <View style={{ height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
          <View style={{ flex: 1, alignItems: 'flex-start' }}>
            {back && (
              <Pressable
                onPress={back.onPress}
                accessibilityRole="button"
                accessibilityLabel={`Back to ${back.label}`}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingRight: 8, opacity: pressed ? 0.5 : 1 })}
              >
                <Icon name="chevronLeft" size={28} color={colors.brandText} strokeWidth={2.4} />
                <T type="body" color={colors.brandText} numberOfLines={1} style={{ marginLeft: -3 }}>
                  {back.label}
                </T>
              </Pressable>
            )}
          </View>
          <T
            type="headline"
            numberOfLines={1}
            accessibilityRole="header"
            style={{ flexShrink: 1, maxWidth: '50%', opacity: showBarTitle ? 1 : 0 }}
            accessibilityElementsHidden={!showBarTitle}
          >
            {title}
          </T>
          <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' }}>
            {actions?.map((a) =>
              a.text ? (
                <Pressable
                  key={a.label}
                  onPress={a.onPress}
                  accessibilityRole="button"
                  accessibilityLabel={a.label}
                  style={({ pressed }) => ({ minHeight: 44, minWidth: 44, paddingHorizontal: 8, justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}
                >
                  <T type={a.primary ? 'headline' : 'body'} color={colors.brandText}>
                    {a.text}
                  </T>
                </Pressable>
              ) : (
                <IconButton key={a.label} icon={a.icon} label={a.label} onPress={a.onPress} />
              ),
            )}
          </View>
        </View>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={Platform.OS !== 'web'}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 32 }}
        scrollEventThrottle={16}
        onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 44)}
        keyboardShouldPersistTaps="handled"
      >
        {large && (
          <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
            <T type="largeTitle" accessibilityRole="header">
              {title}
            </T>
            {subtitle && (
              <T type="subhead" muted style={{ marginTop: 2 }}>
                {subtitle}
              </T>
            )}
          </View>
        )}
        {header}
        {children}
      </ScrollView>
    </View>
  );
}

function AndroidScreen({ title, subtitle, back, actions, fab, header, children }: Props) {
  const { insets } = useEnv();
  const [scrolled, setScrolled] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingTop: insets.top, backgroundColor: scrolled ? colors.surfaceContainer : colors.bg, zIndex: 2 }}>
        <View style={{ height: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, gap: 4 }}>
          {back ? (
            <IconButton icon="arrowLeft" label={`Back to ${back.label}`} onPress={back.onPress} />
          ) : (
            <View style={{ width: 12 }} />
          )}
          <T type="title" numberOfLines={1} accessibilityRole="header" style={{ flex: 1 }}>
            {title}
          </T>
          {actions?.map((a) => (
            <IconButton key={a.label} icon={a.icon} label={a.label} onPress={a.onPress} />
          ))}
        </View>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={Platform.OS !== 'web'}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: fab ? 104 : 24 }}
        scrollEventThrottle={16}
        onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 2)}
        keyboardShouldPersistTaps="handled"
      >
        {subtitle && (
          <T type="subhead" muted style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
            {subtitle}
          </T>
        )}
        {header}
        {children}
      </ScrollView>
      {fab && (
        <Pressable
          onPress={fab.onPress}
          accessibilityRole="button"
          accessibilityLabel={fab.label}
          android_ripple={{ color: '#ffffff40' }}
          style={({ pressed }) => ({
            position: 'absolute',
            right: 16,
            bottom: 16,
            height: 56,
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingRight: 20,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            backgroundColor: pressed ? colors.onBrandContainer : colors.brandContainer,
            shadowColor: '#000',
            shadowOpacity: 0.18,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 3 },
            elevation: 3,
          })}
        >
          {({ pressed }) => (
            <>
              <Icon name={fab.icon} size={24} color={pressed ? colors.white : colors.onBrandContainer} />
              <T type="label" color={pressed ? colors.white : colors.onBrandContainer}>
                {fab.label}
              </T>
            </>
          )}
        </Pressable>
      )}
    </View>
  );
}

function WebScreen({ title, subtitle, back, actions, fab, header, children }: Props) {
  const { width } = useEnv();
  const pad = webPad(width);
  const narrow = width < 600;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ alignItems: 'center', paddingBottom: 64 }}>
      <View style={{ width: '100%', maxWidth: WEB_MAX, paddingHorizontal: pad, paddingTop: narrow ? 20 : 36 }}>
        {back && (
          <Pressable
            onPress={back.onPress}
            accessibilityRole="link"
            accessibilityLabel={`Back to ${back.label}`}
            style={(state) => {
              const s = interaction(state);
              return [{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, alignSelf: 'flex-start' }, focusRing(s.focused, 6)];
            }}
          >
            {(state) => (
              <>
                <Icon name="arrowLeft" size={18} color={colors.brandText} />
                <T type="label" color={colors.brandText} style={{ textDecorationLine: interaction(state).hovered ? 'underline' : 'none', fontFamily: fonts.semibold }}>
                  {back.label}
                </T>
              </>
            )}
          </Pressable>
        )}
        <View style={{ flexDirection: narrow ? 'column' : 'row', alignItems: narrow ? 'flex-start' : 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 24 }}>
          <View style={{ flexShrink: 1 }}>
            <T type="largeTitle" accessibilityRole="header">
              {title}
            </T>
            {subtitle && (
              <T type="body" muted style={{ marginTop: 4 }}>
                {subtitle}
              </T>
            )}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {actions?.map((a) => (
              <Button key={a.label} label={a.text ?? a.label} accessibilityLabel={a.label} icon={a.icon} onPress={a.onPress} kind={a.primary ? 'filled' : 'outline'} />
            ))}
            {fab && <Button label={fab.label} icon={fab.icon} onPress={fab.onPress} />}
          </View>
        </View>
        {header}
        {children}
      </View>
    </ScrollView>
  );
}

/** Horizontal padding that matches each platform's screen edges. */
export function useGutter(): number {
  const { variant } = useEnv();
  return variant === 'web' ? 0 : metrics[variant].gutter;
}
