/** What the shop sells, and the player's wallet. Prices in dollars are shown, never charged, until the store side exists. */
import { GUESTS, type Streak } from './daily.ts';
import { FIRST_TASKS, wantOf, type Open } from './tasks.ts';
import { costOf, helpCost, newSalon, perMin, readSalon, type Salon } from './idle.ts';

export type Price = { treats: number } | { usd: string } | { videos: number } | null;
export type Hat = 'spots' | 'shades' | 'curls' | 'party' | 'crown' | 'dino' | 'unicorn';
export type DogItem = { id: string; name: string; price: Price; fur: string; pale: string; ear: string; collar: string; extra?: Hat };
export type MuckItem = { id: string; name: string; price: Price; colors: string[] };
export type Prop = 'lollipops' | 'beach' | 'moon' | 'palace' | 'spooky';
export type Theme = { rays: [string, string]; side: [string, string]; floor: [string, string]; trim: string; rug: [string, string]; pop: string };
export type RoomItem = { id: string; name: string; price: Price; theme?: Theme; prop?: Prop };

export const DOGS: DogItem[] = [
  { id: 'biscuit', name: 'Biscuit', price: null, fur: '#F2B45C', pale: '#FFF1D6', ear: '#C9782E', collar: '#E8384F' },
  { id: 'pepper', name: 'Pepper', price: { treats: 120 }, fur: '#F7F5F0', pale: '#FFFFFF', ear: '#2B2A33', collar: '#2F8FE8', extra: 'spots' },
  { id: 'ace', name: 'Ace', price: { treats: 300 }, fur: '#9A6240', pale: '#F0D2AE', ear: '#5E3823', collar: '#FFC22E', extra: 'shades' },
  { id: 'gus', name: 'Birthday Gus', price: { videos: 3 }, fur: '#9FB4CC', pale: '#F2F6FB', ear: '#5F7896', collar: '#FF4D8D', extra: 'party' },
  { id: 'coco', name: 'Coco', price: { usd: '$1.99' }, fur: '#FF9CC4', pale: '#FFE3EF', ear: '#FF77AE', collar: '#7C5CFF', extra: 'curls' },
  { id: 'duke', name: 'King Duke', price: { usd: '$1.99' }, fur: '#E9DCC3', pale: '#FFFAEE', ear: '#B08D5B', collar: '#8E2BD6', extra: 'crown' },
  { id: 'rex', name: 'Rex', price: { usd: '$2.99' }, fur: '#5CC24A', pale: '#E8F7B8', ear: '#38922E', collar: '#FF8A2B', extra: 'dino' },
  { id: 'sparkle', name: 'Sparkle', price: { usd: '$2.99' }, fur: '#CDB8FF', pale: '#FFFFFF', ear: '#A485F2', collar: '#FF4D8D', extra: 'unicorn' },
];

export const MUCKS: MuckItem[] = [
  { id: 'mixed', name: 'Surprise', price: null, colors: ['#6B4226', '#C2185B', '#1E6FE0', '#5DBB2A'] },
  { id: 'choco', name: 'Chocolate', price: { treats: 100 }, colors: ['#4A2312', '#6B3519', '#2F1409'] },
  { id: 'bbq', name: 'BBQ night', price: { treats: 250 }, colors: ['#D3201F', '#F08A00', '#A81414'] },
  { id: 'galaxy', name: 'Galaxy', price: { videos: 3 }, colors: ['#2B1B7A', '#6A2BD9', '#D12BC4', '#1590D8'] },
  { id: 'gold', name: 'Liquid gold', price: { usd: '$0.99' }, colors: ['#D99200', '#F0B400', '#A86A00'] },
  { id: 'rainbow', name: 'Rainbow', price: { usd: '$1.99' }, colors: ['#F0283C', '#FF8A00', '#1FB457', '#1E7FF0', '#8A34E8', '#F02E9C'] },
];

export const ROOMS: RoomItem[] = [
  { id: 'mixed', name: 'Party house', price: null },
  { id: 'candy', name: 'Candy shop', price: { treats: 200 }, prop: 'lollipops', theme: { rays: ['#FFF0F7', '#FFC9E2'], side: ['#C8F5EA', '#E6FFF8'], floor: ['#FF8FC0', '#FFD0E5'], trim: '#E8384F', rug: ['#FFFFFF', '#FF5C9A'], pop: '#25C2A0' } },
  { id: 'beach', name: 'Beach day', price: { treats: 400 }, prop: 'beach', theme: { rays: ['#DDF6FF', '#B2E8FF'], side: ['#8EDCF7', '#B4EAFB'], floor: ['#FFD98A', '#FFE7B3'], trim: '#FF7A3D', rug: ['#2FA8F0', '#FFFFFF'], pop: '#FF4D5E' } },
  { id: 'spooky', name: 'Spooky night', price: { videos: 5 }, prop: 'spooky', theme: { rays: ['#FFE9C9', '#FFC98A'], side: ['#6B4FC2', '#7F63D6'], floor: ['#3C3266', '#51457F'], trim: '#FF8A1F', rug: ['#FF8A1F', '#2A2347'], pop: '#7DD13B' } },
  { id: 'moon', name: 'Moon base', price: { usd: '$1.99' }, prop: 'moon', theme: { rays: ['#EDF0FF', '#CBD4FF'], side: ['#2E3A7A', '#3B4A96'], floor: ['#A9B0C8', '#C3C9DB'], trim: '#25D0E8', rug: ['#25D0E8', '#2E3A7A'], pop: '#FF5C7A' } },
  { id: 'palace', name: 'Royal palace', price: { usd: '$2.99' }, prop: 'palace', theme: { rays: ['#FFFBEA', '#FBE7A8'], side: ['#C9304F', '#DB4763'], floor: ['#FFFFFF', '#E8D9BE'], trim: '#E5A800', rug: ['#8E1C3A', '#E5A800'], pop: '#7A2BD0' } },
];

export type Shelf = 'dog' | 'muck' | 'room';
export const SHELVES: Record<Shelf, (DogItem | MuckItem | RoomItem)[]> = { dog: DOGS, muck: MUCKS, room: ROOMS };
export type Look = Record<Shelf, string>;
export const PLAIN: Look = { dog: 'biscuit', muck: 'mixed', room: 'mixed' };
const pick = <T extends { id: string }>(list: T[], id: string) => list.find((i) => i.id === id) ?? list[0];
export const dogOf = (l: Look) => GUESTS.find((g) => g.dog.id === l.dog)?.dog ?? pick(DOGS, l.dog);
export const muckOf = (l: Look) => pick(MUCKS, l.muck);
export const roomItemOf = (l: Look) => pick(ROOMS, l.room);
export const itemOf = (shelf: Shelf, id: string) => pick<DogItem | MuckItem | RoomItem>(SHELVES[shelf], id);

export const CLUB = { name: 'Soggy Club', usd: '$4.99', per: 'month' };
export const NO_ADS = { name: 'No ads', usd: '$3.99' };
export const FREE_TREATS = 40, EXTRA_S = 5, AD_EVERY = 4;

export type Wallet = { treats: number; own: string[]; videos: Record<string, number>; look: Look; noAds: boolean; club: boolean; rooms: number; salon: Salon;
  /** Guest dogs the player has shaken; `daily` is the last try, `day` -1 when there was none. */
  friends: string[]; streak: Streak; daily: { day: number; score: number }; tasks: Open[]; nextTask: number; nudge: 'new' | 'on' | 'off' };
export const newWallet = (): Wallet => ({ treats: 0, own: [], videos: {}, look: { ...PLAIN }, noAds: false, club: false, rooms: 0, salon: newSalon(),
  friends: [], streak: { days: 0, last: 0 }, daily: { day: -1, score: 0 }, tasks: FIRST_TASKS.map((t) => ({ ...t })), nextTask: 3, nudge: 'new' });
const key = (shelf: Shelf, id: string) => `${shelf}:${id}`;

export const owns = (w: Wallet, shelf: Shelf, id: string) => w.club || !itemOf(shelf, id).price || w.own.includes(key(shelf, id));
export const wear = (w: Wallet, shelf: Shelf, id: string): Wallet => (owns(w, shelf, id) ? { ...w, look: { ...w.look, [shelf]: id } } : w);
export const unlock = (w: Wallet, shelf: Shelf, id: string): Wallet => wear(owns(w, shelf, id) ? w : { ...w, own: [...w.own, key(shelf, id)] }, shelf, id);

export function buyWithTreats(w: Wallet, shelf: Shelf, id: string): Wallet | null {
  const price = itemOf(shelf, id).price;
  if (!price || !('treats' in price) || owns(w, shelf, id) || w.treats < price.treats) return null;
  return unlock({ ...w, treats: w.treats - price.treats }, shelf, id);
}

export const watched = (w: Wallet, shelf: Shelf, id: string) => w.videos[key(shelf, id)] ?? 0;
export function watchFor(w: Wallet, shelf: Shelf, id: string): Wallet {
  const price = itemOf(shelf, id).price;
  if (!price || !('videos' in price) || owns(w, shelf, id)) return w;
  const seen = watched(w, shelf, id) + 1, next = { ...w, videos: { ...w.videos, [key(shelf, id)]: seen } };
  return seen >= price.videos ? unlock(next, shelf, id) : next;
}

export const dogsOwned = (w: Wallet) => DOGS.filter((d) => owns(w, 'dog', d.id)).length;
/** Friends come to the salon too, and count like the player's own dogs. */
export const crew = (w: Wallet) => dogsOwned(w) + w.friends.length;
export const income = (w: Wallet) => perMin(w.salon, crew(w));
/** A free gift stays worth a video once the salon earns well. */
export const freeTreats = (w: Wallet) => Math.max(FREE_TREATS, Math.round(income(w) * 5));
export function growStation(w: Wallet, i: number): Wallet | null {
  const cost = costOf(w.salon, i);
  if (cost === null || w.treats < cost) return null;
  return { ...w, treats: w.treats - cost, salon: { ...w.salon, levels: w.salon.levels.map((l, k) => (k === i ? l + 1 : l)) } };
}
export function hireHelp(w: Wallet): Wallet | null {
  const cost = helpCost(w.salon);
  if (cost === null || w.treats < cost) return null;
  return { ...w, treats: w.treats - cost, salon: { ...w.salon, help: w.salon.help + 1 } };
}

export const payFor = (won: boolean, mess: number) => (won ? 20 + Math.round(mess / 4) : 5);
/** The first ad waits until the player has seen a few rooms. */
export const adDue = (w: Wallet) => !w.noAds && !w.club && w.rooms > 0 && w.rooms % AD_EVERY === 0;

export function readWallet(raw: string | null): Wallet {
  const w = newWallet();
  try {
    const v = JSON.parse(raw ?? '') as Partial<Wallet> | null;
    if (!v || typeof v !== 'object') return w;
    const count = (n: unknown) => (typeof n === 'number' && n > 0 && Number.isFinite(n) ? Math.floor(n) : 0);
    w.treats = count(v.treats); w.rooms = count(v.rooms);
    w.noAds = v.noAds === true; w.club = v.club === true;
    w.salon = readSalon(v.salon);
    if (Array.isArray(v.own)) w.own = v.own.filter((o) => typeof o === 'string');
    if (v.videos && typeof v.videos === 'object') for (const [k, n] of Object.entries(v.videos)) w.videos[k] = count(n);
    if (Array.isArray(v.friends)) w.friends = GUESTS.map((g) => g.dog.id).filter((id) => v.friends!.includes(id));
    w.streak = { days: count(v.streak?.days), last: count(v.streak?.last) };
    if (typeof v.daily?.day === 'number' && v.daily.day >= 0) w.daily = { day: count(v.daily.day), score: count(v.daily.score) };
    const next = count(v.nextTask);
    if (Array.isArray(v.tasks) && v.tasks.length === 3 && v.tasks.every((t) => Number.isInteger(t?.k) && t.k >= 0 && t.k < next && count(t.at) < wantOf(t.k))) { w.tasks = v.tasks.map((t) => ({ k: t.k, at: count(t.at) })); w.nextTask = next; }
    if (v.nudge === 'on' || v.nudge === 'off') w.nudge = v.nudge;
    for (const shelf of ['dog', 'muck', 'room'] as Shelf[]) {
      const id = v.look?.[shelf];
      if (typeof id === 'string' && itemOf(shelf, id).id === id && owns(w, shelf, id)) w.look[shelf] = id;
    }
  } catch { /* a damaged save starts over */ }
  return w;
}
