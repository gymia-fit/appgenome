import { memo, useId } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../../../src/ui';
import { hashOf, type Product } from '../catalog';
import { colourOf } from '../store';
import { ArtObject } from './objects';

/** How many gallery views every product has. */
export const VIEW_COUNT = 3;

const VIEW_NAMES = ['front', 'close-up', 'side'] as const;

/**
 * A product picture, drawn: the product in its colourway on a backdrop made of
 * theme colours, so it sits in every brand. `view` 0 is the packshot, 1 a
 * close-up, 2 the product turned on a shelf. Same product and view, same
 * picture: the backdrop's shape comes from the product id.
 */
export const ProductArt = memo(
  ({ product, colourId, view = 0, radius, style }: { product: Product; colourId?: string; view?: number; radius?: number; style?: StyleProp<ViewStyle> }) => {
    const theme = useTheme();
    const colour = colourOf(product, colourId ?? product.colours[0]!.id);
    const seed = hashOf(product.id);
    const gid = `glow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
    const v = ((view % VIEW_COUNT) + VIEW_COUNT) % VIEW_COUNT;
    const { surfaceSunken, brandContainer, surface, onSurface, bg } = theme.colors;
    // Backdrop shape per product: a disc, an arch or a soft blob.
    const shape = seed % 3;
    // The close-up looks at a different part of each product.
    const focusX = 80 + (seed % 40);
    const focusY = 84 + ((seed >>> 4) % 30);
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${product.name} in ${colour.name}, ${VIEW_NAMES[v]} view`}
        style={[{ width: '100%', aspectRatio: 1, borderRadius: radius ?? theme.shape.surface, overflow: 'hidden', backgroundColor: v === 1 ? brandContainer : surfaceSunken }, style]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id={gid} cx="50%" cy="42%" r="60%">
              <Stop offset="0" stopColor={surface} stopOpacity={0.9} />
              <Stop offset="1" stopColor={surface} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          {v === 0 ? (
            <G>
              {shape === 0 ? <Circle cx={100} cy={100} r={74} fill={brandContainer} /> : null}
              {shape === 1 ? <Path d="M36 190 L36 96 Q36 30 100 30 Q164 30 164 96 L164 190 Z" fill={brandContainer} /> : null}
              {shape === 2 ? <Path d="M40 120 Q20 60 80 40 Q140 18 168 70 Q190 128 140 160 Q80 192 50 160 Q42 146 40 120 Z" fill={brandContainer} /> : null}
              <Rect x={0} y={0} width={200} height={200} fill={`url(#${gid})`} />
              <Ellipse cx={100} cy={174} rx={62} ry={7} fill={onSurface} opacity={0.1} />
              <ArtObject kind={product.kind} colour={colour} seed={seed} />
            </G>
          ) : null}
          {v === 1 ? (
            <G>
              <Circle cx={170} cy={30} r={56} fill={surfaceSunken} opacity={0.7} />
              <Circle cx={24} cy={182} r={40} fill={bg} opacity={0.5} />
              <G transform={`translate(100 100) scale(1.7) translate(${-focusX} ${-focusY})`}>
                <ArtObject kind={product.kind} colour={colour} seed={seed} />
              </G>
            </G>
          ) : null}
          {v === 2 ? (
            <G>
              <Rect x={0} y={150} width={200} height={50} fill={brandContainer} />
              <Rect x={0} y={148} width={200} height={4} fill={onSurface} opacity={0.08} />
              {Array.from({ length: 5 }, (_, r) =>
                Array.from({ length: 8 }, (_, k) => (
                  <Circle key={`${r}-${k}`} cx={14 + k * 25 + (r % 2) * 12} cy={16 + r * 24} r={1.6} fill={onSurface} opacity={0.12} />
                )),
              )}
              <Ellipse cx={100} cy={160} rx={52} ry={6} fill={onSurface} opacity={0.12} />
              <G transform="translate(100 104) scale(-0.84 0.84) translate(-100 -100)">
                <ArtObject kind={product.kind} colour={colour} seed={seed} />
              </G>
            </G>
          ) : null}
        </Svg>
      </View>
    );
  },
);
ProductArt.displayName = 'ProductArt';
