import { useRef, useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { EnvProvider } from '../platform/variant';
import { brandInfo, colors, fonts } from '../theme/theme';
import { Button, focusRing, interaction } from '../ui/controls';
import { Icon, type IconName } from '../ui/Icon';
import { Logo, LogoMark } from '../ui/Logo';
import { T } from '../ui/T';
import { PhoneShot } from './PhoneShot';
import { StoreBadges } from './StoreBadges';

const FEATURES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'droplet', title: 'Today, at a glance', body: 'One list of the plants that need water or feed today, overdue ones first. Tick each one off as you go.' },
  { icon: 'calendar', title: 'Your week, planned', body: 'See what is due on each of the next seven days, so a busy Thursday never catches you out.' },
  { icon: 'leaf', title: 'A schedule for every plant', body: 'Water every few days, feed every few weeks, with the amount each plant likes. Fern works out the dates.' },
  { icon: 'clock', title: 'Care history', body: 'Every watering and feed is logged with the date and amount, so “did I water this?” has an answer.' },
  { icon: 'home', title: 'Organised by room', body: 'Search your collection and filter it by room: living room, bathroom, the windowsill in the kitchen.' },
  { icon: 'bell', title: 'One gentle reminder', body: 'Pick the time that suits your morning. Fern sends one daily nudge, never a stream of alerts.' },
];

const STEPS = [
  { title: 'Add your plants', body: 'Name, species, room, light, and how often it likes water and feed. About thirty seconds each.' },
  { title: 'Open Today', body: 'Fern shows what is due and what is overdue, and how many plants are on schedule.' },
  { title: 'Tap when it is done', body: 'Log a watering or feed in one tap. The next dates move on by themselves.' },
];

const FAQ = [
  { q: 'How does Fern know when to water?', a: 'You set how often each plant needs water (in days) and feed (in weeks). Fern counts from the last time you logged it, so if you water early or late, the schedule follows what you actually did.' },
  { q: 'Is Fern on iPhone and Android?', a: 'Yes. Fern is on the App Store and Google Play, and each version follows the look and controls of its platform. There is also a web version.' },
  { q: 'Can I use fluid ounces instead of millilitres?', a: 'Yes. Choose ml or fl oz in Settings and every amount in the app switches over, including your care history.' },
  { q: 'What if I miss a watering?', a: 'The plant moves to the Overdue list on Today with how many days late it is. Log it when you get to it and the schedule picks up from there.' },
  { q: 'How much does Fern cost?', a: 'Fern is free to download and use for your whole collection.' },
  { q: 'Where is my data kept?', a: 'Your plants and care history stay on your device. Fern does not need an account.' },
];

export function LandingPage() {
  const { width, height } = useWindowDimensions();
  return (
    <EnvProvider value={{ variant: 'web', width, height, insets: { top: 0, bottom: 0 } }}>
      <Landing width={width} />
    </EnvProvider>
  );
}

function Landing({ width }: { width: number }) {
  const scroll = useRef<ScrollView>(null);
  const anchors = useRef<Record<string, number>>({});
  const wide = width >= 960;
  const mid = width >= 640;
  const pad = wide ? 48 : mid ? 32 : 20;
  const max = 1160;

  const mark = (key: string) => (e: LayoutChangeEvent) => {
    anchors.current[key] = e.nativeEvent.layout.y;
  };
  const go = (key: string) => scroll.current?.scrollTo({ y: Math.max(0, (anchors.current[key] ?? 0) - 72), animated: true });

  const container = { width: '100%' as const, maxWidth: max, alignSelf: 'center' as const, paddingHorizontal: pad };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Header */}
      <View role="banner" style={{ backgroundColor: 'rgba(242,249,245,0.96)', borderBottomWidth: 1, borderBottomColor: colors.outline, zIndex: 5 }}>
        <View style={[container, { height: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
          <Logo size={26} />
          <View role="navigation" accessibilityLabel="Page sections" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {mid &&
              [
                ['features', 'Features'],
                ['how', 'How it works'],
                ['faq', 'FAQ'],
              ].map(([k, label]) => <NavLink key={k} label={label} onPress={() => go(k)} />)}
            <Button label={mid ? 'Get the app' : 'Get Fern'} onPress={() => go('download')} />
          </View>
        </View>
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }}>
        {/* Hero */}
        <View style={{ overflow: 'hidden' }}>
          <View style={[container, { flexDirection: wide ? 'row' : 'column', alignItems: 'center', gap: wide ? 48 : 40, paddingTop: wide ? 72 : 40, paddingBottom: wide ? 56 : 0 }]}>
            <View style={{ flex: wide ? 1 : undefined, gap: 20, alignItems: wide ? 'flex-start' : 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.brandContainer, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                <Icon name="leaf" size={16} color={colors.onBrandContainer} />
                <T type="label" color={colors.onBrandContainer} style={{ fontFamily: fonts.semibold }}>
                  Houseplant care for iPhone, Android and the web
                </T>
              </View>
              <T
                accessibilityRole="header"
                style={{ fontFamily: fonts.display, fontSize: wide ? 72 : mid ? 56 : 42, lineHeight: wide ? 76 : mid ? 60 : 46, letterSpacing: wide ? -2 : -1, color: colors.onSurface, textAlign: wide ? 'left' : 'center' }}
              >
                {brandInfo.tagline}
              </T>
              <T style={{ fontFamily: fonts.body, fontSize: wide ? 20 : 18, lineHeight: wide ? 30 : 27, color: colors.onSurfaceMuted, maxWidth: 540, textAlign: wide ? 'left' : 'center' }}>
                Fern tells you which plants need water or feed today, remembers every watering, and plans your week. Nothing wilts, nothing drowns, and you stop guessing.
              </T>
              <View nativeID="download-hero">
                <StoreBadges size="lg" center={!wide} />
              </View>
              <T type="subhead" muted center={!wide}>
                Free · No account needed · ml or fl oz
              </T>
            </View>
            <HeroPhones width={width} wide={wide} />
          </View>
        </View>

        {/* Features */}
        <View onLayout={mark('features')} style={{ backgroundColor: colors.surface, paddingVertical: wide ? 96 : 64 }}>
          <View style={container}>
            <SectionHeading eyebrow="Features" title="Everything a plant shelf needs, nothing it doesn't" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20, marginTop: 40 }}>
              {FEATURES.map((f) => {
                const cols = wide ? 3 : mid ? 2 : 1;
                const w = (Math.min(width, max) - pad * 2 - 20 * (cols - 1)) / cols;
                return (
                  <View key={f.title} style={{ width: w, padding: 24, borderRadius: 16, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.outline, gap: 10 }}>
                    <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.brandContainer, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name={f.icon} size={22} color={colors.onBrandContainer} />
                    </View>
                    <T type="title" accessibilityRole="header">
                      {f.title}
                    </T>
                    <T type="body" muted>
                      {f.body}
                    </T>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* How it works */}
        <View onLayout={mark('how')} style={{ paddingVertical: wide ? 96 : 64 }}>
          <View style={[container, { flexDirection: wide ? 'row' : 'column', gap: 48, alignItems: 'center' }]}>
            {wide && (
              <View style={{ width: 340, alignItems: 'center' }}>
                <PhoneShot variant="android" width={300} initial={{ tab: 'plants', plantId: 'p1' }} />
              </View>
            )}
            <View style={{ flex: wide ? 1 : undefined, alignSelf: 'stretch' }}>
              <SectionHeading eyebrow="How it works" title="Three steps, then it runs itself" align="left" />
              <View style={{ marginTop: 32, gap: 28 }}>
                {STEPS.map((s, i) => (
                  <View key={s.title} style={{ flexDirection: 'row', gap: 20 }}>
                    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' }}>
                      <T style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: colors.white }}>{String(i + 1)}</T>
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <T type="title" accessibilityRole="header">
                        {s.title}
                      </T>
                      <T type="body" muted>
                        {s.body}
                      </T>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* FAQ */}
        <View onLayout={mark('faq')} style={{ backgroundColor: colors.surface, paddingVertical: wide ? 96 : 64 }}>
          <View style={[container, { maxWidth: 820 }]}>
            <SectionHeading eyebrow="FAQ" title="Questions, answered" />
            <View style={{ marginTop: 32, borderTopWidth: 1, borderTopColor: colors.outline }}>
              {FAQ.map((f) => (
                <FaqItem key={f.q} q={f.q} a={f.a} />
              ))}
            </View>
          </View>
        </View>

        {/* Download */}
        <View onLayout={mark('download')} style={{ paddingVertical: wide ? 80 : 56, paddingHorizontal: pad }}>
          <View style={{ maxWidth: max - pad * 2, width: '100%', alignSelf: 'center', backgroundColor: colors.brand, borderRadius: 28, padding: wide ? 64 : 32, alignItems: 'center', gap: 20, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', right: -60, bottom: -80, opacity: 0.18 }}>
              <LogoMark size={360} />
            </View>
            <LogoMark size={64} />
            <T accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: wide ? 48 : 34, lineHeight: wide ? 54 : 40, color: colors.white, textAlign: 'center', letterSpacing: -1 }}>
              Give every plant its moment
            </T>
            <T style={{ fontFamily: fonts.body, fontSize: 18, lineHeight: 27, color: colors.brandContainer, textAlign: 'center', maxWidth: 520 }}>
              Download Fern for free and set up your first room in a couple of minutes.
            </T>
            <StoreBadges size="lg" center />
          </View>
        </View>

        {/* Footer */}
        <View role="contentinfo" style={{ borderTopWidth: 1, borderTopColor: colors.outline }}>
          <View style={[container, { paddingVertical: 32, flexDirection: mid ? 'row' : 'column', gap: 16, alignItems: 'center', justifyContent: 'space-between' }]}>
            <Logo size={22} />
            <T type="footnote" muted>
              {`© 2026 ${brandInfo.name}. ${brandInfo.tagline}`}
            </T>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function HeroPhones({ width, wide }: { width: number; wide: boolean }) {
  const main = wide ? 320 : Math.min(300, width * 0.62);
  const back = main * 0.86;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Fern on iPhone showing today's plants to water and feed, and on Android showing the plant list"
      style={{ width: main + back * 0.55, height: main * 2.15, marginBottom: wide ? 0 : -main * 0.55 }}
    >
      <View style={{ position: 'absolute', right: 0, top: main * 0.18 }}>
        <PhoneShot variant="android" width={back} initial={{ tab: 'plants' }} />
      </View>
      <View style={{ position: 'absolute', left: 0, top: 0 }}>
        <PhoneShot variant="ios" width={main} initial={{ tab: 'today' }} />
      </View>
    </View>
  );
}

function SectionHeading({ eyebrow, title, align = 'center' }: { eyebrow: string; title: string; align?: 'center' | 'left' }) {
  const { width } = useWindowDimensions();
  const center = align === 'center';
  return (
    <View style={{ gap: 10, alignItems: center ? 'center' : 'flex-start' }}>
      <T type="overline" color={colors.brandText}>
        {eyebrow}
      </T>
      <T accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: width >= 960 ? 44 : 32, lineHeight: width >= 960 ? 50 : 38, letterSpacing: -0.8, color: colors.onSurface, textAlign: center ? 'center' : 'left', maxWidth: 720 }}>
        {title}
      </T>
    </View>
  );
}

function NavLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={label}
      style={(s) => {
        const st = interaction(s);
        return [{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 8, backgroundColor: st.hovered ? colors.surfaceSunken : 'transparent' }, focusRing(st.focused, 8)];
      }}
    >
      <T type="label" style={{ fontFamily: fonts.medium }}>
        {label}
      </T>
    </Pressable>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: colors.outline }}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={q}
        accessibilityState={{ expanded: open }}
        style={(s) => {
          const st = interaction(s);
          return [{ minHeight: 64, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: st.hovered ? colors.bg : 'transparent' }, focusRing(st.focused, 8)];
        }}
      >
        <T type="headline" style={{ flex: 1, fontSize: 18, lineHeight: 26 }}>
          {q}
        </T>
        <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
          <Icon name="chevronDown" size={22} color={colors.brandText} />
        </View>
      </Pressable>
      {open && (
        <T type="body" muted style={{ paddingBottom: 20, paddingRight: 40 }}>
          {a}
        </T>
      )}
    </View>
  );
}
