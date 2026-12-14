import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Badge, Button, EmptyState, Field, Icon, Row, SearchField, Sheet, Txt, useTheme } from '../../../src/ui';
import { storeName } from '../brands';
import { CATEGORIES, categoryLabel, PRICE_CEILING, PRODUCTS, type CategoryId, type Product } from '../catalog';
import { DEFAULT_SEARCH, useShopNav } from '../nav';
import { money, useShop, type SearchState, type SortId } from '../store';
import { ProductGrid, Screen } from '../ui';

const SORTS: readonly { value: SortId; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-up', label: 'Price: low to high' },
  { value: 'price-down', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
];

const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c.id, label: c.label }));

const matches = (p: Product, q: string) => {
  if (!q) return true;
  const hay = `${p.name} ${categoryLabel(p.category)} ${p.blurb} ${p.colours.map((c) => c.name).join(' ')}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
};

export const filterProducts = (s: SearchState): Product[] => {
  const list = PRODUCTS.filter((p) => matches(p, s.query.trim()) && (s.categories.length === 0 || s.categories.includes(p.category)) && p.price <= s.maxPrice);
  if (s.sort === 'price-up') return [...list].sort((a, b) => a.price - b.price);
  if (s.sort === 'price-down') return [...list].sort((a, b) => b.price - a.price);
  if (s.sort === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
  return [...list].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
};

const activeFilters = (s: SearchState) => s.categories.length + (s.maxPrice < PRICE_CEILING ? 1 : 0) + (s.sort !== 'featured' ? 1 : 0);

export const SearchScreen = () => {
  const theme = useTheme();
  const nav = useShopNav();
  const { store } = useShop();
  const { search, setSearch } = nav;
  const [open, setOpen] = useState(false);
  // The sheet edits a draft; "Show results" applies it, so the grid does not jump while you choose.
  const [draft, setDraft] = useState<SearchState>(search);
  const results = useMemo(() => filterProducts(search), [search]);
  const draftCount = useMemo(() => filterProducts(draft).length, [draft]);
  const active = activeFilters(search);

  const openFilters = () => {
    setDraft(search);
    setOpen(true);
  };

  return (
    <Screen storeName={storeName(store)}>
      <SearchField label="Search the shop" value={search.query} onChangeText={(query) => setSearch({ query })} />

      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1, gap: theme.ui.space.hairline }}>
          <Txt variant="headline" style={{ fontVariant: ['tabular-nums'] }}>
            {results.length === 1 ? '1 product' : `${results.length} products`}
          </Txt>
          {active > 0 ? (
            <Txt variant="caption" numberOfLines={1}>
              {[...search.categories.map(categoryLabel), search.maxPrice < PRICE_CEILING ? `under ${money(search.maxPrice)}` : null, search.sort !== 'featured' ? SORTS.find((s) => s.value === search.sort)?.label : null]
                .filter(Boolean)
                .join(' · ')}
            </Txt>
          ) : null}
        </View>
        <Row gap="tight">
          {active > 0 ? <Badge value={active} /> : null}
          <Button label="Filters" kind="secondary" onPress={openFilters} />
        </Row>
      </Row>

      {results.length > 0 ? (
        <ProductGrid products={results} />
      ) : (
        <EmptyState
          icon="search"
          title="Nothing matches yet"
          body={search.query ? `No results for “${search.query}” with these filters.` : 'Try fewer filters or a higher price.'}
          action="Clear filters"
          onAction={() => setSearch({ ...DEFAULT_SEARCH, query: '' })}
        />
      )}

      <Sheet visible={open} title="Filters" onClose={() => setOpen(false)}>
        <Field ask="multi" label="Categories" options={CATEGORY_OPTIONS} value={draft.categories} onChange={(categories: CategoryId[]) => setDraft((d) => ({ ...d, categories }))} />
        <Field
          ask="amount"
          label="Max price"
          min={20}
          max={PRICE_CEILING}
          step={10}
          format={(v) => (v >= PRICE_CEILING ? 'Any price' : `Up to ${money(v)}`)}
          value={draft.maxPrice}
          onChange={(maxPrice) => setDraft((d) => ({ ...d, maxPrice }))}
        />
        <Field ask="pick" label="Sort by" options={SORTS} value={draft.sort} onChange={(sort) => setDraft((d) => ({ ...d, sort }))} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Button label="Reset" kind="ghost" onPress={() => setDraft({ ...DEFAULT_SEARCH, query: draft.query })} />
          <Button
            label={draftCount === 1 ? 'Show 1 product' : `Show ${draftCount} products`}
            onPress={() => {
              setSearch(draft);
              setOpen(false);
            }}
          />
        </Row>
        <Row gap="tight">
          <Icon name="truck" size="sm" color={theme.colors.onSurfaceMuted} />
          <Txt variant="caption">Free delivery on orders over $75.</Txt>
        </Row>
      </Sheet>
    </Screen>
  );
};
