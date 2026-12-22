// Rules and patch statistics together (needs `npm run fetch-data`).
import { test } from 'vitest';
import assert from 'node:assert';
import { loadDatabase } from '../../../helpers.ts';
import { evidenceOf } from '../../../../src/core/engine/counters/evidence.ts';
import { laneBlind, laneMatchup } from '../../../../src/core/engine/counters/laneMatchup.ts';
import { matchup } from '../../../../src/core/engine/counters/matchup.ts';
import { suggestBans } from '../../../../src/core/engine/counters/suggestBans.ts';
import { suggestCounters } from '../../../../src/core/engine/counters/suggestCounters.ts';
import { emptyStats } from '../../../../src/core/stats/aggregate.ts';
import type { PatchStats } from '../../../../src/core/stats/types.ts';

const db = loadDatabase();
const { Garen, Vayne, Darius } = db.byId;

// `rate` is how often `a` beat `b` on top.
function statsWith(a: typeof Garen, b: typeof Garen, games: number, rate: number): PatchStats {
  const s = emptyStats('16.24');
  const wins = Math.round(games * rate);
  s.roles.TOP.pairs[a.key < b.key ? `${a.key}:${b.key}` : `${b.key}:${a.key}`] = [games, a.key < b.key ? wins : games - wins];
  return s;
}

test('without statistics the rules decide alone', () => {
  const { score, reasons, estimate } = laneMatchup(Vayne, Darius, 'TOP', { overrides: {}, stats: emptyStats('16.24') });
  assert.deepStrictEqual({ score, reasons }, matchup(Vayne, Darius, 'TOP', {}));
  assert.strictEqual(estimate, null);
});

test('many games overrule the known counters, few do not', () => {
  const score = (games: number) => laneMatchup(Vayne, Darius, 'TOP', { overrides: {}, stats: statsWith(Vayne, Darius, games, 0.46) }).score;
  assert.ok(score(5000) < 50);
  assert.ok(score(30) > 70);
});

test('a counter set by the player keeps its full weight', () => {
  const result = laneMatchup(Garen, Darius, 'TOP', { overrides: { Darius: ['Garen'] }, stats: statsWith(Garen, Darius, 5000, 0.5) });
  assert.ok(result.reasons.some((r) => r.key === 'reason.knownCounter' && r.delta === 24));
});

test('the ranking and the bans follow the statistics and tell the numbers', () => {
  const stats = statsWith(Garen, Darius, 3000, 0.56);
  const plain = suggestCounters(db, { role: 'TOP', enemyId: 'Darius', limit: Infinity });
  const informed = suggestCounters(db, { role: 'TOP', enemyId: 'Darius', stats, limit: Infinity });
  const rank = (list: typeof plain) => list.findIndex((c) => c.id === 'Garen');
  assert.ok(rank(informed) < rank(plain));
  const garen = informed[rank(informed)];
  assert.strictEqual(garen.evidence, 3);
  assert.strictEqual(garen.reasons[0].params!.games, 3000);
  const ban = suggestBans(db, { role: 'TOP', championId: 'Darius', stats, limit: 200 }).find((b) => b.id === 'Garen')!;
  assert.deepStrictEqual(ban.reasons.find((r) => r.key === 'ban.winRateAgainst')!.params, { champ: 'Darius', rate: garen.reasons[0].params!.rate, games: 3000 });
});

test('without a champion to protect, the bans are the strong and popular ones, always with a reason', () => {
  const stats = emptyStats('16.24');
  stats.matches = 5000;
  stats.roles.TOP.champions[Garen.key] = [3000, 1650];
  const bans = suggestBans(db, { role: 'TOP', stats, limit: 200 });
  assert.strictEqual(bans[0].id, 'Garen');
  assert.ok(bans[0].reasons.some((r) => r.key === 'reason.winRate') && bans.every((b) => b.reasons.length > 0));
});

test('a blind pick counts the champion results in the role', () => {
  const stats = emptyStats('16.24');
  stats.roles.TOP.champions[Garen.key] = [5000, 2650];
  assert.ok(laneBlind(Garen, 'TOP', { overrides: {}, stats }).score > laneBlind(Garen, 'TOP', { overrides: {} }).score);
});

test('statistics raise the evidence with their games', () => {
  assert.deepStrictEqual([evidenceOf([], 0, 99), evidenceOf([], 0, 100), evidenceOf([], 0, 500), evidenceOf([], 3, 100)], [1, 2, 3, 3]);
});
