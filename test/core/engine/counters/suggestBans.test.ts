// Ban recommendations (needs `npm run fetch-data`).
import { test } from 'vitest';
import assert from 'node:assert';
import { loadDatabase } from '../../../helpers.ts';
import { banTargets, suggestBans } from '../../../../src/core/engine/counters/suggestBans.ts';
import { COUNTERS } from '../../../../src/core/engine/knowledge/counters.ts';
import type { LearningEntry } from '../../../../src/core/engine/types.ts';

const db = loadDatabase();
const played = (championId: string, opponentId: string, win: boolean, i = 0): LearningEntry => ({ id: `${championId}${opponentId}${i}`, championId, role: 'TOP', opponentId, enemies: [], items: [], win });

test('the champion shown decides: its known counters come first', () => {
  const bans = suggestBans(db, { role: 'TOP', championId: 'Darius' });
  assert.strictEqual(bans.length, 3);
  assert.ok(COUNTERS.Darius.includes(bans[0].id));
  assert.ok(bans[0].reasons.some((r) => r.key === 'ban.countersYou') && bans[0].evidence >= 2);
});

test('allies, bans already made and the own champion are never suggested', () => {
  const all = suggestBans(db, { role: 'TOP', championId: 'Darius', allyIds: ['Vayne'], excludeIds: ['Quinn'], limit: 200 }).map((b) => b.id);
  assert.deepStrictEqual(['Darius', 'Vayne', 'Quinn'].filter((id) => all.includes(id)), []);
});

test('a champion the player keeps losing to rises, one they beat falls', () => {
  const rank = (history: LearningEntry[]) => suggestBans(db, { role: 'TOP', championId: 'Garen', history, limit: 200 }).findIndex((b) => b.id === 'Jax');
  const games = (win: boolean) => [1, 2, 3, 4].map((i) => played('Garen', 'Jax', win, i));
  assert.ok(rank(games(false)) < rank([]) && rank([]) < rank(games(true)));
});

test('targets: champion shown, then the pool, then the most played in the role', () => {
  const history = [played('Garen', 'Jax', true, 1), played('Garen', 'Jax', true, 2), played('Sion', 'Jax', true, 3)];
  const names = (req: object) => banTargets(db, { role: 'TOP', history, ...req }).map((c) => c.id);
  assert.deepStrictEqual(names({ championId: 'Ornn', pool: { TOP: ['Shen'] } }), ['Ornn']);
  assert.deepStrictEqual(names({ pool: { TOP: ['Shen'] } }), ['Shen']);
  assert.deepStrictEqual(names({}), ['Garen', 'Sion']);
});

test('without anything known the bans are popular champions with low evidence', () => {
  const bans = suggestBans(db, { role: 'MIDDLE' });
  assert.ok(bans.every((b) => b.evidence === 1 && b.reasons[0].key === 'ban.popular'));
});
