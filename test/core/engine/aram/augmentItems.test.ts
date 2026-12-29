// Augments the player marked in ARAM: Mayhem (needs `npm run fetch-data`).
import { test } from 'vitest';
import assert from 'node:assert';
import { loadDatabase } from '../../../helpers.ts';
import { augmentReasons } from '../../../../src/core/engine/aram/augmentItems.ts';
import { recommendBuild } from '../../../../src/core/engine/builds/recommendBuild.ts';
import { AUGMENT_IDS, AUGMENTS } from '../../../../src/core/engine/knowledge/augments.ts';

const db = loadDatabase();
const build = (championId: string, augments: number[] = []) => recommendBuild(db, { championId, aram: true, mayhem: true, augments });
const names = (ids: number[]) => ids.map((id) => db.itemById[id].nameEn);

test('every augment names items and effects that exist on the Howling Abyss', () => {
  const sold = db.items.filter((i) => i.category === 'legendary' && !i.noAram);
  for (const id of AUGMENT_IDS) {
    for (const name of AUGMENTS[id].items || []) assert.ok(sold.some((i) => i.nameEn === name), `${id} ${name}`);
    for (const flag of AUGMENTS[id].flags || []) assert.ok(sold.some((i) => i.features.flags[flag]), `${id} ${flag}`);
    for (const stat of AUGMENTS[id].stats || []) assert.ok(sold.some((i) => stat in i.features.stats), `${id} ${stat}`);
  }
});

test('an item the augment needs enters the build and says why', () => {
  const b = build('Garen', [1152]);
  const heartsteel = db.items.find((i) => i.nameEn === 'Heartsteel')?.id;

  assert.ok(!names(build('Garen').full).includes('Heartsteel'));
  assert.deepStrictEqual(b.core.find((c) => c.id === heartsteel)?.reasons[0], { key: 'build.augment', params: { augment: 1152 } });
  assert.deepStrictEqual(b.augments, [1152]);
});

test('a quest that asks for two items gets both, also when they do not normally go together', () => {
  const full = names(build('Ornn', [1361]).full);

  assert.ok(full.includes('Sunfire Aegis') && full.includes('Hollow Radiance'), full.join());
});

test('an augment never adds items the champion cannot use', () => {
  const b = build('Lux', [1320, 1336]);

  assert.deepStrictEqual(b.full, build('Lux').full);
  assert.deepStrictEqual(b.augments, []);
});

test('on-hit augments bring on-hit items, not Spellblade ones', () => {
  const full = names(build('Jinx', [1107]).full);

  assert.ok(!full.includes('Essence Reaver'), full.join());
  assert.notDeepStrictEqual(full, names(build('Jinx').full));
});

test('unknown augments change nothing, and mana ones only count for champions with mana', () => {
  const manamune = db.items.find((i) => i.nameEn === 'Manamune');
  assert.ok(manamune);
  assert.deepStrictEqual(build('Jinx', [999999]).full, build('Jinx').full);
  assert.strictEqual(augmentReasons(manamune, db.byId.Ezreal, [1056]).length, 1);
  assert.strictEqual(augmentReasons(manamune, db.byId.Garen, [1056]).length, 0);
});

test('no champion is left without a full build by any augment', () => {
  for (const c of db.champions) {
    for (const id of AUGMENT_IDS) {
      const b = build(c.id, [id]);
      assert.strictEqual(new Set(b.full).size, b.boots ? 5 : 6, `${c.id} ${id}`);
    }
  }
}, 60000);
