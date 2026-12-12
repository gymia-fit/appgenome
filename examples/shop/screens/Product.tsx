import { useRef, useState } from 'react';
import { ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { Accordion, Avatar, Button, Card, Divider, EmptyState, Field, Rating, Row, SectionHeader, Shelf, Tap, Txt, useTheme } from '../../../src/ui';
import { ProductArt, VIEW_COUNT } from '../art/ProductArt';
import { categoryLabel, discountOf, productById, relatedTo, reviewsOf, type Product } from '../catalog';
import { useShopNav } from '../nav';
import { DELIVERY, FREE_SHIPPING_FROM, money, useShop } from '../store';
import { ProductFlag, Screen, ShelfCard, ShopPrice, useToast, WishButton } from '../ui';

/** Swipeable pictures: one page per view, dots under them that also jump. */
const Gallery = ({ product, colourId }: { product: Product; colourId: string }) => {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const scroller = useRef<ScrollView>(null);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== page) setPage(Math.max(0, Math.min(VIEW_COUNT - 1, next)));
  };
  const views = Array.from({ length: VIEW_COUNT }, (_, i) => i);
  return (
    <View style={{ gap: theme.ui.space.inline }}>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ borderRadius: theme.shape.surface, overflow: 'hidden' }}>
        {width > 0 ? (
          <ScrollView ref={scroller} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16}>
            {views.map((v) => (
              <View key={v} style={{ width }}>
                <ProductArt product={product} colourId={colourId} view={v} radius={0} />
              </View>
            ))}
          </ScrollView>
        ) : (
          <ProductArt product={product} colourId={colourId} radius={0} />
        )}
        <View style={{ position: 'absolute', top: theme.ui.space.stack, left: theme.ui.space.stack }}>
          <ProductFlag product={product} />
        </View>
      </View>
      <Row gap="hairline" style={{ justifyContent: 'center' }}>
        {views.map((v) => (
          <Tap
            key={v}
            role="tab"
            selected={v === page}
            label={`Picture ${v + 1} of ${VIEW_COUNT}`}
            onPress={() => {
              setPage(v);
              scroller.current?.scrollTo({ x: v * width, animated: true });
            }}
          >
            <View
              style={{
                width: v === page ? theme.ui.dot * 3 : theme.ui.dot,
                height: theme.ui.dot,
                borderRadius: theme.ui.dot / 2,
                backgroundColor: v === page ? theme.colors.accent : theme.colors.border,
              }}
            />
          </Tap>
        ))}
      </Row>
    </View>
  );
};

export const ProductScreen = ({ id }: { id: string }) => {
  const product = productById(id);
  const nav = useShopNav();
  if (!product) {
    return (
      <Screen back title="Not found">
        <EmptyState icon="shop" title="This product has gone" body="It may have sold out." action="Back to the shop" onAction={nav.back} />
      </Screen>
    );
  }
  return <ProductDetail key={product.id} product={product} />;
};

const ProductDetail = ({ product }: { product: Product }) => {
  const theme = useTheme();
  const { addToBag } = useShop();
  const toast = useToast();
  const [colourId, setColourId] = useState(product.colours[0]!.id);
  const [size, setSize] = useState<string>(product.sizes?.[Math.floor(product.sizes.length / 2)] ?? '');
  const [qty, setQty] = useState(1);
  const reviews = reviewsOf(product);
  const off = discountOf(product);

  const add = () => {
    addToBag({ productId: product.id, colourId, size: product.sizes ? size : undefined, qty });
    toast.show(qty > 1 ? `${qty} × ${product.name} added to your bag` : `${product.name} added to your bag`);
  };

  return (
    <Screen
      back
      title={categoryLabel(product.category)}
      trailing={<WishButton productId={product.id} name={product.name} />}
      footer={
        <>
          <View style={{ flex: 1 }}>
            <ShopPrice amount={product.price * qty} compareAt={product.compareAt ? product.compareAt * qty : undefined} large />
            {qty > 1 ? <Txt variant="caption">{`${qty} × ${money(product.price)}`}</Txt> : null}
          </View>
          <Button label="Add to bag" onPress={add} />
        </>
      }
    >
      <Gallery product={product} colourId={colourId} />

      <View style={{ gap: theme.ui.space.inline }}>
        <Txt variant="display">{product.name}</Txt>
        <Row gap="inline">
          <Rating value={product.rating} label="Rating" />
          <Txt variant="caption" style={{ fontVariant: ['tabular-nums'] }}>{`${product.rating.toFixed(1)} · ${product.reviewCount} reviews`}</Txt>
        </Row>
        <ShopPrice amount={product.price} compareAt={product.compareAt} large />
        {off ? <Txt variant="caption" color={theme.colors.accentText}>{`You save ${money((product.compareAt ?? product.price) - product.price)}`}</Txt> : null}
        <Txt muted>{product.blurb}</Txt>
      </View>

      <Card style={{ gap: theme.ui.space.inset }}>
        <Field ask="pick" label="Colour" options={product.colours.map((c) => ({ value: c.id, label: c.name, swatch: c.main }))} value={colourId} onChange={setColourId} />
        {product.sizes && product.sizes.length > 1 ? (
          <Field ask="pick" label="Size" options={product.sizes.map((s) => ({ value: s, label: s }))} value={size} onChange={setSize} />
        ) : null}
        <Field ask="amount" use="count" label="Quantity" min={1} max={10} value={qty} onChange={setQty} />
      </Card>

      <Accordion
        items={[
          { title: 'Details', body: product.details },
          {
            title: 'Delivery',
            body: `Free standard delivery over ${money(FREE_SHIPPING_FROM)}, otherwise ${money(DELIVERY.standard.price)} (${DELIVERY.standard.eta}). Express ${money(DELIVERY.express.price)}, next day ${money(DELIVERY['next-day'].price)}.`,
          },
          { title: 'Returns', body: 'Changed your mind? Send it back within 30 days, unworn and with its tags, for a full refund. Returns are free.' },
        ]}
      />

      <View style={{ gap: theme.ui.space.stack }}>
        <SectionHeader title="Reviews" />
        <Card list>
          {reviews.map((r, i) => (
            <View key={r.id}>
              {i > 0 ? <Divider /> : null}
              <View style={{ paddingVertical: theme.ui.space.stack, gap: theme.ui.space.tight }}>
              <Row>
                <Avatar name={r.author} size="sm" />
                <View style={{ flex: 1 }}>
                  <Txt variant="headline">{r.author}</Txt>
                  <Txt variant="caption">{r.when}</Txt>
                </View>
                <Rating value={r.rating} label={`${r.author}'s rating`} />
              </Row>
              <Txt variant="headline">{r.title}</Txt>
              <Txt muted>{r.body}</Txt>
              </View>
            </View>
          ))}
        </Card>
      </View>

      <Shelf title="You may also like" items={relatedTo(product)} keyOf={(p) => p.id} render={(p, s) => <ShelfCard product={p} size={s} />} />
    </Screen>
  );
};
