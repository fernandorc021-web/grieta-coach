// Comparing the ARAM bench: kit, team needs and the player's own games (needs `npm run fetch-data`).
import { test } from 'vitest';
import assert from 'node:assert';
import { loadDatabase } from '../../../helpers.ts';
import es from '../../../../src/lang/es.json';
import { ARAM_RULES } from '../../../../src/core/engine/aram/aramTraits.ts';
import { rankBench, type BenchRequest } from '../../../../src/core/engine/aram/rankBench.ts';
import type { LearningEntry } from '../../../../src/core/engine/types.ts';

const db = loadDatabase();
const rank = (req: Partial<BenchRequest>) => rankBench(db, { current: null, options: [], allyIds: [], ...req });
const keys = (id: string, req: Partial<BenchRequest>) => rank({ options: [id], ...req })[0].reasons.map((r) => r.key);
const games = (championId: string, wins: number, total: number): LearningEntry[] => Array.from({ length: total }, (_, i) => ({ id: `${championId}${i}`, championId, opponentId: null, enemies: [], items: [], win: i < wins }));

test('the player\'s champion is compared with the bench once, unknown champions are left out', () => {
  const picks = rank({ current: 'Zed', options: ['Ziggs', 'Zed', 'Nobody'] });

  assert.deepStrictEqual(picks.map((p) => [p.id, p.current]), [['Ziggs', false], ['Zed', true]]);
});

test('a team without a front line or magic damage values who brings it', () => {
  const allyIds = ['Jinx', 'Caitlyn', 'Zed', 'Ezreal'];

  assert.ok(keys('Malphite', { allyIds }).includes('reason.needFrontline'));
  assert.ok(keys('Ziggs', { allyIds }).includes('reason.teamNeedsAP'));
  assert.ok(keys('Jinx', { allyIds: ['Garen', 'Leona'] }).includes('aram.teamNeedsRange'));
  assert.ok(keys('Malphite', { allyIds: ['Ornn', 'Leona', 'Jinx'] }).includes('aram.enoughFrontline'));
});

test('general rules alone never look certain; own games add evidence and move the score', () => {
  const plain = rank({ options: ['Ziggs'] })[0];
  const won = rank({ options: ['Ziggs'], history: games('Ziggs', 9, 10) })[0];
  const lost = rank({ options: ['Ziggs'], history: games('Ziggs', 1, 10) })[0];

  assert.deepStrictEqual([plain.evidence, won.evidence], [1, 3]);
  assert.ok(lost.score < plain.score && plain.score < won.score);
  for (const p of rank({ options: db.champions.map((c) => c.id), allyIds: ['Jinx', 'Zed'] })) assert.ok(p.score >= 0 && p.score <= 80, `${p.id} ${p.score}`);
});

test('every rule has its text and applies to some champion, never to most of them', () => {
  for (const [key, , applies] of ARAM_RULES) {
    assert.ok(key in es, key);
    const n = db.champions.filter(applies).length;
    assert.ok(n >= 3 && n < db.champions.length / 2, `${key}: ${n}`);
  }
});
