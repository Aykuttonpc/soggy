import { giftOf, guestOf, visit, type Streak } from './daily.ts';

export type Nudge = { at: Date; title: string; body: string };
/** What the reminders need to know: when the cat locks up, and how much is in the cash box by then. */
export type Shop = { closes: number; made: string; rate: number };
const HOUR = 36e5;
/** One note when the cash box is full, then at most three more in eight days. After that the player is left alone. */
export function plan(now: Date, day: number, streak: Streak, shop: Shop, near: { name: string; have: number; need: number; ready: boolean } | null = null): Nudge[] {
  const hour = Math.max(10, Math.min(20, now.getHours()));
  const on = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour, 30);
  const next = guestOf(day + 1), days = visit(streak, day + 1).days, shut = new Date(shop.closes), list: Nudge[] = [];
  const awake = shut.getHours() >= 10 && shut.getHours() < 21;
  // Too close to tomorrow's note, it would be two in a row.
  if (awake && shop.closes > now.getTime() && on(1).getTime() - shop.closes > 6 * HOUR) list.push({ at: shut, title: 'The cash box is full', body: `Your salon made ${shop.made} treats and the cat locked up. Collect them to open again.` });
  list.push(
    { at: on(1), title: `${next.dog.name} is at the door`, body: streak.days > 1 ? `${next.what}. Day ${days} in a row pays ${giftOf(days, shop.rate)} treats.` : `${next.what}. One try, same dog for everybody.` },
    near ? { at: on(3), title: near.ready ? `Your ${near.name} badge is waiting` : `So close to the ${near.name} badge`, body: near.ready ? 'It pays treats. Your dog already tried to eat it.' : `You are at ${near.have} of ${near.need}. Your dog believes in you.` }
      : { at: on(3), title: 'Your dog found a puddle', body: 'He is standing in the living room. He is looking at the white couch.' },
    { at: on(8), title: 'The house is clean', body: 'Suspiciously clean. Somebody should fix that.' },
  );
  return list;
}
