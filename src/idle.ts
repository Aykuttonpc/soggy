/** The dog salon: it earns while the player shakes, and while the game is closed. */

export type Station = { id: 'tub' | 'dryer' | 'brush' | 'bow' | 'spa'; name: string; cost: number; perMin: number };
export const STATIONS: Station[] = [
  { id: 'tub', name: 'Bubble tub', cost: 20, perMin: 6 },
  { id: 'dryer', name: 'Blow dryer', cost: 150, perMin: 20 },
  { id: 'brush', name: 'Brush bar', cost: 1000, perMin: 90 },
  { id: 'bow', name: 'Bow shop', cost: 7000, perMin: 400 },
  { id: 'spa', name: 'Royal spa', cost: 50000, perMin: 2000 },
];
const GROW = 1.17, TOP = 400;
/** Reaching one of these levels doubles that station. */
export const MILES = [10, 25, 50, 100, 200];
/** The cat keeps the salon open this long after the player leaves. */
export const HOURS = [2, 4, 8, 12, 24], HELP_COST = [120, 900, 8000, 60000];
export const GOLD = { sku: 'salon_gold', name: 'Golden touch', usd: '$2.99' };
export const RUSH = 2, RUSH_MAX_S = 1800, WIN_RUSH_S = 120, FREE_RUSH_S = 600, AWAY_S = 300, DOG_BONUS = 0.1;

export type Salon = { levels: number[]; help: number; at: number; until: number; part: number; gold: boolean };
export const newSalon = (): Salon => ({ levels: STATIONS.map((_, i) => (i ? 0 : 1)), help: 0, at: 0, until: 0, part: 0, gold: false });

export const tierOf = (level: number) => MILES.filter((m) => level >= m).length;
export const nextMile = (level: number) => MILES.find((m) => m > level) ?? null;
export const costOf = (s: Salon, i: number) => (s.levels[i] >= TOP ? null : Math.round(STATIONS[i].cost * GROW ** s.levels[i]));
export const helpCost = (s: Salon) => HELP_COST[s.help] ?? null;

/** dogs: how many the player owns. Each one after the first brings in customers. */
const boost = (s: Salon, dogs: number) => (s.gold ? 2 : 1) * (1 + Math.max(0, dogs - 1) * DOG_BONUS);
export const stationPerMin = (s: Salon, i: number, dogs: number) => STATIONS[i].perMin * s.levels[i] * 2 ** tierOf(s.levels[i]) * boost(s, dogs);
export const perMin = (s: Salon, dogs: number) => STATIONS.reduce((sum, _, i) => sum + stationPerMin(s, i, dogs), 0);
export const rushLeft = (s: Salon, now: number) => Math.max(0, Math.ceil((s.until - now) / 1000));
export const addRush = (s: Salon, now: number, seconds: number): Salon => ({ ...s, until: Math.min(Math.max(s.until, now) + seconds * 1000, now + RUSH_MAX_S * 1000) });
/** What scrubbing one dog clean by hand is worth. */
export const scrubPay = (s: Salon, i: number, dogs: number) => Math.max(1, Math.round(stationPerMin(s, i, dogs) / 12));

/** Pays for the time since the last call. A clock set back earns nothing, and never locks the salon. */
export function settle(s: Salon, now: number, dogs: number): { salon: Salon; earned: number; away: number } {
  const until = Math.min(s.until, now + RUSH_MAX_S * 1000);
  if (!s.at || now <= s.at) return { salon: { ...s, at: now, until }, earned: 0, away: 0 };
  const away = (now - s.at) / 1000, open = Math.min(away, HOURS[s.help] * 3600);
  const rushed = Math.min(open, Math.max(0, (s.until - s.at) / 1000));
  const sum = s.part + (perMin(s, dogs) / 60) * (open + rushed * (RUSH - 1)), earned = Math.floor(sum);
  return { salon: { ...s, at: now, until, part: sum - earned }, earned, away };
}

export function readSalon(v: unknown): Salon {
  const s = newSalon();
  if (!v || typeof v !== 'object') return s;
  const r = v as Partial<Record<keyof Salon, unknown>>;
  const num = (n: unknown, top: number) => (typeof n === 'number' && n > 0 && Number.isFinite(n) ? Math.min(top, n) : 0);
  if (Array.isArray(r.levels)) { const list = r.levels; s.levels = s.levels.map((least, i) => Math.max(least, Math.floor(num(list[i], TOP)))); }
  s.help = Math.floor(num(r.help, HELP_COST.length));
  s.at = num(r.at, Number.MAX_SAFE_INTEGER); s.until = num(r.until, Number.MAX_SAFE_INTEGER);
  s.part = num(r.part, 0.999999);
  s.gold = r.gold === true;
  return s;
}

/** 12,345 does not fit on a button. */
export function short(n: number): string {
  if (n < 10000) return `${Math.floor(n)}`;
  const [size, name] = n < 1e6 ? [1e3, 'K'] : n < 1e9 ? [1e6, 'M'] : n < 1e12 ? [1e9, 'B'] : [1e12, 'T'];
  const v = Math.floor((n / size) * 10) / 10;
  return `${v >= 100 ? Math.floor(v) : v}${name}`;
}
