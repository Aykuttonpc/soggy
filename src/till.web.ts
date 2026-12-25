import type { Hooks } from './till';

let hooks: Hooks | null = null;

/** The browser is only for trying the game out, so its till says yes and takes nothing. */
export function openTill(h: Hooks) {
  hooks = h;
  return () => { hooks = null; };
}
export const refresh = async () => {};
export const buy = async (sku: string) => { setTimeout(() => hooks?.onPaid(sku, `web${Date.now()}`), 500); };
export const restore = async () => 0;
