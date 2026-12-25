import { GOLD } from './idle.ts';
import { once } from './deal.ts';
import { CLUB, SHELVES, income, itemOf, owns, unlock, type Shelf, type Wallet } from './shop.ts';

export const SITE = 'https://aykuttonpc.github.io/soggy/';
export const skuOf = (shelf: Shelf, id: string) => `${shelf}_${id}`;
const GOODS: Record<string, [Shelf, string]> = Object.fromEntries((Object.keys(SHELVES) as Shelf[]).flatMap((shelf) => SHELVES[shelf].filter((i) => i.price && 'usd' in i.price).map((i) => [skuOf(shelf, i.id), [shelf, i.id]])));
/** Sold in hours of salon pay, so a pack is worth the same on the first day and in the royal spa. */
export const TREATS = [
  { sku: 'soggy_treat_bag', name: 'Treat Bag', hours: 8, usd: '$1.99' },
  { sku: 'soggy_treat_truck', name: 'Treat Truck', hours: 28, usd: '$4.99' },
];
export const STARTER = { sku: 'soggy_starter', name: 'Starter Pack', usd: '$2.99', dog: 'coco', hours: 8 };
export const AGAIN = TREATS.map((x) => x.sku);
export const SKUS = [...Object.keys(GOODS), CLUB.sku, GOLD.sku, STARTER.sku, ...AGAIN];
export const treatsIn = (w: Wallet, hours: number) => { const n = income(w) * 60 * hours, step = 10 ** Math.max(1, Math.floor(Math.log10(n)) - 1); return Math.ceil(n / step) * step; };
export const sellsStarter = (w: Wallet) => !w.starter && !owns(w, 'dog', STARTER.dog);
/** Paid things that can be played with for one free room, best first. */
const TRY = ['dog_rex', 'room_moon', 'dog_sparkle', 'muck_rainbow', 'room_palace', 'dog_duke', 'dog_coco', 'muck_gold'];
export const untried = (w: Wallet) => TRY.filter((sku) => !w.tried.includes(sku) && !owns(w, ...GOODS[sku]));
export const goodsOf = (sku: string) => GOODS[sku] ?? null;

/** The store can report one payment many times, so a second time returns the same wallet. What is worn never changes here. */
export function grant(w: Wallet, sku: string, id = ''): Wallet {
  const pack = TREATS.find((x) => x.sku === sku);
  if (pack) return once(w, id, (was) => ({ ...was, treats: was.treats + treatsIn(was, pack.hours) }));
  if (sku === STARTER.sku) return w.starter ? w : { ...grant(w, skuOf('dog', STARTER.dog)), starter: true, treats: w.treats + treatsIn(w, STARTER.hours) };
  if (sku === CLUB.sku) return w.club ? w : { ...w, club: true };
  if (sku === GOLD.sku) return w.salon.gold ? w : { ...w, salon: { ...w.salon, gold: true } };
  const goods = GOODS[sku];
  if (!goods || w.own.includes(`${goods[0]}:${goods[1]}`)) return w;
  return { ...unlock(owns(w, ...goods) ? { ...w, club: false } : w, ...goods), look: w.look, club: w.club };
}
export const nameOf = (sku: string) => { const g = GOODS[sku]; return g ? itemOf(...g).name : [CLUB, GOLD, STARTER, ...TREATS].find((x) => x.sku === sku)?.name ?? ''; };
