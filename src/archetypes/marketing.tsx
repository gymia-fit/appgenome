import { ScrollView, View, useWindowDimensions, type TextStyle } from 'react-native';
import { MARKETING_WIDE, type MarketingAction, type MarketingFacts, type MarketingSection, type MarketingSpec, type MarketingText } from '../engine/marketing';
import { RuleScope } from '../runtime/rule-scope';
import { useTheme } from '../runtime/theme';
import { Brandmark } from './nav/shared';
import { Accordion } from './ui/controls';
import { Icon } from './ui/kit';
import { Button, Card, Txt } from './ui/primitives';

/**
 * The marketing surface of an app (engine/marketing.ts): the same brand, its
 * own story. Every section's layout, the order, the type sizes and the one
 * primary action come from the engine; the page only lays them out with the
 * library's own parts and reports which action was pressed.
 */

type Props = { page: MarketingSpec; facts: MarketingFacts; onAction: (id: string) => unknown };

const sizeOf = (t: MarketingText): TextStyle => ({ fontSize: t.size, lineHeight: t.lineHeight });

const Actions = ({ actions, onAction }: { actions: readonly MarketingAction[]; onAction: Props['onAction'] }) => {
  const theme = useTheme();
  if (actions.length === 0) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.ui.space.inline }}>
      {actions.map((a) => (
        <Button key={a.id} label={a.label} action={a.id} emphasis={a.rank} tone="brand" onPress={() => onAction(a.id)} />
      ))}
    </View>
  );
};

const Section = ({ section, facts, page, wide, onAction }: { section: MarketingSection; facts: MarketingFacts; page: MarketingSpec; wide: boolean; onAction: Props['onAction'] }) => {
  const theme = useTheme();
  const t = wide ? page.type.wide : page.type.narrow;
  const { space, layout } = theme.ui;
  const column = { width: '100%' as const, maxWidth: layout.maxContent, alignSelf: 'center' as const, paddingHorizontal: space.gutter };
  const heading = (text: string) => (
    <Txt variant="title" style={sizeOf(t.headline)}>
      {text}
    </Txt>
  );

  if (section.id === 'hero') {
    const poster = section.variant === 'poster';
    const centered = section.variant === 'centered';
    // A poster sits on the brand's container tone, so the brand-filled call to action still stands out on it.
    const ink = poster ? theme.colors.onBrandContainer : undefined;
    const words = (
      <View style={{ flex: 1, gap: space.stack, alignItems: centered ? 'center' : 'flex-start' }}>
        <View {...({ role: 'heading', 'aria-level': 1 } as object)}>
          <Txt variant="display" color={ink} style={[sizeOf(t.display), centered ? { textAlign: 'center' } : null]}>
            {facts.promise}
          </Txt>
        </View>
        {facts.lead ? (
          <Txt color={ink} muted={!poster} style={[sizeOf(t.lead), { maxWidth: layout.readable }, centered ? { textAlign: 'center' } : null]}>
            {facts.lead}
          </Txt>
        ) : null}
        <Actions actions={section.actions} onAction={onAction} />
      </View>
    );
    return (
      <View style={{ backgroundColor: poster ? theme.colors.brandContainer : theme.colors.bg, paddingVertical: space.section * 2 }}>
        <View style={[column, { flexDirection: wide && section.variant === 'split' ? 'row' : 'column', gap: space.section, alignItems: 'center' }]}>
          {words}
          {section.variant === 'split' ? (
            <View style={{ flex: wide ? 1 : undefined, width: '100%', alignItems: 'center', justifyContent: 'center', padding: space.section, borderRadius: theme.shape.surface, backgroundColor: theme.colors.brandContainer }}>
              <Brandmark name={facts.name} />
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  if (section.id === 'proof') {
    const numbers = section.variant === 'numbers';
    return (
      <View style={[column, { gap: space.stack }]}>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: space.stack }}>
          {numbers
            ? (facts.proof?.numbers ?? []).map((n) => (
                <View key={n.label} style={{ flex: 1, gap: space.tight }}>
                  <Txt variant="number" color={theme.colors.brandText} style={sizeOf(t.headline)}>
                    {n.value}
                  </Txt>
                  <Txt muted style={sizeOf(t.body)}>
                    {n.label}
                  </Txt>
                </View>
              ))
            : (facts.proof?.quotes ?? []).map((q) => (
                <Card key={q.by} style={{ flex: 1 }}>
                  <Txt style={sizeOf(t.lead)}>“{q.text}”</Txt>
                  <Txt variant="caption" muted>
                    {q.by}
                  </Txt>
                </Card>
              ))}
        </View>
      </View>
    );
  }

  if (section.id === 'features') {
    const grid = section.variant === 'grid';
    return (
      <View style={[column, { gap: space.section }]}>
        {heading(`What you get with ${facts.name}`)}
        <View style={{ flexDirection: grid && wide ? 'row' : 'column', flexWrap: 'wrap', gap: space.stack }}>
          {page.features.map((f) => (
            <View key={f.title} style={{ flexDirection: 'row', gap: space.inline, flexBasis: grid && wide ? '30%' : undefined, flexGrow: 1, alignItems: 'flex-start' }}>
              <Icon name="check" color={theme.colors.brandText} />
              <View style={{ flex: 1, gap: space.tight }}>
                <Txt variant="title" style={sizeOf(t.title)}>
                  {f.title}
                </Txt>
                {f.body ? (
                  <Txt muted style={[sizeOf(t.body), { maxWidth: layout.readable }]}>
                    {f.body}
                  </Txt>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (section.id === 'pricing') {
    return (
      <View style={[column, { gap: space.section }]}>
        {heading('Plans')}
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: space.stack }}>
          {(facts.plans ?? []).map((p) => (
            <Card key={p.id} style={{ flex: 1 }}>
              <Txt variant="label">{p.name}</Txt>
              <Txt variant="number" style={sizeOf(t.headline)}>
                {p.price}
                {p.period ? <Txt muted>{` / ${p.period}`}</Txt> : null}
              </Txt>
              {p.points.map((point) => (
                <View key={point} style={{ flexDirection: 'row', gap: space.inline, alignItems: 'center' }}>
                  <Icon name="check" size="md" color={theme.colors.brandText} />
                  <Txt style={sizeOf(t.body)}>{point}</Txt>
                </View>
              ))}
            </Card>
          ))}
        </View>
        <Actions actions={section.actions} onAction={onAction} />
      </View>
    );
  }

  if (section.id === 'faq') {
    return (
      <View style={[column, { gap: space.section }]}>
        {heading('Questions')}
        {/* One or two short answers read faster shown than folded (rule use-accordion-count). */}
        {(facts.faq?.length ?? 0) >= 3 ? (
          <Accordion items={(facts.faq ?? []).map((f) => ({ title: f.q, body: f.a }))} />
        ) : (
          (facts.faq ?? []).map((f) => (
            <View key={f.q} style={{ gap: space.inline }}>
              <Txt variant="title">{f.q}</Txt>
              <Txt variant="body" muted>{f.a}</Txt>
            </View>
          ))
        )}
      </View>
    );
  }

  // closing: ask once more, in a band of the brand colour or quietly.
  const band = section.variant === 'band';
  return (
    <View style={{ backgroundColor: band ? theme.colors.brandContainer : theme.colors.surfaceSunken, paddingVertical: space.section * 2 }}>
      <View style={[column, { gap: space.stack, alignItems: 'center' }]}>
        <Txt variant="title" color={band ? theme.colors.onBrandContainer : undefined} style={[sizeOf(t.headline), { textAlign: 'center' }]}>
          {facts.promise}
        </Txt>
        <Actions actions={section.actions} onAction={onAction} />
      </View>
    </View>
  );
};

/** A marketing page for the brand: pass the engine's `marketingSpec(spec, facts)` and the same facts. */
export const MarketingPage = ({ page, facts, onAction }: Props) => {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= MARKETING_WIDE;
  return (
    // The surface has its own display scale (marketingType caps it at 72 px and rule readable-body checks it), past the app's 48 px cap.
    <RuleScope rules={{ 'max-text-size': 'off' }} reason="marketing display scale (engine/marketing.ts marketingType)">
      <ScrollView style={{ flex: 1, backgroundColor: theme.colors.bg }} contentContainerStyle={{ gap: theme.ui.space.section * 2, paddingBottom: theme.ui.space.section * 2 }}>
        {page.sections.map((s) => (
          <Section key={s.id} section={s} facts={facts} page={page} wide={wide} onAction={onAction} />
        ))}
      </ScrollView>
    </RuleScope>
  );
};
