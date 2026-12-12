import type { ReactElement } from 'react';
import { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import type { ArtKind, Colourway } from '../catalog';
import { edge, shade, tint } from './paint';

/**
 * One flat illustration per product kind, drawn in a 200 × 200 box with the
 * object resting around y = 165. Colours come only from the product's
 * colourway (main body, second colour, small detail) and shades of it.
 * The numbers here are drawing geometry, not interface design.
 */

type Paint = { c: Colourway; seed: number };

const tee = ({ c }: Paint) => (
  <G>
    <Path d="M60 50 L84 40 Q100 54 116 40 L140 50 L170 80 L150 100 L138 88 L138 166 L62 166 L62 88 L50 100 L30 80 Z" fill={c.main} />
    <Path d="M62 88 L62 166 L78 166 L78 92 Z" fill={shade(c.main, 0.06)} />
    <Path d="M84 40 Q100 56 116 40" stroke={c.accent} strokeWidth={6} fill="none" strokeLinecap="round" />
    <Path d="M30 80 L50 100" stroke={c.accent} strokeWidth={5} strokeLinecap="round" />
    <Path d="M170 80 L150 100" stroke={c.accent} strokeWidth={5} strokeLinecap="round" />
    <Rect x={112} y={72} width={14} height={10} rx={2} fill={c.detail} />
    <Path d="M70 128 Q100 124 130 132" stroke={edge(c.main)} strokeWidth={2} fill="none" strokeLinecap="round" />
  </G>
);

const hoodie = ({ c }: Paint) => (
  <G>
    <Path d="M58 62 L80 50 L120 50 L142 62 L172 124 L154 132 L140 102 L140 168 L60 168 L60 102 L46 132 L28 124 Z" fill={c.main} />
    <Path d="M78 52 Q100 18 122 52 Q100 70 78 52 Z" fill={c.accent} />
    <Path d="M86 52 Q100 34 114 52" stroke={shade(c.accent, 0.25)} strokeWidth={4} fill="none" />
    <Path d="M74 128 L126 128 L134 158 L66 158 Z" fill={shade(c.main, 0.1)} />
    <Line x1={93} y1={60} x2={91} y2={90} stroke={c.detail} strokeWidth={3} strokeLinecap="round" />
    <Line x1={107} y1={60} x2={109} y2={90} stroke={c.detail} strokeWidth={3} strokeLinecap="round" />
    <Rect x={60} y={160} width={80} height={10} rx={3} fill={c.accent} />
    <Path d="M28 124 L46 132" stroke={c.accent} strokeWidth={7} strokeLinecap="round" />
    <Path d="M172 124 L154 132" stroke={c.accent} strokeWidth={7} strokeLinecap="round" />
  </G>
);

const cap = ({ c }: Paint) => (
  <G>
    <Path d="M46 122 Q48 62 100 58 Q152 62 154 122 Z" fill={c.main} />
    <Path d="M100 58 Q92 90 96 122" stroke={edge(c.main)} strokeWidth={2.5} fill="none" />
    <Path d="M100 58 Q70 80 68 122" stroke={edge(c.main)} strokeWidth={2.5} fill="none" />
    <Path d="M100 58 Q130 80 130 122" stroke={edge(c.main)} strokeWidth={2.5} fill="none" />
    <Path d="M40 122 Q100 108 176 124 Q184 142 156 144 Q100 134 46 136 Q32 132 40 122 Z" fill={c.accent} />
    <Path d="M46 136 Q100 128 156 144" stroke={shade(c.accent, 0.2)} strokeWidth={3} fill="none" />
    <Circle cx={100} cy={58} r={6} fill={c.accent} />
    <Circle cx={78} cy={84} r={2.5} fill={c.detail} />
    <Circle cx={122} cy={84} r={2.5} fill={c.detail} />
  </G>
);

const beanie = ({ c }: Paint) => (
  <G>
    <Path d="M52 128 Q52 64 100 58 Q148 64 148 128 Z" fill={c.main} />
    {[66, 80, 94, 108, 122, 136].map((x) => (
      <Path key={x} d={`M${x} 124 Q${x + (x - 100) * 0.12} 90 ${100 + (x - 100) * 0.5} 66`} stroke={shade(c.main, 0.12)} strokeWidth={2.5} fill="none" />
    ))}
    <Rect x={46} y={118} width={108} height={38} rx={10} fill={c.accent} />
    {[58, 70, 82, 94, 106, 118, 130, 142].map((x) => (
      <Line key={x} x1={x} y1={124} x2={x} y2={150} stroke={shade(c.accent, 0.18)} strokeWidth={3} strokeLinecap="round" />
    ))}
    <Circle cx={100} cy={50} r={17} fill={c.detail} />
    <Circle cx={94} cy={45} r={5} fill={tint(c.detail, 0.4)} />
  </G>
);

const sole = (c: Colourway) => tint(c.main, 0.85);

const sneaker = ({ c }: Paint) => (
  <G>
    <Path d="M26 138 L174 138 Q178 156 160 158 L40 158 Q24 156 26 138 Z" fill={sole(c)} />
    <Line x1={30} y1={148} x2={172} y2={148} stroke={shade(sole(c), 0.12)} strokeWidth={2} />
    <Path d="M32 140 Q34 112 60 106 L96 94 Q110 88 120 100 L150 112 Q172 118 172 140 Z" fill={c.main} />
    <Path d="M32 140 Q34 120 54 114 L68 140 Z" fill={c.accent} />
    <Path d="M150 112 Q172 118 172 140 L156 140 Q158 124 150 112 Z" fill={c.detail} />
    <Ellipse cx={112} cy={126} rx={24} ry={7} fill={c.accent} />
    {[0, 1, 2, 3].map((i) => (
      <Line key={i} x1={86 + i * 7} y1={100 + i * 3} x2={98 + i * 7} y2={112 + i * 2} stroke={edge(c.main)} strokeWidth={3} strokeLinecap="round" />
    ))}
    <Path d="M118 100 Q126 96 134 104" stroke={shade(c.main, 0.3)} strokeWidth={4} fill="none" strokeLinecap="round" />
  </G>
);

const hightop = ({ c }: Paint) => (
  <G>
    <Path d="M34 140 L170 140 Q174 160 156 162 L44 162 Q30 160 34 140 Z" fill={sole(c)} />
    <Line x1={36} y1={150} x2={168} y2={150} stroke={c.main} strokeWidth={3} />
    <Path d="M40 142 Q40 118 62 110 L96 100 L100 50 Q118 44 136 50 L140 110 Q166 118 166 142 Z" fill={c.main} />
    <Path d="M40 142 Q40 124 58 118 L70 142 Z" fill={sole(c)} />
    {[0, 1, 2, 3, 4].map((i) => (
      <G key={i}>
        <Line x1={104} y1={58 + i * 9} x2={130} y2={64 + i * 9} stroke={c.detail} strokeWidth={3} strokeLinecap="round" />
        <Line x1={104} y1={64 + i * 9} x2={130} y2={58 + i * 9} stroke={c.detail} strokeWidth={3} strokeLinecap="round" />
      </G>
    ))}
    <Circle cx={146} cy={84} r={9} fill={c.detail} />
    <Circle cx={146} cy={84} r={4} fill={c.accent} />
  </G>
);

const runner = ({ c }: Paint) => (
  <G>
    <Path d="M24 136 L176 136 L172 154 Q100 162 30 154 Z" fill={c.accent} />
    {[36, 56, 76, 96, 116, 136, 156].map((x) => (
      <Rect key={x} x={x} y={154} width={10} height={6} rx={2} fill={shade(c.accent, 0.3)} />
    ))}
    <Path d="M34 138 Q32 106 64 98 L98 86 Q116 82 126 96 L158 106 Q178 114 174 138 Z" fill={c.main} />
    <Path d="M60 128 L110 98" stroke={c.detail} strokeWidth={5} strokeLinecap="round" />
    <Path d="M80 132 L126 106" stroke={c.detail} strokeWidth={5} strokeLinecap="round" />
    <Path d="M156 106 Q176 114 174 138 L160 138 Q164 118 156 106 Z" fill={c.accent} />
    <Path d="M124 96 Q132 90 140 100" stroke={shade(c.main, 0.35)} strokeWidth={4} fill="none" strokeLinecap="round" />
  </G>
);

const tote = ({ c }: Paint) => (
  <G>
    <Path d="M74 82 Q74 30 100 30 Q126 30 126 82" stroke={c.accent} strokeWidth={8} fill="none" strokeLinecap="round" />
    <Path d="M66 82 Q66 40 92 38" stroke={shade(c.accent, 0.2)} strokeWidth={6} fill="none" strokeLinecap="round" />
    <Path d="M48 80 L152 80 L162 168 L38 168 Z" fill={c.main} />
    <Rect x={48} y={80} width={104} height={12} fill={shade(c.main, 0.1)} />
    <Path d="M58 168 L62 92" stroke={edge(c.main)} strokeWidth={2} />
    <Rect x={88} y={118} width={24} height={14} rx={3} fill={c.detail} />
  </G>
);

const backpack = ({ c }: Paint) => (
  <G>
    <Path d="M86 52 Q100 30 114 52" stroke={c.accent} strokeWidth={7} fill="none" strokeLinecap="round" />
    <Rect x={50} y={50} width={100} height={122} rx={32} fill={c.main} />
    <Path d="M62 70 Q100 58 138 70" stroke={edge(c.main)} strokeWidth={3} fill="none" strokeLinecap="round" />
    <Rect x={64} y={106} width={72} height={52} rx={16} fill={c.accent} />
    <Line x1={72} y1={118} x2={128} y2={118} stroke={shade(c.accent, 0.3)} strokeWidth={3} strokeLinecap="round" />
    <Rect x={118} y={114} width={8} height={12} rx={2} fill={c.detail} />
    <Rect x={44} y={92} width={10} height={44} rx={5} fill={shade(c.main, 0.2)} />
    <Rect x={146} y={92} width={10} height={44} rx={5} fill={shade(c.main, 0.2)} />
  </G>
);

const crossbody = ({ c }: Paint) => (
  <G>
    <Path d="M66 104 Q100 6 134 104" stroke={c.accent} strokeWidth={6} fill="none" strokeLinecap="round" />
    <Rect x={54} y={98} width={92} height={70} rx={20} fill={c.main} />
    <Path d="M54 118 Q54 98 74 98 L126 98 Q146 98 146 118 L146 130 Q100 150 54 130 Z" fill={shade(c.main, 0.12)} />
    <Path d="M58 132 Q100 150 142 132" stroke={edge(c.main)} strokeWidth={2} fill="none" />
    <Circle cx={100} cy={140} r={7} fill={c.detail} />
    <Circle cx={100} cy={140} r={3} fill={shade(c.detail, 0.3)} />
  </G>
);

const mug = ({ c, seed }: Paint) => (
  <G>
    <Path d="M130 94 Q164 92 162 120 Q160 146 130 142" stroke={c.main} strokeWidth={12} fill="none" strokeLinecap="round" />
    <Path d="M130 94 Q164 92 162 120 Q160 146 130 142" stroke={shade(c.main, 0.1)} strokeWidth={3} fill="none" />
    <Rect x={52} y={72} width={82} height={94} rx={16} fill={c.main} />
    <Path d="M52 92 L134 92 L134 84 Q134 72 122 72 L64 72 Q52 72 52 84 Z" fill={c.accent} />
    <Ellipse cx={93} cy={74} rx={41} ry={7} fill={shade(c.main, 0.2)} />
    <Ellipse cx={93} cy={74} rx={34} ry={4} fill={shade(c.detail, 0.1)} />
    {Array.from({ length: 9 }, (_, i) => (
      <Circle key={i} cx={60 + ((seed >>> i) % 68)} cy={100 + ((seed >>> (i + 3)) % 58)} r={1.6} fill={c.detail} />
    ))}
    <Path d="M80 58 Q74 48 82 40 Q90 32 84 22" stroke={tint(c.detail, 0.5)} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.6} />
    <Path d="M104 58 Q98 48 106 40 Q114 32 108 22" stroke={tint(c.detail, 0.5)} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.6} />
  </G>
);

const lamp = ({ c }: Paint) => (
  <G>
    <Path d="M100 98 L160 98 L190 170 L72 170 Z" fill={c.detail} opacity={0.35} />
    <Ellipse cx={74} cy={166} rx={34} ry={8} fill={c.main} />
    <Path d="M74 164 L74 112 Q74 60 126 58" stroke={c.main} strokeWidth={6} fill="none" strokeLinecap="round" />
    <Path d="M104 56 L152 56 L166 98 L94 98 Z" fill={c.accent} />
    <Path d="M104 56 L114 56 L104 98 L94 98 Z" fill={tint(c.accent, 0.25)} />
    <Ellipse cx={130} cy={98} rx={14} ry={5} fill={c.detail} />
    <Circle cx={74} cy={158} r={4} fill={shade(c.main, 0.3)} />
  </G>
);

const chair = ({ c }: Paint) => (
  <G>
    <Line x1={58} y1={132} x2={48} y2={170} stroke={c.detail} strokeWidth={7} strokeLinecap="round" />
    <Line x1={146} y1={132} x2={156} y2={170} stroke={c.detail} strokeWidth={7} strokeLinecap="round" />
    <Line x1={76} y1={132} x2={80} y2={162} stroke={shade(c.detail, 0.25)} strokeWidth={6} strokeLinecap="round" />
    <Line x1={128} y1={132} x2={124} y2={162} stroke={shade(c.detail, 0.25)} strokeWidth={6} strokeLinecap="round" />
    <Path d="M54 106 Q48 46 100 42 Q152 46 148 106 Z" fill={c.accent} />
    <Path d="M66 100 Q64 60 100 56" stroke={tint(c.accent, 0.18)} strokeWidth={4} fill="none" strokeLinecap="round" />
    <Path d="M42 120 Q42 102 60 102 L144 102 Q162 102 162 120 L158 136 L46 136 Z" fill={c.main} />
    <Path d="M50 116 Q100 110 154 116" stroke={edge(c.main)} strokeWidth={3} fill="none" strokeLinecap="round" />
  </G>
);

const leaf = (x: number, y: number, angle: number, size: number, fill: string, vein: string, key: string) => (
  <G key={key} transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}>
    <Path d="M0 0 Q16 -20 0 -46 Q-16 -20 0 0 Z" fill={fill} />
    <Path d="M0 -2 L0 -40" stroke={vein} strokeWidth={1.6} />
  </G>
);

const plant = ({ c }: Paint) => (
  <G>
    <Path d="M100 124 Q98 90 102 50" stroke={c.detail} strokeWidth={4} fill="none" strokeLinecap="round" />
    {leaf(100, 112, -58, 0.9, c.main, c.detail, 'a')}
    {leaf(101, 104, 52, 0.95, shade(c.main, 0.12), c.detail, 'b')}
    {leaf(101, 86, -36, 1, c.main, c.detail, 'c')}
    {leaf(102, 78, 38, 0.9, shade(c.main, 0.18), c.detail, 'd')}
    {leaf(102, 58, -10, 0.85, tint(c.main, 0.12), c.detail, 'e')}
    {leaf(103, 62, 22, 0.7, c.main, c.detail, 'f')}
    <Path d="M70 126 L130 126 L122 170 L78 170 Z" fill={c.accent} />
    <Rect x={64} y={118} width={72} height={14} rx={4} fill={shade(c.accent, 0.12)} />
    <Path d="M80 134 L84 166" stroke={edge(c.accent)} strokeWidth={2} />
  </G>
);

/** Warm light for the candle flame: a property of fire, the same for every brand. */
const FLAME = { outer: 'gold', inner: 'white' } as const;

const candle = ({ c }: Paint) => (
  <G>
    <Ellipse cx={100} cy={50} rx={8} ry={14} fill={FLAME.outer} opacity={0.9} />
    <Ellipse cx={100} cy={54} rx={3.5} ry={7} fill={FLAME.inner} />
    <Line x1={100} y1={62} x2={100} y2={76} stroke={c.detail} strokeWidth={2.5} />
    <Rect x={60} y={74} width={80} height={94} rx={12} fill={c.main} />
    <Rect x={60} y={74} width={80} height={14} rx={6} fill={shade(c.main, 0.15)} />
    <Rect x={70} y={108} width={60} height={38} rx={3} fill={c.accent} />
    <Line x1={80} y1={120} x2={120} y2={120} stroke={c.detail} strokeWidth={3} strokeLinecap="round" />
    <Line x1={86} y1={130} x2={114} y2={130} stroke={c.detail} strokeWidth={2} strokeLinecap="round" opacity={0.6} />
    <Rect x={66} y={80} width={6} height={80} rx={3} fill={tint(c.main, 0.3)} opacity={0.7} />
  </G>
);

const vase = ({ c }: Paint) => (
  <G>
    <Path d="M70 64 L70 40" stroke={c.detail} strokeWidth={2.5} strokeLinecap="round" />
    <Circle cx={70} cy={36} r={7} fill={c.detail} />
    <Path d="M118 104 Q124 70 140 56" stroke={c.detail} strokeWidth={2.5} fill="none" strokeLinecap="round" />
    <Circle cx={141} cy={54} r={5} fill={tint(c.detail, 0.25)} />
    <Path d="M62 64 L78 64 L78 90 Q94 104 92 136 Q90 166 70 168 Q50 166 48 136 Q46 104 62 90 Z" fill={c.main} />
    <Path d="M106 110 L130 110 L130 118 Q152 128 150 148 Q148 170 118 170 Q88 170 86 148 Q84 128 106 118 Z" fill={c.accent} />
    <Path d="M56 120 Q58 100 66 94" stroke={tint(c.main, 0.25)} strokeWidth={3} fill="none" strokeLinecap="round" />
    <Path d="M96 140 Q98 128 108 124" stroke={edge(c.accent)} strokeWidth={3} fill="none" strokeLinecap="round" />
  </G>
);

const cushion = ({ c }: Paint) => (
  <G>
    <Path d="M40 62 Q100 50 160 62 Q172 112 160 160 Q100 172 40 160 Q28 112 40 62 Z" fill={c.main} />
    <Path d="M40 62 Q100 50 160 62 Q172 112 160 160 Q100 172 40 160 Q28 112 40 62 Z" stroke={c.accent} strokeWidth={4} fill="none" />
    <Path d="M52 74 Q100 66 148 74 Q156 112 148 148 Q100 156 52 148 Q44 112 52 74 Z" stroke={c.detail} strokeWidth={2} strokeDasharray="5 5" fill="none" />
    <Path d="M60 84 Q86 104 98 108" stroke={edge(c.main)} strokeWidth={2.5} fill="none" strokeLinecap="round" />
    <Path d="M140 140 Q118 122 104 116" stroke={edge(c.main)} strokeWidth={2.5} fill="none" strokeLinecap="round" />
    <Circle cx={100} cy={112} r={6} fill={c.accent} />
  </G>
);

const kettle = ({ c }: Paint) => (
  <G>
    <Path d="M68 152 Q38 152 40 114 Q42 90 24 82" stroke={c.main} strokeWidth={7} fill="none" strokeLinecap="round" />
    <Path d="M134 100 Q168 104 160 150" stroke={c.accent} strokeWidth={9} fill="none" strokeLinecap="round" />
    <Path d="M62 168 L66 102 Q70 80 100 78 Q130 80 134 102 L138 168 Z" fill={c.main} />
    <Rect x={60} y={156} width={80} height={12} rx={3} fill={c.accent} />
    <Ellipse cx={100} cy={80} rx={28} ry={7} fill={shade(c.main, 0.18)} />
    <Circle cx={100} cy={70} r={7} fill={c.detail} />
    <Path d="M76 150 L78 104 Q80 92 90 88" stroke={tint(c.main, 0.22)} strokeWidth={4} fill="none" strokeLinecap="round" />
  </G>
);

const headphones = ({ c }: Paint) => (
  <G>
    <Path d="M50 112 Q50 36 100 36 Q150 36 150 112" stroke={c.main} strokeWidth={12} fill="none" strokeLinecap="round" />
    <Path d="M60 96 Q62 50 100 48 Q138 50 140 96" stroke={c.accent} strokeWidth={4} fill="none" strokeLinecap="round" />
    <Rect x={30} y={98} width={40} height={60} rx={18} fill={c.main} />
    <Rect x={62} y={104} width={14} height={48} rx={7} fill={c.accent} />
    <Rect x={130} y={98} width={40} height={60} rx={18} fill={c.main} />
    <Rect x={124} y={104} width={14} height={48} rx={7} fill={c.accent} />
    <Circle cx={50} cy={128} r={6} fill={c.detail} />
    <Circle cx={150} cy={128} r={6} fill={c.detail} />
  </G>
);

const watch = ({ c }: Paint) => (
  <G>
    <Rect x={82} y={24} width={36} height={52} rx={6} fill={c.main} />
    <Rect x={82} y={124} width={36} height={52} rx={6} fill={c.main} />
    {[140, 150, 160].map((y) => (
      <Circle key={y} cx={100} cy={y} r={2.5} fill={shade(c.main, 0.35)} />
    ))}
    <Rect x={134} y={94} width={10} height={12} rx={2} fill={shade(c.accent, 0.4)} />
    <Circle cx={100} cy={100} r={38} fill={shade(c.accent, 0.45)} />
    <Circle cx={100} cy={100} r={31} fill={c.accent} />
    {Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      const r1 = i % 3 === 0 ? 22 : 25;
      return <Line key={i} x1={100 + Math.sin(a) * r1} y1={100 - Math.cos(a) * r1} x2={100 + Math.sin(a) * 28} y2={100 - Math.cos(a) * 28} stroke={shade(c.accent, 0.6)} strokeWidth={i % 3 === 0 ? 3 : 1.5} strokeLinecap="round" />;
    })}
    <Line x1={100} y1={100} x2={112} y2={88} stroke={shade(c.accent, 0.7)} strokeWidth={4} strokeLinecap="round" />
    <Line x1={100} y1={100} x2={96} y2={76} stroke={shade(c.accent, 0.7)} strokeWidth={3} strokeLinecap="round" />
    <Line x1={100} y1={100} x2={80} y2={112} stroke={c.detail} strokeWidth={1.8} strokeLinecap="round" />
    <Circle cx={100} cy={100} r={3} fill={c.detail} />
  </G>
);

const speaker = ({ c }: Paint) => (
  <G>
    <Path d="M52 82 Q30 82 30 104 Q30 124 52 124" stroke={c.accent} strokeWidth={6} fill="none" strokeLinecap="round" />
    <Rect x={48} y={60} width={104} height={104} rx={30} fill={c.main} />
    <Rect x={60} y={72} width={80} height={60} rx={18} fill={c.accent} />
    {Array.from({ length: 4 }, (_, r) =>
      Array.from({ length: 6 }, (_, k) => <Circle key={`${r}-${k}`} cx={72 + k * 11} cy={84 + r * 12} r={2.4} fill={shade(c.accent, 0.3)} />),
    )}
    <Circle cx={84} cy={148} r={4} fill={c.detail} />
    <Circle cx={100} cy={148} r={4} fill={c.detail} />
    <Circle cx={116} cy={148} r={4} fill={c.detail} />
  </G>
);

const bottle = ({ c }: Paint) => (
  <G>
    <Path d="M90 28 Q100 10 110 28" stroke={c.accent} strokeWidth={5} fill="none" strokeLinecap="round" />
    <Rect x={80} y={26} width={40} height={22} rx={7} fill={c.accent} />
    <Rect x={86} y={46} width={28} height={14} fill={shade(c.accent, 0.2)} />
    <Rect x={70} y={56} width={60} height={114} rx={22} fill={c.main} />
    <Rect x={70} y={104} width={60} height={14} fill={c.detail} />
    <Rect x={78} y={66} width={7} height={92} rx={3.5} fill={tint(c.main, 0.3)} opacity={0.8} />
  </G>
);

const sunglasses = ({ c }: Paint) => (
  <G>
    <Path d="M44 98 L20 88" stroke={c.main} strokeWidth={6} strokeLinecap="round" />
    <Path d="M156 98 L180 88" stroke={c.main} strokeWidth={6} strokeLinecap="round" />
    <Path d="M92 98 Q100 88 108 98" stroke={c.main} strokeWidth={6} fill="none" strokeLinecap="round" />
    <Circle cx={68} cy={106} r={26} fill={c.accent} stroke={c.main} strokeWidth={8} />
    <Circle cx={132} cy={106} r={26} fill={c.accent} stroke={c.main} strokeWidth={8} />
    <Path d="M54 98 Q60 88 72 86" stroke={tint(c.accent, 0.5)} strokeWidth={4} fill="none" strokeLinecap="round" />
    <Path d="M118 98 Q124 88 136 86" stroke={tint(c.accent, 0.5)} strokeWidth={4} fill="none" strokeLinecap="round" />
    <Circle cx={44} cy={98} r={3} fill={c.detail} />
    <Circle cx={156} cy={98} r={3} fill={c.detail} />
  </G>
);

const bud = (x: number, flip: number, c: Colourway, key: string) => (
  <G key={key} transform={`translate(${x} 62) scale(${flip} 1)`}>
    <Rect x={-5} y={6} width={10} height={34} rx={5} fill={c.main} />
    <Circle cx={0} cy={0} r={15} fill={c.main} />
    <Ellipse cx={-9} cy={-2} rx={7} ry={9} fill={c.accent} />
    <Circle cx={4} cy={-4} r={3} fill={c.detail} />
  </G>
);

const earbuds = ({ c }: Paint) => (
  <G>
    {bud(78, 1, c, 'l')}
    {bud(122, -1, c, 'r')}
    <Rect x={52} y={108} width={96} height={64} rx={30} fill={c.main} />
    <Line x1={56} y1={128} x2={144} y2={128} stroke={shade(c.main, 0.18)} strokeWidth={2.5} />
    <Circle cx={100} cy={148} r={3.5} fill={c.detail} />
    <Rect x={64} y={114} width={40} height={6} rx={3} fill={tint(c.main, 0.3)} />
  </G>
);

const DRAW: Record<ArtKind, (p: Paint) => ReactElement> = {
  tee,
  hoodie,
  cap,
  beanie,
  sneaker,
  hightop,
  runner,
  tote,
  backpack,
  crossbody,
  mug,
  lamp,
  chair,
  plant,
  candle,
  vase,
  cushion,
  kettle,
  headphones,
  watch,
  speaker,
  bottle,
  sunglasses,
  earbuds,
};

/** The product itself, in its colourway, to place inside any <Svg> (gallery, card, hero). */
export const ArtObject = ({ kind, colour, seed = 0 }: { kind: ArtKind; colour: Colourway; seed?: number }) => DRAW[kind]({ c: colour, seed });
