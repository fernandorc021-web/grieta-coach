import { test } from 'vitest';
import assert from 'node:assert';
import { fixture } from '../../helpers.ts';
import type { Champion } from '../../../src/core/data/types.ts';
import { emptyStats } from '../../../src/core/stats/aggregate.ts';
import { championEstimate, gamesInRole, pairEstimate } from '../../../src/core/stats/estimate.ts';

const A = fixture<Champion>({ id: 'A', key: 1 });
const B = fixture<Champion>({ id: 'B', key: 2 });
const withPair = (games: number, wins: number) => {
  const s = emptyStats('16.24');
  s.roles.TOP.pairs['1:2'] = [games, wins];
  return s;
};

test('few games stay close to even, many show the real rate', () => {
  const rate = (games: number, wins: number) => pairEstimate(withPair(games, wins), 'TOP', A, B)!.rate;
  assert.ok(rate(40, 32) < 0.6);
  assert.ok(Math.abs(rate(10000, 5500) - 0.55) < 0.005);
});

test('both sides of a pair add up to one', () => {
  const s = withPair(200, 130);
  s.roles.TOP.champions = { 1: [900, 480], 2: [900, 430] };
  assert.ok(Math.abs(pairEstimate(s, 'TOP', A, B)!.rate + pairEstimate(s, 'TOP', B, A)!.rate - 1) < 1e-9);
});

test('without enough games, statistics or a role there is no estimate', () => {
  assert.strictEqual(pairEstimate(withPair(29, 20), 'TOP', A, B), null);
  assert.strictEqual(pairEstimate(null, 'TOP', A, B), null);
  assert.strictEqual(pairEstimate(withPair(100, 50), null, A, B), null);
  assert.strictEqual(pairEstimate(withPair(100, 50), 'TOP', A, A), null);
  assert.strictEqual(championEstimate(withPair(100, 50), 'TOP', A), null);
});

test('play rates wait for enough matches', () => {
  const s = emptyStats('16.24');
  s.roles.TOP.champions['1'] = [50, 25];
  s.matches = 299;
  assert.strictEqual(gamesInRole(s, 'TOP'), null);
  s.matches = 300;
  assert.deepStrictEqual([gamesInRole(s, 'TOP')!(A), gamesInRole(s, 'TOP')!(B)], [50, 0]);
});
