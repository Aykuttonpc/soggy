import { GOLD } from './idle.ts';
import { CLUB, SHELVES, itemOf, owns, unlock, type Shelf, type Wallet } from './shop.ts';

export const SITE = 'https://aykuttonpc.github.io/soggy/';
export const skuOf = (shelf: Shelf, id: string) => `${shelf}_${id}`;
const GOODS: Record<string, [Shelf, string]> = Object.fromEntries((Object.keys(SHELVES) as Shelf[]).flatMap((shelf) => SHELVES[shelf].filter((i) => i.price && 'usd' in i.price).map((i) => [skuOf(shelf, i.id), [shelf, i.id]])));
export const SKUS = [...Object.keys(GOODS), CLUB.sku, GOLD.sku];
export const goodsOf = (sku: string) => GOODS[sku] ?? null;

/** The store can report one payment many times, so a second time returns the same wallet. What is worn never changes here. */
export function grant(w: Wallet, sku: string): Wallet {
  if (sku === CLUB.sku) return w.club ? w : { ...w, club: true };
  if (sku === GOLD.sku) return w.salon.gold ? w : { ...w, salon: { ...w.salon, gold: true } };
  const goods = GOODS[sku];
  if (!goods || w.own.includes(`${goods[0]}:${goods[1]}`)) return w;
  return { ...unlock(owns(w, ...goods) ? { ...w, club: false } : w, ...goods), look: w.look, club: w.club };
}
export const nameOf = (sku: string) => { const g = GOODS[sku]; return g ? itemOf(...g).name : sku === CLUB.sku ? CLUB.name : GOLD.name; };
