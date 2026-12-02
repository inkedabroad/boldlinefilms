/**
 * Private pages Dakota emails to people after they inquire.
 * Each has its own menu of services. Nothing on the public site links here,
 * and search engines are told to skip them.
 *
 * Every `name` and `detail` is Dakota's own wording. Add an item only when he supplies it.
 * A page goes live once its menu has at least one item.
 */
export interface MenuItem { name: string; detail?: string; }
export interface Offer { slug: string; title: string; intro?: string; items: MenuItem[]; }

export const offers: Offer[] = [
  { slug: 'tattoo-shops-ee8a909e', title: 'Tattoo Shops', items: [] },
  { slug: 'conventions-272f92c7', title: 'Conventions', items: [] },
  { slug: 'local-business-36cdc4ab', title: 'Local Business', items: [] },
];

/** The equipment Dakota films with, in his words. Shown on every private page once filled in. */
export const equipment: string[] = [];
