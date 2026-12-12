import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isStoreId, type StoreId } from './brands';
import { productById, type CategoryId, type Product } from './catalog';
import { formatPrice } from '../../src/ui';

/**
 * Bag, wishlist, orders and settings: plain in-memory state. On the web it is
 * also kept in localStorage when that exists (and silently skipped when not).
 */

export type BagLine = { key: string; productId: string; colourId: string; size?: string; qty: number };

export type Address = { id: string; name: string; street: string; city: string; postcode: string; country: string };

export type DeliveryId = 'standard' | 'express' | 'next-day';
export type PaymentId = 'demo-card' | 'on-delivery';

export const DELIVERY: Readonly<Record<DeliveryId, { label: string; eta: string; price: number }>> = {
  standard: { label: 'Standard', eta: '3–5 days', price: 4.95 },
  express: { label: 'Express', eta: '1–2 days', price: 9.95 },
  'next-day': { label: 'Next day', eta: 'Tomorrow', price: 14.95 },
};

export const PAYMENT: Readonly<Record<PaymentId, string>> = {
  'demo-card': 'Demo card ending 4242',
  'on-delivery': 'Pay on delivery',
};

export const FREE_SHIPPING_FROM = 75;
export const PROMO = { code: 'WELCOME10', share: 0.1, label: '10% off your order' } as const;

export type OrderLine = { productId: string; colourId: string; size?: string; qty: number; price: number };

export type Order = {
  id: string;
  placedAt: number;
  lines: readonly OrderLine[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  address: Address;
  delivery: DeliveryId;
  payment: PaymentId;
  /** 0 placed, 1 packed, 2 shipped, 3 out for delivery, 4 delivered. */
  stage: number;
};

export type Notify = { orders: boolean; deals: boolean; restock: boolean };

export type SortId = 'featured' | 'price-up' | 'price-down' | 'rating';

export type SearchState = { query: string; categories: CategoryId[]; maxPrice: number; sort: SortId };

type State = {
  store: StoreId;
  bag: BagLine[];
  wishlist: string[];
  orders: Order[];
  promo: string | null;
  addresses: Address[];
  notify: Notify;
};

const DAY = 86_400_000;
const NOW = Date.now();

const HOME: Address = { id: 'home', name: 'Alex Rivera', street: '12 Orchard Lane', city: 'Bristol', postcode: 'BS1 4DJ', country: 'United Kingdom' };
const WORK: Address = { id: 'work', name: 'Alex Rivera', street: '3rd floor, 40 Quay Street', city: 'Bristol', postcode: 'BS1 6HQ', country: 'United Kingdom' };

const seedOrders = (): Order[] => [
  {
    id: 'A1042', placedAt: NOW - 3 * DAY, address: HOME, delivery: 'standard', payment: 'demo-card', stage: 2,
    lines: [{ productId: 'stoneware-mug', colourId: 'celadon', qty: 2, price: 18 }, { productId: 'soy-candle', colourId: 'amber', qty: 1, price: 32 }],
    subtotal: 68, discount: 0, shipping: 4.95, total: 72.95,
  },
  {
    id: 'A0987', placedAt: NOW - 24 * DAY, address: WORK, delivery: 'express', payment: 'on-delivery', stage: 4,
    lines: [{ productId: 'court-sneaker', colourId: 'chalk', size: '42', qty: 1, price: 110 }],
    subtotal: 110, discount: 0, shipping: 9.95, total: 119.95,
  },
];

const initial = (): State => ({
  store: 'hearth',
  bag: [
    { key: 'market-tote|natural|', productId: 'market-tote', colourId: 'natural', qty: 1 },
  ],
  wishlist: ['arc-lamp', 'studio-headphones'],
  orders: seedOrders(),
  promo: null,
  addresses: [HOME, WORK],
  notify: { orders: true, deals: false, restock: true },
});

/* ------------------------------ Persistence ----------------------------- */

const STORAGE_KEY = 'appgenome-shop-demo-v1';

const storage = (): Storage | null => {
  try {
    // Guarded: native has no localStorage, and private modes can throw on access.
    const s = (globalThis as { localStorage?: Storage }).localStorage;
    return s && typeof s.getItem === 'function' ? s : null;
  } catch {
    return null;
  }
};

const load = (): State => {
  const base = initial();
  const s = storage();
  if (!s) return base;
  try {
    const raw = s.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<State>;
    return {
      store: isStoreId(saved.store) ? saved.store : base.store,
      bag: Array.isArray(saved.bag) ? saved.bag.filter((l) => productById(l.productId)) : base.bag,
      wishlist: Array.isArray(saved.wishlist) ? saved.wishlist.filter((id) => productById(id)) : base.wishlist,
      orders: Array.isArray(saved.orders) ? saved.orders : base.orders,
      promo: typeof saved.promo === 'string' ? saved.promo : null,
      addresses: Array.isArray(saved.addresses) && saved.addresses.length > 0 ? saved.addresses : base.addresses,
      notify: saved.notify ? { ...base.notify, ...saved.notify } : base.notify,
    };
  } catch {
    return base;
  }
};

/* --------------------------------- Money -------------------------------- */

const round2 = (n: number) => Math.round(n * 100) / 100;

/** The shop's currency and number format: what every Price and money() uses. */
export const MONEY = { currency: 'USD', locale: 'en-US' } as const;

/** $45, $45.50: the library's price format, as text. */
export const money = (n: number): string => formatPrice(n, MONEY);
/** Always two decimals: totals, where a missing ".00" would look like a different number format. */
export const moneyExact = (n: number): string => formatPrice(n, { ...MONEY, exact: true });

export type Totals = { subtotal: number; discount: number; shipping: number; total: number; count: number; toFree: number };

export const totalsOf = (lines: readonly { productId: string; qty: number }[], promo: string | null, delivery: DeliveryId = 'standard'): Totals => {
  const subtotal = round2(lines.reduce((sum, l) => sum + (productById(l.productId)?.price ?? 0) * l.qty, 0));
  const discount = promo === PROMO.code ? round2(subtotal * PROMO.share) : 0;
  const after = subtotal - discount;
  const free = delivery === 'standard' && after >= FREE_SHIPPING_FROM;
  const shipping = subtotal === 0 || free ? 0 : DELIVERY[delivery].price;
  return { subtotal, discount, shipping, total: round2(after + shipping), count: lines.reduce((n, l) => n + l.qty, 0), toFree: Math.max(0, round2(FREE_SHIPPING_FROM - after)) };
};

export const colourOf = (p: Product, colourId: string) => p.colours.find((c) => c.id === colourId) ?? p.colours[0]!;

/* -------------------------------- Context ------------------------------- */

type Actions = {
  setStore: (id: StoreId) => void;
  addToBag: (line: Omit<BagLine, 'key'>) => void;
  setQty: (key: string, qty: number) => void;
  /** Removes a line and returns a function that puts it back where it was. */
  removeLine: (key: string) => () => void;
  toggleWish: (productId: string) => void;
  applyPromo: (code: string) => boolean;
  clearPromo: () => void;
  placeOrder: (o: { address: Address; delivery: DeliveryId; payment: PaymentId }) => Order;
  setNotify: (patch: Partial<Notify>) => void;
  reset: () => void;
};

type ShopValue = State & Actions & { totals: Totals };

const ShopContext = createContext<ShopValue | null>(null);

export const ShopStateProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<State>(load);

  useEffect(() => {
    const s = storage();
    if (!s) return;
    try {
      s.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Full or blocked storage: the demo still works in memory.
    }
  }, [state]);

  const setStore = useCallback((store: StoreId) => setState((s) => ({ ...s, store })), []);

  const addToBag = useCallback((line: Omit<BagLine, 'key'>) => {
    const key = `${line.productId}|${line.colourId}|${line.size ?? ''}`;
    setState((s) => {
      const found = s.bag.find((l) => l.key === key);
      const bag = found ? s.bag.map((l) => (l.key === key ? { ...l, qty: Math.min(10, l.qty + line.qty) } : l)) : [...s.bag, { ...line, key }];
      return { ...s, bag };
    });
  }, []);

  const setQty = useCallback((key: string, qty: number) => setState((s) => ({ ...s, bag: s.bag.map((l) => (l.key === key ? { ...l, qty } : l)) })), []);

  const removeLine = useCallback((key: string) => {
    let removed: { line: BagLine; at: number } | null = null;
    setState((s) => {
      const at = s.bag.findIndex((l) => l.key === key);
      const line = s.bag[at];
      if (!line) return s;
      removed = { line, at };
      return { ...s, bag: s.bag.filter((l) => l.key !== key) };
    });
    return () =>
      setState((s) => {
        if (!removed || s.bag.some((l) => l.key === removed!.line.key)) return s;
        const bag = [...s.bag];
        bag.splice(Math.min(removed.at, bag.length), 0, removed.line);
        return { ...s, bag };
      });
  }, []);

  const toggleWish = useCallback(
    (id: string) => setState((s) => ({ ...s, wishlist: s.wishlist.includes(id) ? s.wishlist.filter((w) => w !== id) : [id, ...s.wishlist] })),
    [],
  );

  const applyPromo = useCallback((code: string) => {
    const ok = code.trim().toUpperCase() === PROMO.code;
    if (ok) setState((s) => ({ ...s, promo: PROMO.code }));
    return ok;
  }, []);

  const clearPromo = useCallback(() => setState((s) => ({ ...s, promo: null })), []);

  const placeOrder = useCallback(
    ({ address, delivery, payment }: { address: Address; delivery: DeliveryId; payment: PaymentId }): Order => {
      const t = totalsOf(state.bag, state.promo, delivery);
      const order: Order = {
        id: `A${1043 + state.orders.length}`,
        placedAt: Date.now(),
        lines: state.bag.map((l) => ({ productId: l.productId, colourId: l.colourId, size: l.size, qty: l.qty, price: productById(l.productId)?.price ?? 0 })),
        subtotal: t.subtotal,
        discount: t.discount,
        shipping: t.shipping,
        total: t.total,
        address,
        delivery,
        payment,
        stage: 0,
      };
      setState((s) => ({ ...s, orders: [order, ...s.orders], bag: [], promo: null }));
      return order;
    },
    [state.bag, state.promo, state.orders.length],
  );

  const setNotify = useCallback((patch: Partial<Notify>) => setState((s) => ({ ...s, notify: { ...s.notify, ...patch } })), []);

  const reset = useCallback(() => setState((s) => ({ ...initial(), store: s.store })), []);

  const totals = useMemo(() => totalsOf(state.bag, state.promo), [state.bag, state.promo]);

  const value = useMemo<ShopValue>(
    () => ({ ...state, totals, setStore, addToBag, setQty, removeLine, toggleWish, applyPromo, clearPromo, placeOrder, setNotify, reset }),
    [state, totals, setStore, addToBag, setQty, removeLine, toggleWish, applyPromo, clearPromo, placeOrder, setNotify, reset],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
};

export const useShop = (): ShopValue => {
  const v = useContext(ShopContext);
  if (!v) throw new Error('useShop must be used inside <ShopStateProvider>');
  return v;
};

/** For tests: start from the seeded demo, not whatever a previous run saved. */
export const clearSavedShop = () => {
  try {
    storage()?.removeItem(STORAGE_KEY);
  } catch {
    // nothing saved
  }
};
