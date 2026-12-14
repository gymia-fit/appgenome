import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { Button, Txt, useTheme } from '../../../src/ui';
import { hashOf, productById, type Product } from '../catalog';
import { ArtObject } from './objects';

/**
 * Home's hero: the store's lead line in its own column on the left, three of
 * its products drawn on a stage in a column on the right, so the drawing never
 * sits under the words. Background, stage and text are theme colours; the
 * products keep their own colourways. The picture is drawn, so the library's
 * PhotoHero (which needs an image source) is not used.
 */
export const HeroBanner = ({ eyebrow, title, body, products, cta, onPress }: { eyebrow: string; title: string; body: string; products: readonly string[]; cta: string; onPress: () => void }) => {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const picks = products.map(productById).filter((p): p is Product => !!p);
  const [a, b, c] = picks;
  const { brandContainer, surface, brand, onSurface } = theme.colors;
  return (
    <View
      // The design check counts it as a hero block (rule stacked-banners).
      {...{ dataSet: { agBlock: 'hero' } }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        borderRadius: theme.shape.surface,
        overflow: 'hidden',
        backgroundColor: brandContainer,
        minHeight: width > 0 ? width / theme.ui.heroAspect.wide : undefined,
        flexDirection: 'row',
      }}
    >
      <View style={{ flex: 1, padding: theme.ui.space.inset, gap: theme.ui.space.inline, justifyContent: 'center' }}>
        <Txt variant="label" color={theme.colors.brandText}>{eyebrow}</Txt>
        <Txt variant="title">{title}</Txt>
        <Txt variant="caption" color={theme.colors.onSurface}>{body}</Txt>
        <Button label={cta} onPress={onPress} style={{ alignSelf: 'flex-start', marginTop: theme.ui.space.tight }} />
      </View>
      <View accessible accessibilityRole="image" accessibilityLabel={picks.map((p) => p.name).join(', ')} style={{ width: '42%', alignSelf: 'stretch' }}>
        {/* Only the stage part of the drawing, fitted to its column: nothing reaches into the text. */}
        <Svg width="100%" height="100%" viewBox="170 0 190 200" preserveAspectRatio="xMidYMax meet">
          <Path d="M214 200 L214 92 Q214 18 284 18 Q354 18 354 92 L354 200 Z" fill={surface} />
          <Circle cx={196} cy={40} r={14} fill={brand} opacity={0.35} />
          <Circle cx={344} cy={176} r={30} fill={brand} opacity={0.18} />
          <Ellipse cx={278} cy={186} rx={92} ry={8} fill={onSurface} opacity={0.1} />
          {a ? (
            <G transform="translate(206 8) scale(0.8)">
              <ArtObject kind={a.kind} colour={a.colours[0]!} seed={hashOf(a.id)} />
            </G>
          ) : null}
          {b ? (
            <G transform="translate(176 100) scale(0.48)">
              <ArtObject kind={b.kind} colour={b.colours[1] ?? b.colours[0]!} seed={hashOf(b.id)} />
            </G>
          ) : null}
          {c ? (
            <G transform="translate(282 104) scale(0.46)">
              <ArtObject kind={c.kind} colour={c.colours[2] ?? c.colours[0]!} seed={hashOf(c.id)} />
            </G>
          ) : null}
        </Svg>
      </View>
    </View>
  );
};
