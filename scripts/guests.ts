/** Plays every guest dog many times, to set what a medal asks for. */
import { GUESTS, scoreOf } from '../src/daily.ts';
import { besideDog, land, newDirt, stain, throwDrop } from '../src/room.ts';
import { thingsOf } from '../src/rounds.ts';
import { newShake, rub, step } from '../src/shake.ts';
import { CAT_WAKES } from '../src/rounds.ts';

for (const g of GUESTS) {
  const line = [3.2, 4.2, 5].map((rate) => {
    const all = Array.from({ length: 12 }, () => {
      const s = newShake(), t = { dirt: newDirt(), cake: 0, cat: 0, blasts: 0 }, things = thingsOf(g.round);
      let owed = 0, side = 1, next = 0, x = 0;
      const spray = (n: number, big: boolean) => {
        for (let i = 0; i < n; i++) {
          const hit = land(throwDrop(s.aimX, s.aimY, Math.random), things);
          if (!hit || hit.on === 'glass') continue;
          if (hit.on === 'cake' || hit.on === 'cat') { t[hit.on]++; continue; }
          const r = 2.6 * (big ? 0.065 + Math.random() * 0.062 : 0.031 + Math.random() * 0.046);
          stain(t.dirt, hit.on, hit, hit.on === 'back' ? besideDog(hit.x, hit.y, r) : r);
        }
      };
      for (let now = 0; now < g.secs; now += 1 / 60) {
        if (now >= next) { next = now + (1 / rate) * (0.8 + Math.random() * 0.4); side = -side; x += side * 60; const a = now * 0.8; rub(s, x, g.round.quiet ? -0.7 : Math.sin(a), g.round.quiet ? 0.5 : Math.cos(a), now); }
        if (step(s, 1 / 60, now)) { t.blasts++; spray(90 * g.blast, true); }
        owed += s.power * s.power * 34 * g.wet / 60;
        const n = Math.floor(owed); owed -= n; spray(n, false);
        if (g.round.quiet && t.cat >= CAT_WAKES) break;
      }
      return scoreOf(g, t);
    }).sort((a, b) => a - b);
    return `${all[6]}`.padStart(7);
  });
  console.log(g.dog.name.padEnd(12), line.join(''), ' par', g.par);
}
