import { useEffect, useRef, useState } from 'react';
import { buy, openTill, refresh, restore, type Outcome } from './till';

const SAY: Record<Outcome, string> = { cancelled: '', waiting: 'Waiting for approval. It will show up on its own.', failed: "That didn't go through. Try again in a moment." };
export type Till = { busy: string | null; note: string; price: (sku: string, usd: string) => string; pay: (sku: string) => void; bringBack: () => void; look: () => void; hush: () => void };

/** `ready` waits for the saved game, or an old save would overwrite a new purchase. `asked` is false for things that only came back. */
export function useTill(ready: boolean, onPaid: (sku: string, asked: boolean) => Promise<void>): Till {
  const [prices, setPrices] = useState<Record<string, string>>({}), [busy, setBusy] = useState<string | null>(null), [note, setNote] = useState('');
  const give = useRef(onPaid), asked = useRef<string | null>(null);
  give.current = onPaid;
  const stop = (say: string) => { asked.current = null; setBusy(null); setNote(say); };
  const begin = (what: string) => { asked.current = what; setBusy(what); setNote(''); };
  useEffect(() => {
    if (!ready) return;
    return openTill({
      onPrices: setPrices,
      onStop: (why) => stop(SAY[why]),
      onPaid: async (sku) => { const mine = asked.current === sku; if (mine) stop(''); await give.current(sku, mine); },
    });
  }, [ready]);
  return {
    busy, note, price: (sku, usd) => prices[sku] ?? usd, hush: () => setNote(''),
    look: () => { setNote(''); refresh().catch(() => {}); },
    pay: (sku) => { if (asked.current) return; begin(sku); buy(sku).catch(() => { if (asked.current === sku) stop(SAY.failed); }); },
    bringBack: () => { if (asked.current) return; begin('restore'); restore().then((n) => stop(n ? 'Your purchases are back.' : 'Nothing to restore on this account.'), () => stop(SAY.failed)); },
  };
}
