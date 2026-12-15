import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../runtime/theme';
import { Pressy } from './kit';
import { Selectable } from './motion';
import { Txt } from './primitives';

export type SideNavItem = { id: string; label: string };
export type SideNavGroup = { title: string; items: readonly SideNavItem[] };

/**
 * A side menu of grouped links, the kind docs sites and dashboards have. Genes:
 * indicator (how the current page stands out: a filled or tinted pill, a bar on
 * its left edge, a dot before it, a short bar under it, or bold text alone),
 * header (group titles in small capitals, as titles, or quiet) and rail (a
 * hairline between the menu and the page, or none). Rules keep it in the same
 * selection language as the tabs and its titles like the section labels.
 */
export const SideNav = ({ groups, value, onChange, label }: { groups: readonly SideNavGroup[]; value: string; onChange: (id: string) => void; label: string }) => {
  const theme = useTheme();
  const g = theme.genes['side-nav'] ?? {};
  const indicator = g.indicator ?? 'tonal';
  const header = g.header ?? 'caps';
  const sp = theme.ui.space;
  const line = theme.ui.track.line;
  const filled = indicator === 'pill' || indicator === 'tonal';
  return (
    <View
      role="navigation"
      aria-label={label}
      testID="ag-side-nav"
      style={{
        gap: sp.gutter,
        paddingRight: sp.stack,
        borderRightWidth: g.rail === 'line' ? StyleSheet.hairlineWidth : 0,
        borderRightColor: theme.colors.outline,
      }}
    >
      {groups.map((group) => (
        <View key={group.title} style={{ gap: sp.tight }}>
          <View style={{ paddingHorizontal: filled || indicator === 'bar' ? sp.stack : 0, paddingBottom: sp.tight }}>
            {header === 'caps' ? (
              <Txt variant="micro" color={theme.colors.brandText} style={{ textTransform: 'uppercase', fontWeight: theme.ui.weight.bold }}>{group.title}</Txt>
            ) : header === 'title' ? (
              <Txt variant="headline">{group.title}</Txt>
            ) : (
              <Txt variant="caption" color={theme.colors.onSurfaceMuted}>{group.title}</Txt>
            )}
          </View>
          {group.items.map((it) => {
            const on = it.id === value;
            const ink = on ? (indicator === 'pill' ? theme.colors.onBrand : indicator === 'bold' ? theme.colors.onSurface : theme.colors.brandText) : theme.colors.onSurfaceMuted;
            return (
              <Pressy key={it.id} onPress={() => onChange(it.id)} accessibilityRole="link" accessibilityLabel={it.label} accessibilityState={{ selected: on }}>
                <Selectable on={on}>
                  <View
                    style={{
                      minHeight: theme.ui.hit,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: sp.inline,
                      paddingHorizontal: filled || indicator === 'bar' ? sp.stack : 0,
                      borderRadius: filled ? theme.shape.chip : 0,
                      backgroundColor: on ? (indicator === 'pill' ? theme.colors.brand : indicator === 'tonal' ? theme.colors.brandContainer : 'transparent') : 'transparent',
                      borderLeftWidth: indicator === 'bar' ? line : 0,
                      borderLeftColor: on ? theme.colors.brand : theme.colors.outline,
                    }}
                  >
                    {indicator === 'dot' ? (
                      <View style={{ width: theme.ui.track.thin, height: theme.ui.track.thin, borderRadius: theme.ui.track.thin / 2, backgroundColor: on ? theme.colors.brand : 'transparent' }} />
                    ) : null}
                    <View style={{ gap: sp.hairline }}>
                      <Txt variant="body" color={ink} style={{ fontWeight: on ? theme.ui.weight.bold : theme.ui.weight.medium }}>{it.label}</Txt>
                      {indicator === 'sub' ? <View style={{ width: theme.ui.icon.lg, height: line, borderRadius: line / 2, backgroundColor: on ? theme.colors.brand : 'transparent' }} /> : null}
                    </View>
                  </View>
                </Selectable>
              </Pressy>
            );
          })}
        </View>
      ))}
    </View>
  );
};
