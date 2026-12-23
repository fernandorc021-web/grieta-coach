// The champions' own item lists: complete, buyable together, and what the build is made of, while
// the enemy team still changes it (needs `npm run fetch-data`).
import { test } from 'vitest';
import assert from 'node:assert';
import { loadDatabase } from '../../../helpers.ts';
import { ITEMS, knownItems } from '../../../../src/core/engine/knowledge/items.ts';
import { conflicts } from '../../../../src/core/engine/builds/itemScoring.ts';
import { recommendBuild } from '../../../../src/core/engine/builds/recommendBuild.ts';

const db = loadDatabase();
const legendary = Object.fromEntries(db.items.filter((i) => i.category === 'legendary').map((i) => [i.nameEn, i]));
const names = (ids: number[]) => ids.map((id) => db.itemById[id].nameEn);
const each = (fn: (id: string, role: (typeof db.champions)[0]['positions'][0]) => void) => db.champions.forEach((c) => c.positions.forEach((role) => fn(c.id, role)));

test('every champion has a list of existing items that can be held together', () => {
  for (const id of Object.keys(ITEMS)) assert.ok(db.byId[id], id);
  each((id, role) => {
    const list = knownItems(id, role);
    assert.ok(list.length >= 5, `${id} ${role}`);
    for (const name of list) assert.ok(legendary[name], `${id}: ${name}`);
    const five = list.slice(0, 5).map((name) => legendary[name]);
    five.forEach((item, i) => assert.ok(!conflicts(item, five.slice(0, i)), `${id} ${role}: ${item.nameEn}`));
  });
});

test('without enemies the build is the champion\'s own, in its order', () => {
  each((id, role) => {
    const b = recommendBuild(db, { championId: id, role });
    const list = knownItems(id, role);
    assert.deepStrictEqual(names(b.core.map((c) => c.id)), list.slice(0, 3), `${id} ${role}`);
    assert.deepStrictEqual(names(b.full).slice(0, 5), list.slice(0, 5), `${id} ${role}`);
  });
});

test('champions of one class no longer share a build', () => {
  const builds = new Set(db.champions.map((c) => names(recommendBuild(db, { championId: c.id, role: c.positions[0] }).full).join()));
  assert.ok(builds.size > 100, `${builds.size} builds`);
});

test('the enemies still change the last items', () => {
  const full = (id: string, enemyIds: string[]) => recommendBuild(db, { championId: id, enemyIds }).full.map((i) => db.itemById[i]);
  const healers = ['Aatrox', 'Soraka', 'Vladimir', 'Warwick', 'Yuumi'];
  for (const id of ['Jinx', 'Ahri', 'Darius']) assert.ok(full(id, healers).some((i) => i.features.flags.grievous), id);
  assert.ok(full('Jinx', ['Yasuo', 'MasterYi', 'Tryndamere', 'Draven', 'Pyke']).some((i) => i.nameEn === 'Guardian Angel'));
});

test('no item of the other damage type is offered, Cassiopeia gets six items and no boots', () => {
  const cass = recommendBuild(db, { championId: 'Cassiopeia', role: 'MIDDLE', enemyIds: ['Malphite', 'Sejuani', 'Ornn'] });
  assert.strictEqual(cass.boots, null);
  assert.strictEqual(cass.full.length, 6);
  for (const s of [...cass.full, ...cass.situational.map((x) => x.id)]) assert.ok(!db.itemById[s].features.stats.ad, db.itemById[s].nameEn);
  const aram = recommendBuild(db, { championId: 'Cassiopeia', aram: true });
  assert.ok(!names(aram.starters.map((s) => s.id)).includes('Boots'));
});
