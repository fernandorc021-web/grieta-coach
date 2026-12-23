// Builds, spells and team plans for ARAM (needs `npm run fetch-data`).
import { test } from 'vitest';
import assert from 'node:assert';
import { loadDatabase } from '../../../helpers.ts';
import { recommendBuild } from '../../../../src/core/engine/builds/recommendBuild.ts';
import { teamNotes } from '../../../../src/core/engine/team/teamNotes.ts';
import { toItemSet } from '../../../../src/core/lcu/itemsets.ts';

const db = loadDatabase();
const aram = (championId: string) => recommendBuild(db, { championId, aram: true });
const spell = (id: number) => db.summoners.find((s) => s.id === id)?.key;

test('every champion gets a full ARAM build it can buy there', () => {
  for (const c of db.champions) {
    const b = aram(c.id);
    const ids = [...b.order, ...b.situational.map((s) => s.id), ...b.starters.map((s) => s.id)];
    assert.strictEqual(b.full.length, b.boots ? 5 : 6, c.id);
    assert.deepStrictEqual(ids.filter((id) => db.itemById[id].noAram), [], c.id);
    assert.ok(b.starters.reduce((gold, s) => gold + db.itemById[s.id].gold.total * s.count, 0) <= 1400, c.id);
    assert.ok(b.spells.ids.length === 2 && b.spells.ids.every((id) => !['SummonerSmite', 'SummonerTeleport'].includes(spell(id) || '')), c.id);
  }
});

test('starting items and spells follow how the champion fights', () => {
  const start = (id: string) => db.itemById[aram(id).starters[0].id].nameEn;

  assert.deepStrictEqual(['Leona', 'Lux', 'Jinx', 'Zed'].map(start), ["Guardian's Horn", "Guardian's Orb", "Guardian's Hammer", "Guardian's Blade"]);
  assert.deepStrictEqual(['Leona', 'Zed', 'Lux'].map((id) => spell(aram(id).spells.ids[1])), ['SummonerSnowball', 'SummonerSnowball', 'SummonerDot']);
});

test('there is no lane opponent, and the Rift build does not change', () => {
  assert.strictEqual(recommendBuild(db, { championId: 'Jinx', enemyId: 'Draven', aram: true }).enemyId, null);
  assert.ok(!recommendBuild(db, { championId: 'Jinx', role: 'BOTTOM' }).aram);
});

test('the ARAM item set has its own map and leaves the Rift one alone', () => {
  const names = { start: 'a', boots: 'b', core: 'c', situational: 'd', full: 'e' };
  const rift = toItemSet(recommendBuild(db, { championId: 'Jinx' }), 222, 'Jinx', names);
  const abyss = toItemSet(aram('Jinx'), 222, 'Jinx', names);

  assert.deepStrictEqual([rift.associatedMaps, abyss.associatedMaps], [[11], [12]]);
  assert.notStrictEqual(rift.uid, abyss.uid);
});

test('ARAM plans never talk about side lanes, and tips about the jungle disappear', () => {
  const query = { me: { championId: 'Fiora' }, allies: ['Yasuo', 'Tryndamere', 'LeeSin'].map((championId) => ({ championId })) };
  const rift = teamNotes(db, query);
  const abyss = teamNotes(db, { ...query, aram: true });

  assert.strictEqual(rift.composition.allies?.style, 'SPLIT');
  assert.notStrictEqual(abyss.composition.allies?.style, 'SPLIT');
  assert.ok(abyss.composition.allies?.plan.every((p) => p.key.startsWith('comp.aram.')));
  assert.ok(abyss.allyTips.every((a) => a.role === null && a.tips.every((tip) => tip.key !== 'tip.playForGanks')));
});
