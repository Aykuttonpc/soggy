/** Free tries and honest savings for the shop. */
export const dollars = (usd: string) => Number(usd.replace(/[^\d.]/g, ''));
/** Percent saved by the whole box against buying the missing parts one by one. Nothing is claimed when nothing is saved. */
export function saves(whole: number, parts: number[]): number {
  const sum = parts.reduce((a, b) => a + b, 0);
  return parts.length > 1 && whole > 0 && sum > whole ? Math.floor((1 - whole / sum) * 100) : 0;
}
/** One free try every third round, so it stays a present and never becomes a nag. */
export const freeTry = (rounds: number, untried: string[]) => (rounds >= 3 && rounds % 3 === 0 ? untried[0] ?? null : null);

export type Paid = { paid: string[] };
const KEPT = 60;
/** Adds something that can be bought again. The store may report one payment many times, so each receipt counts once. */
export const once = <S extends Paid>(s: S, id: string, give: (s: S) => S): S => (s.paid.includes(id) ? s : { ...give(s), paid: [...s.paid, id].slice(-KEPT) });
