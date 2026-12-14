import { sitemapOf, type DomainModel } from '../../src/engine/model';

/**
 * The shop as the engine reads it: products, the bag and orders, and what
 * shoppers do with them. The tab bar is the sitemap's top-level pages, in the
 * order the engine ranks them (App.tsx); the screens are the shop's own.
 */
export const shopModel: DomainModel = {
  objects: [
    { id: 'product', label: 'Product', plural: 'Search', collection: 'search', fields: [{ id: 'price', kind: 'money' }, { id: 'photo', kind: 'image' }] },
    { id: 'line', label: 'Bag item', plural: 'Bag', collection: 'bag', fields: [{ id: 'quantity', kind: 'number' }] },
    { id: 'order', label: 'Order', fields: [{ id: 'status', kind: 'status' }, { id: 'total', kind: 'money' }] },
    { id: 'shopper', label: 'Shopper' },
  ],
  tasks: [
    { id: 'find', label: 'Find a product', object: 'product', verb: 'browse', frequency: 'daily', importance: 'critical' },
    { id: 'see-product', label: 'Look at a product', object: 'product', verb: 'view', frequency: 'daily', importance: 'core' },
    { id: 'bag', label: 'Check the bag', object: 'line', verb: 'browse', frequency: 'weekly', importance: 'critical' },
    { id: 'checkout', label: 'Check out', object: 'line', verb: 'run', frequency: 'weekly', importance: 'critical' },
    { id: 'orders', label: 'Track an order', object: 'order', verb: 'manage', frequency: 'monthly', importance: 'core' },
    { id: 'wishlist', label: 'Saved for later', object: 'shopper', verb: 'manage', frequency: 'monthly', importance: 'secondary' },
  ],
  account: { id: 'account', label: 'Account' },
};

/** The tab bar: the engine's top-level pages, most important first. */
export const SHOP_SECTIONS = sitemapOf(shopModel).pages.filter((p) => p.parent === null);
