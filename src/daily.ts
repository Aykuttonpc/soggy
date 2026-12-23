/** One special dog a day, the same for everybody, and the streak for coming back. */
import type { Round, Tally } from './rounds.ts';
import type { DogItem } from './shop.ts';
import { covered } from './room.ts';

const DAY = 864e5, FIRST = Date.UTC(2026, 11, 20) / DAY;
/** The calendar day where the player is, as a number that grows by one every midnight. */
export const dayOf = (now: Date) => Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY - FIRST;

/** `wet` and `blast` multiply the drops, `cake` is what one hit is worth, `par` is what an average player makes. */
export type Guest = { dog: DogItem; what: string; round: Round; secs: number; wet: number; blast: number; cake: number; par: number };
const dog = (id: string, name: string, fur: string, pale: string, ear: string, collar: string, extra?: DogItem['extra']): DogItem => ({ id: `guest-${id}`, name, price: null, fur, pale, ear, collar, ...(extra && { extra }) });
const room = (muck: Round['muck'], cake: -1 | 0 | 1 = 0, cat: -1 | 0 | 1 = 0, quiet = false): Round => ({ goal: { kind: 'mess', need: 100 }, muck, cake, cat, quiet });

export const GUESTS: Guest[] = [
  { dog: dog('noodle', 'Noodle', '#FFE27A', '#FFF9DC', '#F2A93B', '#1E8BFF', 'curls'), what: 'All that hair holds twice the water', round: room('berry'), secs: 20, wet: 2, blast: 1, cake: 20, par: 4200 },
  { dog: dog('tank', 'Tank', '#8E97A8', '#E4E9F2', '#5B6475', '#FF7A1A', 'shades'), what: 'Only his mega shakes count for much', round: room('mud'), secs: 20, wet: 0.3, blast: 3, cake: 20, par: 4500 },
  { dog: dog('dot', 'Dot', '#FFFFFF', '#FFFFFF', '#F2407A', '#12B85A', 'spots'), what: 'In a hurry. Ten seconds!', round: room('paint'), secs: 10, wet: 1.6, blast: 1.5, cake: 20, par: 2700 },
  { dog: dog('mops', 'Sir Mops', '#C7B59B', '#FFF6E5', '#7C6248', '#8B3DFF', 'crown'), what: "Shake, but don't wake the cat", round: room('mud', 0, 1, true), secs: 20, wet: 1.2, blast: 1, cake: 20, par: 2200 },
  { dog: dog('cupcake', 'Cupcake', '#FFB3D1', '#FFF0F6', '#E0559A', '#1FB5C9', 'party'), what: "It's her birthday. Get the cake!", round: room('berry', 1), secs: 20, wet: 1, blast: 1, cake: 100, par: 6000 },
  { dog: dog('major', 'Major Drool', '#B4683B', '#F6D9B8', '#7A3D1B', '#2FC46B'), what: 'Thirty seconds of pure mess', round: room('slime', -1), secs: 30, wet: 1.2, blast: 1.2, cake: 20, par: 5800 },
  { dog: dog('rocket', 'Rocket', '#4FB0F5', '#E2F4FF', '#1F6FC4', '#FFC22E', 'shades'), what: 'Twelve seconds, giant blasts', round: room('paint'), secs: 12, wet: 0.7, blast: 3, cake: 20, par: 3700 },
  { dog: dog('puddles', 'Puddles', '#7FE0D4', '#EDFFFC', '#2BA899', '#FF4D8D', 'curls'), what: 'Fell in the pool. Three times as wet', round: room('slime', 1), secs: 12, wet: 3, blast: 1, cake: 20, par: 4000 },
  { dog: dog('duchess', 'Duchess', '#F4EFFF', '#FFFFFF', '#B79CF0', '#E8384F', 'crown'), what: 'Cake left, cat right. Good luck', round: room('berry', -1, 1, true), secs: 20, wet: 1.2, blast: 1, cake: 60, par: 6500 },
  { dog: dog('zilla', 'Dogzilla', '#9BD63C', '#F4FFC9', '#5E9A15', '#8B3DFF', 'dino'), what: 'Everything about him is too much', round: room('slime', 1), secs: 20, wet: 2, blast: 2.5, cake: 40, par: 7000 },
];
export const guestOf = (day: number) => GUESTS[((day % GUESTS.length) + GUESTS.length) % GUESTS.length];
export const scoreOf = (g: Guest, t: Tally) => Math.round(covered(t.dirt) * 100) * 50 + t.blasts * 300 + t.cake * g.cake;

export type Medal = 'bronze' | 'silver' | 'gold';
export const goldAt = (g: Guest) => g.par * 1.35;
export const medalOf = (g: Guest, score: number): Medal => (score >= goldAt(g) ? 'gold' : score >= g.par ? 'silver' : 'bronze');
export const MEDAL_PAY: Record<Medal, number> = { bronze: 40, silver: 80, gold: 160 };
export const shareText = (day: number, score: number) => {
  const g = guestOf(day), part = Math.max(1, Math.min(10, Math.round((score / goldAt(g)) * 10)));
  return `🐶 Soggy Dog of the Day #${day}: ${g.dog.name}\n${'💦'.repeat(part)}${'⬜'.repeat(10 - part)}\n${{ gold: '🥇', silver: '🥈', bronze: '🥉' }[medalOf(g, score)]} ${score} points. Beat that.`;
};

export type Streak = { days: number; last: number };
/** One missed day is free. A longer break costs half the streak, never all of it. */
export function visit(s: Streak, day: number): Streak {
  const gap = day - s.last;
  if (s.days && gap <= 0) return s;
  if (!s.days || gap <= 2) return { days: s.days + 1, last: day };
  return { days: Math.floor(s.days / 2) + 1, last: day };
}
/** `rate` is what the salon makes in a minute, so a gift still counts for a rich player. */
export const giftOf = (days: number, rate: number) => { const n = Math.min(days, 7); return Math.max(20 + 15 * n, Math.round(rate * n)) * (days % 7 ? 1 : 3); };
