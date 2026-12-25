import { useEffect, useRef, useState } from 'react';
import { dollars, saves } from './deal';
import { buy, openTill, refresh, restore, type Outcome, type Tag } from './till';

const SAY: Record<Outcome, string> = { cancelled: '', waiting: 'Waiting for approval. It will show up on its own.', failed: "That didn't go through. Try again in a moment." };
type Priced = { sku: string; usd: string };
export type Till = { busy: string | null; note: string; price: (sku: string, usd: string) => string; off: (whole: Priced, parts: Priced[]) => number; pay: (sku: string) => void; bringBack: () => void; look: () => void; hush: () => void };

/** `ready` waits for the saved game, or an old save would overwrite a new purchase. `asked` is false for things that only came back. */
export function useTill(ready: boolean, onPaid: (sku: string, asked: boolean, id: string) => Promise<void>): Till {
  const [prices, setPrices] = useState<Record<string, Tag>>({}), [busy, setBusy] = useState<string | null>(null), [note, setNote] = useState('');
  const give = useRef(onPaid), asked = useRef<string | null>(null);
  give.current = onPaid;
  const stop = (say: string) => { asked.current = null; setBusy(null); setNote(say); };
  const begin = (what: string) => { asked.current = what; setBusy(what); setNote(''); };
  useEffect(() => {
    if (!ready) return;
    return openTill({
      onPrices: setPrices,
      onStop: (why) => stop(SAY[why]),
      onPaid: async (sku, id) => { const mine = asked.current === sku; if (mine) stop(''); await give.current(sku, mine, id); },
    });
  }, [ready]);
  const all = (list: Priced[]) => list.every((p) => prices[p.sku]?.amount), worth = (p: Priced, own: boolean) => (own ? prices[p.sku].amount! : dollars(p.usd));
  return {
    busy, note, price: (sku, usd) => prices[sku]?.text ?? usd,
    off: (whole, parts) => { const own = all([whole, ...parts]); return saves(worth(whole, own), parts.map((p) => worth(p, own))); }, hush: () => setNote(''),
    look: () => { setNote(''); refresh().catch(() => {}); },
    pay: (sku) => { if (asked.current) return; begin(sku); buy(sku).catch(() => { if (asked.current === sku) stop(SAY.failed); }); },
    bringBack: () => { if (asked.current) return; begin('restore'); restore().then((n) => stop(n ? 'Your purchases are back.' : 'Nothing to restore on this account.'), () => stop(SAY.failed)); },
  };
}
