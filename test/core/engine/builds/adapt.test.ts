// Builds that answer the enemy team: its damage type, its tanks, an enemy far ahead, and what it
// will have later on (needs `npm run fetch-data`).
import { test } from 'vitest';
import assert from 'node:assert';
import { loadDatabase } from '../../../helpers.ts';
import { recommendBuild } from '../../../../src/core/engine/builds/recommendBuild.ts';
import { expectedDefence } from '../../../../src/core/engine/live/expectedDefence.ts';
import type { BuildRequest } from '../../../../src/core/engine/types.ts';

const db = loadDatabase();
const AP = ['Vladimir', 'Lillia', 'Syndra', 'Karthus', 'Lux'];
const AD = ['Darius', 'LeeSin', 'Zed', 'Jinx', 'Pyke'];
const TANKS = ['Ornn', 'Sejuani', 'Malphite', 'Jinx', 'Leona'];
const MIXED = ['Garen', 'LeeSin', 'Syndra', 'Jinx', 'Thresh'];
const id = (name: string) => db.items.find((i) => i.nameEn === name)?.id as number;
const items = (championId: string, enemyIds: string[], more: Partial<BuildRequest> = {}) => recommendBuild(db, { championId, enemyIds, ...more })
  .full.map((i) => db.itemById[i]);
const count = (list: { features: { stats: Record<string, number> } }[], stat: string) => list.filter((i) => i.features.stats[stat] > 0).length;

test('against a team of one damage type nobody buys the other resistance to survive', () => {
  for (const c of ['Zed', 'Jinx', 'Ezreal', 'Vayne', 'Caitlyn']) {
    assert.ok(!items(c, AP).some((i) => i.nameEn === 'Guardian Angel'), c);
  }
  assert.ok(items('Zed', AP).some((i) => i.nameEn === 'Maw of Malmortius'));
  assert.strictEqual(items('Malphite', AD).filter((i) => i.features.stats.mr && !i.features.stats.armor).length, 0);
});

test('tanks build around the damage they will take', () => {
  for (const c of ['Malphite', 'Ornn', 'Leona', 'Sejuani']) {
    assert.ok(count(items(c, AP), 'mr') > count(items(c, AD), 'mr'), c);
    assert.ok(count(items(c, AP), 'mr') >= 3, c);
  }
});

test('many tanks bring penetration or damage on their health forward', () => {
  const place = (enemies: string[]) => items('Jinx', enemies).findIndex((i) => i.nameEn === "Lord Dominik's Regards");

  assert.ok(place(TANKS) >= 0 && place(TANKS) <= 3);
  assert.ok(items('Ahri', TANKS).some((i) => i.nameEn === 'Void Staff'));
});

test('one AP enemy far ahead gets one item against them, not two', () => {
  const stats = Object.fromEntries(MIXED.map((e) => [e, e === 'Syndra' ? { kills: 12, deaths: 1, assists: 5 } : { kills: 1, deaths: 5, assists: 2 }]));
  const more = { enemyStats: stats, enemyItems: { Syndra: [id("Rabadon's Deathcap")] }, enemyLevels: Object.fromEntries(MIXED.map((e) => [e, 11])), ownedItems: [] };
  const even = items('Ezreal', MIXED, { ...more, enemyStats: {}, enemyItems: {} });
  const build = recommendBuild(db, { championId: 'Ezreal', enemyIds: MIXED, ...more });

  assert.strictEqual(count(even, 'mr'), 0);
  assert.strictEqual(count(build.full.map((i) => db.itemById[i]), 'mr'), 1);
  assert.ok([...build.core, ...build.situational].some((i) => i.reasons.some((r) => r.key === 'build.mrFed' && r.params?.enemy === 'Syndra')));
});

test('the enemies are expected to finish what their champions usually buy', () => {
  const tanks = expectedDefence(db, { enemyIds: TANKS });
  const mages = expectedDefence(db, { enemyIds: AP });
  assert.ok(tanks?.expected && mages);
  assert.ok(tanks.armor > mages.armor + 40 && tanks.hp > mages.hp);
  assert.strictEqual(expectedDefence(db, { enemyIds: [] }), undefined);
});

test('a team that heals a lot gets Grievous Wounds from those who can carry it', () => {
  const healers = ['Aatrox', 'Warwick', 'Vladimir', 'Samira', 'Soraka'];

  for (const c of ['Ahri', 'Jinx', 'Zed', 'Lux']) assert.ok(items(c, healers).some((i) => i.features.flags.grievous), c);
});
