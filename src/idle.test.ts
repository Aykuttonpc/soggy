import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOURS, RUSH_MAX_S, STATIONS, addRush, costOf, newSalon, perMin, readSalon, rushLeft, scrubPay, settle, short, stationPerMin } from './idle.ts';
import { dogsOwned, growStation, hireHelp, income, newWallet, payFor, readWallet, unlock } from './shop.ts';

const T = 1_800_000_000_000, open = { ...newSalon(), at: T };

test('a minute pays a minute, whole or in seconds', () => {
  assert.equal(settle(open, T + 60_000, 1).earned, 6);
  let s = open, sum = 0;
  for (let i = 1; i <= 60; i++) { const r = settle(s, T + i * 1000, 1); s = r.salon; sum += r.earned; }
  assert.ok(sum === 6 || (sum === 5 && s.part > 0.999), `${sum} + ${s.part}`);
});

test('the first start and a clock set back pay nothing', () => {
  assert.deepEqual([settle(newSalon(), T, 1).earned, settle(newSalon(), T, 1).salon.at], [0, T]);
  const back = settle(open, T - 9e6, 1);
  assert.equal(back.earned, 0);
  assert.ok(settle(back.salon, T - 9e6 + 60_000, 1).earned > 0, 'and it earns again right after');
});

test('the salon closes after its hours, and the cat keeps it open longer', () => {
  const day = T + 48 * 3600_000;
  assert.equal(settle(open, day, 1).earned, HOURS[0] * 60 * 6);
  assert.equal(settle({ ...open, help: 1 }, day, 1).earned, HOURS[1] * 60 * 6);
});

test('a rush doubles only its own minutes and never piles up', () => {
  const s = addRush(open, T, 120);
  assert.equal(settle(s, T + 600_000, 1).earned, 6 * 12);
  let many = s;
  for (let i = 0; i < 90; i++) many = addRush(many, T, 120);
  assert.equal(rushLeft(many, T), RUSH_MAX_S);
  assert.equal(rushLeft(settle(many, T - 9e9, 1).salon, T - 9e9), RUSH_MAX_S, 'a clock set back does not leave a rush for years');
});

test('level ten doubles the station; dogs and gold lift everything', () => {
  const nine = { ...open, levels: [9, 0, 0, 0, 0] }, ten = { ...open, levels: [10, 0, 0, 0, 0] };
  assert.equal(stationPerMin(nine, 0, 1), 54);
  assert.equal(stationPerMin(ten, 0, 1), 120);
  assert.ok(Math.abs(perMin(ten, 3) - 144) < 1e-6);
  assert.equal(perMin({ ...ten, gold: true }, 1), 240);
  assert.ok(scrubPay(open, 0, 1) >= 1);
});

test('nothing is bought without the treats for it', () => {
  const w = { ...newWallet(), treats: 22 };
  assert.equal(growStation(w, 0), null);
  const up = growStation({ ...w, treats: 23 }, 0)!;
  assert.deepEqual([up.treats, up.salon.levels[0]], [0, 2]);
  assert.equal(hireHelp(w), null);
  assert.equal(hireHelp({ ...w, treats: 1e9, salon: { ...w.salon, help: HOURS.length - 1 } }), null);
  assert.equal(costOf({ ...open, levels: [400, 0, 0, 0, 0] }, 0), null);
});

test('buying a dog brings customers in', () => {
  const w = newWallet();
  assert.equal(dogsOwned(w), 1);
  assert.ok(income(unlock(w, 'dog', 'pepper')) > income(w));
});

test('saves from before the salon, and broken ones, still open', () => {
  assert.deepEqual(readWallet('{"treats":50}').salon, newSalon());
  assert.deepEqual(readSalon({ levels: [-4, 'x', null, 1e99, NaN], help: 99, at: 'now', part: 5, gold: 1 }).levels, [1, 0, 0, 400, 0]);
  assert.equal(readSalon({ help: 99 }).help, HOURS.length - 1);
});

test('big numbers stay short', () => {
  assert.deepEqual([999, 9999, 12345, 123456, 999999, 1.25e6, 3e13].map(short), ['999', '9999', '12.3K', '123K', '999K', '1.2M', '30T']);
});

/** One room about every 50 seconds, buying whatever pays back first. */
test('stations open at a pace that keeps the player coming', () => {
  let w = newWallet(), t = 0;
  const opened: number[] = [0];
  w.salon.at = T;
  while (opened.length < STATIONS.length && t < 200 * 3600) {
    t += 50;
    const r = settle(w.salon, T + t * 1000, 1);
    w = { ...w, salon: r.salon, treats: w.treats + r.earned + payFor(true, 60) };
    for (let bought = true; bought;) {
      bought = false;
      const best = STATIONS.map((_, i) => i).filter((i) => !i || w.salon.levels[i - 1]).sort((a, b) => costOf(w.salon, a)! / STATIONS[a].perMin - costOf(w.salon, b)! / STATIONS[b].perMin)[0];
      const next = growStation(w, best);
      if (next) { w = next; bought = true; if (w.salon.levels[best] === 1) opened[best] = t / 60; }
    }
  }
  console.log('minutes of play until each station opens:', opened.map(Math.round).join(', '));
  assert.ok(opened[1] < 15 && opened[2] > opened[1] && opened[4] > 60 && opened[4] < 24 * 60, opened.join());
});
