import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dollars, freeTry, once, saves } from './deal.ts';

test('a saving is only claimed when it is real', () => {
  assert.equal(saves(4.99, [2.99, 1.99, 1.99]), 28);
  assert.equal(saves(4.99, [2.99, 1.99]), 0);
  assert.equal(saves(0.99, [2.99]), 0);
  assert.equal(dollars('$4.99'), 4.99);
});
test('a free try comes every third round until everything was tried', () => {
  assert.deepEqual([1, 2, 3, 4, 6].map((n) => freeTry(n, ['a', 'b'])), [null, null, 'a', null, 'a']);
  assert.equal(freeTry(3, []), null);
});
test('one receipt pays out once', () => {
  const add = (s: { paid: string[]; n: number }) => ({ ...s, n: s.n + 5 });
  let s = once({ paid: [], n: 0 } as { paid: string[]; n: number }, 'r1', add);
  s = once(once(s, 'r1', add), 'r2', add);
  assert.equal(s.n, 10);
  for (let i = 0; i < 99; i++) s = once(s, `x${i}`, add);
  assert.equal(s.paid.length, 60);
});
