/** Keeps the drawing from outrunning the phone: pictures sent faster than it can draw them pile up and freeze the game, touches included. */

const HITCH = 40, EASY = 14, STEADY = 33, CRAWL = 100, SURE = 3, LOOK_EVERY = 20;

export type Pace = { drawn: number; last: number; gap: number; slow: number[] };
export const newPace = (): Pace => ({ drawn: 0, last: -1e9, gap: 0, slow: [] });

/** Whether it is time for the next picture; the game itself moves on either way. */
export const due = (p: Pace, now: number) => now - p.last >= p.gap;

/** A new place must show at once, however long the phone was resting. */
export const hurry = (p: Pace) => { p.last = -1e9; };

/** Waiting for a picture costs time, so a phone that keeps up is only looked at now and then. */
export const shouldWait = (p: Pace) => p.drawn < 2 || p.gap > 0 || p.drawn % LOOK_EVERY === 0;

/** ms is how long the picture took when it was waited for. */
export function drew(p: Pace, now: number, ms: number | null) {
  p.drawn += 1;
  p.last = now;
  // The first picture also builds the shaders, so it says nothing about the phone.
  if (ms === null || p.drawn < 2) return;
  p.slow = ms > CRAWL ? [...p.slow, ms].slice(-SURE) : [];
  // One slow picture is only a hitch. Resting after it would leave the old picture up while the game goes on.
  if (ms > CRAWL) p.gap = p.slow.length < SURE ? STEADY : Math.min(...p.slow) * 3;
  else if (p.gap === 0) p.gap = ms > HITCH ? STEADY : 0;
  else p.gap = ms < EASY ? 0 : Math.max(STEADY, ms * 1.5);
}
