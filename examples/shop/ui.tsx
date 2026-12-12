import { createContext, useContext, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { BackButton, Badge, Brandmark, Card, Grid, IconButton, Page, Price, Row, Snackbar, TopBar, Txt, useSnackbar, useTheme } from '../../src/ui';
import { ProductArt } from './art/ProductArt';
import { discountOf, type Product } from './catalog';
import { useShopNav } from './nav';
import { money, MONEY, useShop } from './store';

/* ------------------------------- Wishlist ------------------------------- */

/** The wishlist heart: the library's toggle IconButton, filled while saved. */
export const WishButton = ({ productId, name }: { productId: string; name: string }) => {
  const { wishlist, toggleWish } = useShop();
  const on = wishlist.includes(productId);
  return <IconButton icon="heart" label={on ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`} selected={on} onPress={() => toggleWish(productId)} />;
};

/* --------------------------------- Price -------------------------------- */

/** The library's Price in the shop's currency. */
export const ShopPrice = ({ amount, compareAt, large }: { amount: number; compareAt?: number; large?: boolean }) => (
  <Price amount={amount} compareAt={compareAt} size={large ? 'lg' : 'md'} {...MONEY} />
);

/** "-20%" on deals, "New" on new arrivals. */
export const ProductFlag = ({ product }: { product: Product }) => {
  const off = discountOf(product);
  if (off) return <Badge value={`-${off}%`} />;
  if (product.isNew) return <Badge value="New" tone="neutral" />;
  return null;
};

/* ----------------------------- Product cards ---------------------------- */

const useInnerRadius = () => {
  const theme = useTheme();
  // Concentric corners: a picture inside the card keeps the card's curve minus its padding.
  return Math.max(theme.system.radius.sm, theme.shape.surface - theme.system.inset);
};

/** A product card: the picture edge to edge across the top (Card media, clipped to the card's corners), name and price under it. */
export const ProductCard = ({ product }: { product: Product }) => {
  const theme = useTheme();
  const nav = useShopNav();
  return (
    <Card
      onPress={() => nav.push({ name: 'product', id: product.id })}
      accessibilityLabel={`${product.name}, ${money(product.price)}`}
      style={{ flex: 1, gap: theme.ui.space.inline }}
      media={
        <View>
          <ProductArt product={product} radius={0} />
          <View style={{ position: 'absolute', top: theme.ui.space.inline, left: theme.ui.space.inline }}>
            <ProductFlag product={product} />
          </View>
        </View>
      }
    >
      <View style={{ gap: theme.ui.space.hairline }}>
        {/* Two lines: a name is never cut off (design check: truncated). */}
        <Txt variant="headline" numberOfLines={2}>{product.name}</Txt>
        <ShopPrice amount={product.price} compareAt={product.compareAt} />
      </View>
    </Card>
  );
};

/**
 * A card at the size a Shelf hands out. Tall cards stack picture and text; wide
 * cards put them side by side so the picture never outgrows the shelf height.
 */
export const ShelfCard = ({ product, size }: { product: Product; size: { width: number; height: number } }) => {
  const theme = useTheme();
  const nav = useShopNav();
  const radius = useInnerRadius();
  const wide = size.width > size.height;
  if (!wide) return <ProductCard product={product} />;
  const art = Math.max(0, size.height - 2 * theme.system.inset);
  return (
    <Card onPress={() => nav.push({ name: 'product', id: product.id })} accessibilityLabel={`${product.name}, ${money(product.price)}`} style={{ height: size.height, flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ width: art }}>
        <ProductArt product={product} radius={radius} />
      </View>
      <View style={{ flex: 1, gap: theme.ui.space.tight }}>
        <ProductFlag product={product} />
        <Txt variant="headline" numberOfLines={2}>{product.name}</Txt>
        <Txt variant="caption" numberOfLines={2}>{product.blurb}</Txt>
        <ShopPrice amount={product.price} compareAt={product.compareAt} />
      </View>
    </Card>
  );
};

/** Two columns of product cards (the library's Grid). */
export const ProductGrid = ({ products }: { products: readonly Product[] }) => (
  <Grid items={products} keyOf={(p) => p.id} columns={2} render={(p) => <ProductCard product={p} />} />
);

/* -------------------------------- Chrome -------------------------------- */

/** A bar fixed under the scrolling content for the screen's main action. */
export const FooterBar = ({ children }: { children: ReactNode }) => {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.ui.space.stack,
        paddingHorizontal: theme.ui.space.gutter,
        paddingVertical: theme.ui.space.stack,
        backgroundColor: theme.colors.surface,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderColor: theme.colors.border,
      }}
    >
      {children}
    </View>
  );
};

/**
 * One screen: a top bar (the store mark on a tab's root, back + title on a
 * pushed screen), scrolling content, and an optional fixed footer.
 */
export const Screen = ({
  title,
  back,
  trailing,
  footer,
  children,
  storeName,
  scroll = true,
}: {
  title?: string;
  back?: boolean;
  trailing?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  storeName?: string;
  scroll?: boolean;
}) => {
  const theme = useTheme();
  const nav = useShopNav();
  const bar = footer ? <FooterBar>{footer}</FooterBar> : undefined;
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      {back ? (
        <TopBar leading={<BackButton onPress={nav.back} />} title={title} trailing={trailing} />
      ) : (
        <TopBar leading={<Brandmark name={storeName} />} trailing={trailing} />
      )}
      {/* Page stacks the snackbar above the footer's action, never over it. */}
      {scroll ? (
        <Page footer={bar} snackbar={<ToastHost />}>
          {children}
        </Page>
      ) : (
        <>
          <View style={{ flex: 1 }}>
            {children}
            <ToastHost />
          </View>
          {bar}
        </>
      )}
    </View>
  );
};

/** A horizontal strip that scrolls past the page gutter, for chips. */
export const ChipStrip = ({ children }: { children: ReactNode }) => {
  const theme = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -theme.ui.space.gutter }}
      contentContainerStyle={{ gap: theme.ui.space.inline, paddingHorizontal: theme.ui.space.gutter }}
    >
      {children}
    </ScrollView>
  );
};

/** Label on the left, value on the right: order sums and summaries. */
export const SumRow = ({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: 'accent' }) => {
  const theme = useTheme();
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Txt variant={strong ? 'headline' : 'body'} muted={!strong}>{label}</Txt>
      <Txt variant={strong ? 'title' : 'body'} color={tone === 'accent' ? theme.colors.accentText : undefined} style={{ fontVariant: ['tabular-nums'] }}>
        {value}
      </Txt>
    </Row>
  );
};

/* ------------------------------- Snackbar ------------------------------- */

type Toasts = ReturnType<typeof useSnackbar>;

const ToastContext = createContext<Toasts | null>(null);

/** One snackbar for the whole app, so "Added to bag" survives moving between screens. */
export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const toasts = useSnackbar();
  return <ToastContext.Provider value={toasts}>{children}</ToastContext.Provider>;
};

export const useToast = (): Toasts => {
  const v = useContext(ToastContext);
  if (!v) throw new Error('useToast must be used inside <ToastProvider>');
  return v;
};

const ToastHost = () => <Snackbar {...useToast().props} />;
