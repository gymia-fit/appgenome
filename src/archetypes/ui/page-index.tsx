import { useState, type ReactNode } from 'react';
import { Platform, ScrollView, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useTheme } from '../../runtime/theme';
import { useStrings } from '../../runtime/strings';
import { Sheet } from './controls';
import { Icon, IconButton } from './kit';
import { useMeasuredWidth } from './measure';
import { Card, Chip, Row, Tap, Txt } from './primitives';
import { SideNav, type SideNavGroup } from './sidenav';

/**
 * On the web the side columns stay in view while the page scrolls (CSS sticky, which
 * react-native-web passes through but React Native's types do not name). Native has no
 * page scroll beside a column, so they just sit at the top.
 */
const STICKY = (Platform.OS === 'web' ? { position: 'sticky', top: 0 } : {}) as unknown as ViewStyle;

export type PageSection = { id: string; label: string };
export type PageLink = { id: string; label: string };

/**
 * An index page: the pages of a documentation, a handbook or a settings area,
 * one of them open, with the sections of the open page and a way on to the
 * next one (shadcn's docs, Apple's and Android's developer sites). Wide: the
 * index runs down the side and, with room, "On this page" down the other side.
 * Narrow, by gene: a menu button over the page that opens the index in a sheet
 * (drawer), the open page's group as a row of chips with the whole index one
 * tap away (chips), or the index after the page (stacked). Genes also pick how
 * "On this page" shows (a column on the side, folded at the top, or not at all)
 * and how the pager looks (cards or links). The index itself is SideNav, so it
 * keeps the side menu's look.
 */
export const PageIndex = ({
  groups,
  value,
  onChange,
  label,
  title,
  sections = [],
  onSection,
  prev,
  next,
  children,
}: {
  groups: readonly SideNavGroup[];
  value: string;
  onChange: (id: string) => void;
  /** What the index is ("Documentation"): names the menu and its landmark. */
  label: string;
  /** The open page's title, shown in the narrow menu bar. Defaults to the open item's label. */
  title?: string;
  /** The open page's sections, for "On this page". */
  sections?: readonly PageSection[];
  onSection?: (id: string) => void;
  prev?: PageLink;
  next?: PageLink;
  children: ReactNode;
}) => {
  const theme = useTheme();
  const strings = useStrings();
  const g = theme.genes['page-index'] ?? {};
  const sp = theme.ui.space;
  const [width, onLayout] = useMeasuredWidth();
  const { height: screenH } = useWindowDimensions();
  const [menu, setMenu] = useState(false);
  const [folded, setFolded] = useState(true);
  const side = theme.ui.layout.column * 2;
  const readable = theme.ui.layout.readable;
  const hasSide = width >= side + sp.section + readable;
  const toc = sections.length > 1 && onSection ? (g.toc ?? 'aside') : 'none';
  const hasAside = hasSide && toc === 'aside' && width >= 2 * (side + sp.section) + readable;
  const narrow = g.narrow ?? 'drawer';
  const current = groups.flatMap((gr) => gr.items).find((it) => it.id === value);
  const pick = (id: string) => {
    setMenu(false);
    onChange(id);
  };

  const index = <SideNav label={label} value={value} onChange={pick} groups={groups} />;

  const sectionLinks = (
    <View style={{ gap: sp.hairline }}>
      {sections.map((s) => (
        <Tap key={s.id} label={s.label} role="link" align="flex-start" onPress={() => onSection?.(s.id)}>
          <View style={{ minHeight: theme.ui.hit, justifyContent: 'center' }}>
            <Txt variant="caption" muted>{s.label}</Txt>
          </View>
        </Tap>
      ))}
    </View>
  );

  // "On this page" at the top of the page: folded, one tap opens it (the aside column needs room).
  const tocTop =
    toc !== 'none' && !hasAside ? (
      <View style={{ gap: sp.tight }}>
        <Tap label={strings.onThisPage} expanded={!folded} align="flex-start" onPress={() => setFolded((f) => !f)}>
          <Row style={{ minHeight: theme.ui.hit, gap: sp.inline }}>
            <Txt variant="label">{strings.onThisPage}</Txt>
            {/* The accordion's chevron, turned while open. */}
            <View style={{ transform: [{ rotate: folded ? '0deg' : '180deg' }] }}>
              <Icon name="expand" size="sm" color={theme.colors.onSurfaceMuted} />
            </View>
          </Row>
        </Tap>
        {folded ? null : sectionLinks}
      </View>
    ) : null;

  const pager =
    prev || next ? (
      <Row style={{ justifyContent: 'space-between', gap: sp.stack, alignItems: 'stretch' }}>
        {[prev, next].map((link, i) => {
          const word = i === 0 ? strings.previous : strings.next;
          if (!link) return <View key={word} style={{ flex: 1 }} />;
          const end = i === 1;
          return g.pager === 'links' ? (
            <Tap key={word} label={`${word}: ${link.label}`} role="link" onPress={() => onChange(link.id)}>
              <Row style={{ minHeight: theme.ui.hit, gap: sp.tight }}>
                {end ? null : <Icon name="back" size="sm" color={theme.colors.brandText} />}
                <Txt variant="label" color={theme.colors.brandText}>{link.label}</Txt>
                {end ? <Icon name="next" size="sm" color={theme.colors.brandText} /> : null}
              </Row>
            </Tap>
          ) : (
            <Card key={word} style={{ flex: 1 }} onPress={() => onChange(link.id)} accessibilityLabel={`${word}: ${link.label}`}>
              <View style={{ alignItems: end ? 'flex-end' : 'flex-start', gap: sp.hairline }}>
                <Txt variant="caption" muted>{word}</Txt>
                <Txt variant="label" color={theme.colors.brandText}>{link.label}</Txt>
              </View>
            </Card>
          );
        })}
      </Row>
    ) : null;

  const page = (
    // Beside the columns it takes the room left (flex 1); stacked on a phone it is as tall as its content.
    <View style={[hasSide ? { flex: 1 } : null, { minWidth: 0, maxWidth: readable, gap: sp.section }]}>
      {tocTop}
      {children}
      {pager}
    </View>
  );

  if (hasSide)
    return (
      <View onLayout={onLayout} style={{ flexDirection: 'row', gap: sp.section, alignItems: 'flex-start' }}>
        {/* A long index scrolls on its own, a screen tall, beside the page. */}
        {/* flexGrow 0: a ScrollView grows by default and would take the room the page leaves. */}
        <ScrollView style={[STICKY, { width: side, flexGrow: 0, flexShrink: 0, maxHeight: screenH }]} showsVerticalScrollIndicator={false}>
          {index}
        </ScrollView>
        {page}
        {hasAside ? (
          <View role="navigation" aria-label={strings.onThisPage} style={[STICKY, { width: side, flexShrink: 0, gap: sp.tight }]}>
            <Txt variant="label">{strings.onThisPage}</Txt>
            {sectionLinks}
          </View>
        ) : null}
      </View>
    );

  const group = groups.find((gr) => gr.items.some((it) => it.id === value)) ?? groups[0];
  return (
    <View onLayout={onLayout} style={{ gap: sp.section }}>
      {narrow === 'drawer' ? (
        <Row style={{ gap: sp.inline }}>
          <IconButton icon="menu" label={strings.openMenu(label)} onPress={() => setMenu(true)} />
          <Txt variant="label" numberOfLines={1} style={{ flex: 1 }}>{title ?? current?.label ?? label}</Txt>
        </Row>
      ) : narrow === 'chips' && group ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: sp.tight, alignItems: 'center' }}>
          <IconButton icon="menu" label={strings.openMenu(label)} onPress={() => setMenu(true)} />
          {group.items.map((it) => (
            <Chip key={it.id} label={it.label} active={it.id === value} onPress={() => onChange(it.id)} />
          ))}
        </ScrollView>
      ) : null}
      {page}
      {narrow === 'stacked' ? index : null}
      <Sheet visible={menu} title={label} onClose={() => setMenu(false)}>
        {index}
      </Sheet>
    </View>
  );
};
