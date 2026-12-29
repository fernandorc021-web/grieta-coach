// The support quest item: by champion, by enemy team, and only for supports (needs `npm run fetch-data`).
import { test } from 'vitest';
import assert from 'node:assert';
import { loadDatabase } from '../../../helpers.ts';
import { recommendBuild } from '../../../../src/core/engine/builds/recommendBuild.ts';
import type { BuildRequest } from '../../../../src/core/engine/types.ts';

const db = loadDatabase();
const pick = (championId: string, more: Partial<BuildRequest> = {}) => recommendBuild(db, { championId, role: 'SUPPORT', ...more }).support;
const name = (championId: string, enemyIds: string[] = []) => db.itemById[pick(championId, { enemyIds })?.id || 0]?.nameEn;

test('each kind of support gets the item its kit triggers', () => {
  assert.strictEqual(name('Lulu'), 'Dream Maker');
  assert.strictEqual(name('Nautilus'), 'Celestial Opposition');
  assert.strictEqual(name('Xerath'), "Zaz'Zak's Realmspike");
  assert.strictEqual(name('Braum'), 'Solstice Sleigh');
  assert.strictEqual(name('Camille'), 'Bloodsong');
  for (const c of db.champions) {
    const s = pick(c.id);
    assert.ok(s && s.id !== s.alternative, c.id);
  }
});

test('the enemy team can call for the alternative', () => {
  const burst = ['Zed', 'Khazix', 'Leblanc', 'Rengar', 'Pyke'];
  assert.strictEqual(name('Leona', ['Garen', 'Vi', 'Orianna', 'Jinx', 'Lulu']), 'Bloodsong');
  assert.strictEqual(name('Leona', burst), 'Celestial Opposition');
  assert.strictEqual(pick('Leona', { enemyIds: burst })?.reasons[0].key, 'support.vsBurst');
  assert.strictEqual(name('Morgana', ['Ornn', 'Sejuani', 'Malphite', 'Jinx', 'Leona']), "Zaz'Zak's Realmspike");
});

test('only supports on the Rift choose, once the quest ends and until they have', () => {
  assert.strictEqual(recommendBuild(db, { championId: 'Leona', aram: true }).support, null);
  assert.strictEqual(recommendBuild(db, { championId: 'Jinx', role: 'BOTTOM' }).support, null);
  assert.deepStrictEqual([pick('Lulu', { ownedItems: [3865] })?.ready, pick('Lulu', { ownedItems: [3867] })?.ready], [false, true]);
  const done = pick('Lulu', { ownedItems: [3870] });
  assert.ok(done?.chosen && !done.ready);
});
