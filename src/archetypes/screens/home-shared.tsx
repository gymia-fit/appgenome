import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import type { useHomeModel } from '../../domain/fitness/models';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Card, Row, Txt } from '../ui/primitives';
import { Icon, IconTile } from '../ui/kit';

/**
 * Blocks every home archetype can host, added from the gym-app research:
 * an entry pass (11/21 gym apps), gym announcements (the feed is the
 * engagement feature with the strongest published retention link) and a
 * gym challenge (franchise HIIT / CrossFit staple). Each archetype styles
 * them through the theme, so they still look like that app.
 */

type HomeModel = Extract<ReturnType<typeof useHomeModel>, { ready: true }>;

/** Deterministic module grid for a code: three finder squares + hashed modules. Not a real QR symbology. */
const PassGrid = ({ code, size, fg, bg }: { code: string; size: number; fg: string; bg: string }) => {
  const n = 21;
  const cell = size / n;
  let seed = [...code].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const bit = () => {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0;
    return (seed & 1) === 1;
  };
  const finder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  const finderOn = (x: number, y: number) => {
    const fx = x >= n - 7 ? x - (n - 7) : x;
    const fy = y >= n - 7 ? y - (n - 7) : y;
    const ring = Math.max(Math.abs(fx - 3), Math.abs(fy - 3));
    return ring !== 2;
  };
  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const on = finder(x, y) ? finderOn(x, y) : bit();
      if (on) cells.push({ x, y });
    }
  }
  return (
    <Svg width={size} height={size} accessibilityLabel={`Entry code ${code}`}>
      <Rect x={0} y={0} width={size} height={size} fill={bg} />
      {cells.map(({ x, y }) => (
        <Rect key={`${x}-${y}`} x={x * cell} y={y * cell} width={cell + 0.2} height={cell + 0.2} fill={fg} />
      ))}
    </Svg>
  );
};

const CheckinPass = ({ m }: { m: HomeModel }) => {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  // Collapsed it is one tap target; open it shows a large, high-contrast code (dark on white scans best).
  return (
    <Card onPress={() => setOpen((o) => !o)} accessibilityLabel={open ? 'Hide entry pass' : 'Show entry pass'}>
      <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <IconTile icon="pass" />
        <View style={{ gap: theme.ui.space.hairline, flex: 1 }}>
          <Txt variant="headline">{open ? 'Show this at the desk' : 'Entry pass'}</Txt>
          <Txt variant="caption">{open ? `${m.pass.name} · works offline` : 'Tap to check in · works offline'}</Txt>
        </View>
        <Icon name="next" size="md" color={theme.colors.textMuted} />
      </Row>
      {open ? (
        <View style={{ alignItems: 'center', gap: theme.ui.space.inline }}>
          <View style={{ padding: theme.ui.space.stack, backgroundColor: theme.ui.media.codeBg, borderRadius: Math.min(theme.shape.surface, theme.ui.space.stack) }}>
            <PassGrid code={m.pass.code} size={theme.ui.qr} fg={theme.ui.media.codeFg} bg={theme.ui.media.codeBg} />
          </View>
          <Txt variant="number" style={{ letterSpacing: theme.ui.codeTracking }}>{m.pass.code}</Txt>
        </View>
      ) : null}
    </Card>
  );
};

export const SharedHomeBlock = ({ id, m }: { id: string; m: HomeModel }) => {
  const theme = useTheme();
  const nav = useNav();
  switch (id) {
    case 'checkin-pass':
      return <CheckinPass m={m} />;
    case 'announcement':
      return m.announcement ? (
        <Card tone="soft">
          <Row gap="inline">
            <Icon name="news" size="sm" color={theme.colors.accentText} />
            <Txt variant="caption" color={theme.colors.accentText} style={{ fontWeight: theme.ui.weight.bold }}>From the gym · {m.announcement.from}</Txt>
          </Row>
          <Txt variant="title">{m.announcement.title}</Txt>
          <Txt muted>{m.announcement.body}</Txt>
        </Card>
      ) : null;
    case 'challenge-card': {
      const c = m.challenge;
      if (!c) return null;
      const share = c.target === 0 ? 0 : c.done / c.target;
      return (
        <Pressable onPress={() => nav.go('community')} accessibilityRole="button" accessibilityLabel={`${c.title}, ${c.done} of ${c.target}`}>
          <Card>
            <Row gap="stack">
              <IconTile icon="challenge" />
              <View style={{ flex: 1, gap: theme.ui.space.hairline }}>
                <Txt variant="headline" numberOfLines={2}>{c.title}</Txt>
                <Txt variant="caption">{c.participants} in · {c.daysLeft} days left</Txt>
              </View>
            </Row>
            <View style={{ height: theme.ui.track.thick, borderRadius: theme.ui.track.thick / 2, backgroundColor: theme.colors.surfaceAlt, overflow: 'hidden' }}>
              <View style={{ width: `${Math.round(share * 100)}%`, height: '100%', backgroundColor: theme.colors.accent }} />
            </View>
            <Txt muted>{c.done} of {c.target} sessions{c.done >= c.target ? ' · done' : ''}</Txt>
          </Card>
        </Pressable>
      );
    }
    default:
      return null;
  }
};
