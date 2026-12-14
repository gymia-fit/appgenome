import { BookOpen, ImagePlus, Plane } from 'lucide-react-native';
import { View } from 'react-native';
import { Icon, useTheme, type IconSource, type Theme } from '../../src/ui';
import type { ListColor, ListIcon, Priority } from './model';

/**
 * Everything visual the library does not name for a todo app, still read
 * from the brand: list colours as theme roles, list glyphs, and the few
 * layout sizes with no token (see GAPS.md).
 */

/** A list colour role, as this brand paints it. */
export const listColor = (theme: Theme, c: ListColor): string =>
  ({
    accent: theme.colors.brandText,
    series1: theme.series[1],
    series2: theme.series[2],
    success: theme.colors.success,
    danger: theme.colors.danger,
    muted: theme.colors.onSurfaceMuted,
  })[c];

export const priorityColor = (theme: Theme, p: Priority): string =>
  p === 'high' ? theme.colors.danger : p === 'medium' ? theme.colors.brandText : theme.colors.onSurfaceMuted;

/**
 * Sizes the tokens do not name. Each is built from the nearest token, so it
 * still follows the brand's density (GAPS.md 6). The app column's width is the
 * library's now (`frame="phone"`, `theme.ui.layout.phone`).
 */
export const layoutOf = (theme: Theme) => ({
  /** The scrollable prompt box. */
  promptHeight: theme.ui.chart.md + theme.ui.chart.md,
  /** Drop zone and illustrations. */
  art: theme.ui.orb.core,
  dropZone: theme.ui.ring.lg,
});

/** Each list's glyph: a built-in name, or a lucide icon the library draws in the brand's style. */
export const LIST_GLYPHS: Readonly<Record<ListIcon, IconSource>> = {
  inbox: 'inbox',
  list: 'list',
  home: 'home',
  work: 'work',
  cart: 'cart',
  heart: 'heart',
  book: BookOpen,
  star: 'star',
  plane: Plane,
};

/** "Add an image": the drop zone's glyph. */
export const ADD_IMAGE: IconSource = ImagePlus;

/** A list's leading tile: its glyph in its colour on the quiet surface, shaped like the brand's icon tiles. */
export const ListTile = ({ icon, color }: { icon: ListIcon; color: ListColor }) => {
  const theme = useTheme();
  return (
    <View
      style={{
        width: theme.ui.leading,
        height: theme.ui.leading,
        borderRadius: theme.shape.tile,
        backgroundColor: theme.colors.surfaceSunken,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={LIST_GLYPHS[icon]} size="md" color={listColor(theme, color)} />
    </View>
  );
};
