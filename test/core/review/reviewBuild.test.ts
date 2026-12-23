import { test } from 'vitest';
import assert from 'node:assert';
import { recommendBuild } from '../../../src/core/engine/builds/recommendBuild.ts';
import type { CompactGame, CompactPlayer } from '../../../src/core/matches/types.ts';
import { reviewBuild } from '../../../src/core/review/reviewBuild.ts';
import { loadDatabase } from '../../helpers.ts';

const db = loadDatabase();
const item = (name: string) => db.items.find((i) => i.nameEn === name)!.id;
const CHAMPS = ['Garen', 'LeeSin', 'Ahri', 'Jinx', 'Thresh', 'Darius', 'Vi', 'Syndra', 'Caitlyn', 'Lulu'];
const ROLES = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'SUPPORT'] as const;

function game(items: number[], extra: Partial<CompactGame> = {}): CompactGame {
  const players = CHAMPS.map((champ, i) => ({
    pid: i + 1, champ, team: i < 5 ? 100 : 200, pos: ROLES[i % 5], items: i === 3 ? items : [], k: 4, d: 4, a: 4, level: 16,
  }) as unknown as CompactPlayer);
  return { id: 7, mode: 'CLASSIC', full: true, players, ...extra } as CompactGame;
}
const review = (items: number[], extra = {}) => { const g = game(items, extra); return reviewBuild(db, g, g.players[3]); };

test('recommended items count as planned and leave nothing to suggest', () => {
  const g = game([]);
  const enemies = g.players.slice(5);
  const build = recommendBuild(db, {
    championId: 'Jinx', role: 'BOTTOM', enemyId: 'Caitlyn', enemyIds: enemies.map((p) => p.champ), enemyItems: Object.fromEntries(enemies.map((p) => [p.champ, []])),
    enemyStats: Object.fromEntries(enemies.map((p) => [p.champ, { kills: 4, deaths: 4, assists: 4 }])), enemyLevels: Object.fromEntries(enemies.map((p) => [p.champ, 16])),
  });
  const r = review(build.full.slice(0, 3))!;
  assert.ok(r.bought.every((b) => b.verdict === 'planned'));
  assert.deepStrictEqual(r.missing, []);
});

test('an unfit item is marked and one recommended item is offered in its place', () => {
  const r = review([item("Rabadon's Deathcap")])!;
  assert.strictEqual(r.bought[0].verdict, 'other');
  assert.strictEqual(r.missing.length, 1);
});

test('nothing is suggested that cannot be held with an item worth keeping', () => {
  const r = review([item("Lord Dominik's Regards"), item("Rabadon's Deathcap"), item('Void Staff')])!;
  // One of the champion's usual items, though these enemies call for others.
  assert.notStrictEqual(r.bought[0].verdict, 'other');
  assert.ok(!r.missing.some((m) => m.id === item('Mortal Reminder')));
});

test('Muramana counts as the Manamune it was bought as', () => {
  assert.strictEqual(review([3042])!.bought[0].id, item('Manamune'));
});

test('no comparison without finished items or in modes without a build', () => {
  assert.strictEqual(review([1036]), null);
  assert.strictEqual(review([item('Infinity Edge')], { mode: 'CHERRY' }), null);
});

test('ARAM and Mayhem builds are compared without a lane', () => {
  const g = game([item('Infinity Edge')], { mode: 'KIWI' });
  const laneless = { ...g, players: g.players.map((p) => ({ ...p, pos: null })) };

  assert.strictEqual(reviewBuild(db, laneless, laneless.players[3])?.bought[0].verdict, 'planned');
});
