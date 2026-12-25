/** Our games that are out on the App Store, and this one's own place in it. */
export type Friend = 'police' | 'soggy' | 'snaccoon' | 'vase';
const ID = '6851331750';
export const HOME = 'https://aykuttonpc.github.io/soggy/';
export const FRIENDS: { is: Friend; id: string; name: string; line: string; color: string }[] = [
  { is: 'vase', id: '6851332536', name: 'Not My Vase', line: 'Be the cat. Knock it all down.', color: '#3D5BFF' },
  { is: 'soggy', id: '6851331750', name: 'Soggy', line: 'Shake a wet dog. Ruin a room.', color: '#00A6E0' },
  { is: 'snaccoon', id: '6851332393', name: 'Snaccoon', line: 'A greedy raccoon and a lot of snacks.', color: '#7A3DFF' },
  { is: 'police', id: '6851320477', name: 'Police at the Door', line: 'Stay calm. Lie well.', color: '#E8283C' },
].filter((f) => f.id !== ID) as { is: Friend; id: string; name: string; line: string; color: string }[];

export const linkOf = (id: string) => `https://apps.apple.com/app/id${id}`;
/** Android has no store page to send a friend to yet, so there it is the site. */
export const mine = (os: string) => (os === 'ios' ? linkOf(ID) : HOME);
export const dare = (text: string, os: string) => `${text}\n${mine(os)}`;

const REST_MS = 120 * 86_400_000;
/** How many good moments there were, and when we last asked for a rating. */
export type Asked = { good: number; at: number };
export const readAsked = (text: string | null): Asked => {
  try { const a = JSON.parse(text ?? ''); return { good: Number(a.good) || 0, at: Number(a.at) || 0 }; } catch { return { good: 0, at: 0 }; }
};
/** Never on the first good moment, and at most three times a year, which is Apple's own limit. */
export const mayAsk = (a: Asked, now: number) => a.good >= 2 && (!a.at || now - a.at >= REST_MS);
