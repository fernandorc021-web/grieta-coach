import { test } from 'vitest';
import assert from 'node:assert';
import { ITEM_GROUPS, sameGroup } from '../../../../src/core/engine/builds/itemGroups.ts';
import { recommendBuild } from '../../../../src/core/engine/builds/recommendBuild.ts';
import { loadDatabase } from '../../../helpers.ts';

const db = loadDatabase();

test('every listed item is a finished item of the database', () => {
  for (const id of Object.values(ITEM_GROUPS).flat()) assert.strictEqual(db.itemById[id]?.category, 'legendary', String(id));
});

test('no recommended build holds two items of one group', () => {
  const tanks = ['Malphite', 'Rammus', 'Ornn', 'Sion', 'Leona'];
  for (const c of db.champions) {
    for (const enemyIds of [[], tanks]) {
      const { full } = recommendBuild(db, { championId: c.id, enemyIds });
      for (const a of full) for (const b of full) assert.ok(a === b || !sameGroup(a, b), `${c.id}: ${a} + ${b}`);
    }
  }
});
