import { View } from 'react-native';
import { Chip, Icon, SectionHeader, Shelf, Tap, Txt, useTheme } from '../../../src/ui';
import { HeroBanner } from '../art/HeroBanner';
import { STORE_HERO, storeName, storeTagline } from '../brands';
import { CATEGORIES, PRODUCTS } from '../catalog';
import { useShopNav } from '../nav';
import { useShop } from '../store';
import { ChipStrip, ProductGrid, Screen, ShelfCard } from '../ui';

const FEATURED = PRODUCTS.filter((p) => p.featured);
const NEW_IN = PRODUCTS.filter((p) => p.isNew).slice(0, 6);
const DEALS = PRODUCTS.filter((p) => p.compareAt !== undefined && p.compareAt > p.price);

export const HomeScreen = () => {
  const theme = useTheme();
  const nav = useShopNav();
  const { store, wishlist } = useShop();
  const hero = STORE_HERO[store];
  return (
    <Screen
      storeName={storeName(store)}
      trailing={
        <Tap label={`Wishlist, ${wishlist.length} saved`} onPress={() => nav.push({ name: 'wishlist' })}>
          <Icon name="heart" size="lg" />
        </Tap>
      }
    >
      <HeroBanner eyebrow={hero.eyebrow} title={hero.title} body={storeTagline(store)} products={hero.products} cta="Shop now" onPress={() => nav.browse()} />

      <View style={{ gap: theme.ui.space.stack }}>
        <SectionHeader title="Shop by category" />
        <ChipStrip>
          <Chip label="All" onPress={() => nav.browse()} />
          {CATEGORIES.map((c) => (
            <Chip key={c.id} label={c.label} onPress={() => nav.browse(c.id)} />
          ))}
        </ChipStrip>
      </View>

      <Shelf title="Featured" action="See all" onAction={() => nav.browse()} items={FEATURED} keyOf={(p) => p.id} render={(p, size) => <ShelfCard product={p} size={size} />} />

      <View style={{ gap: theme.ui.space.stack }}>
        <SectionHeader title="New in" action="See all" onAction={() => nav.browse()} />
        <ProductGrid products={NEW_IN} />
      </View>

      <View style={{ gap: theme.ui.space.stack }}>
        <SectionHeader title="Deals" action="See all" onAction={() => nav.browse()} />
        <Txt muted>Up to {Math.max(...DEALS.map((p) => Math.round((1 - p.price / (p.compareAt ?? p.price)) * 100)))}% off while stock lasts.</Txt>
        <ProductGrid products={DEALS.slice(0, 4)} />
      </View>
    </Screen>
  );
};
