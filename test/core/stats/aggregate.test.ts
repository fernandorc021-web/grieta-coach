import { test } from 'vitest';
import assert from 'node:assert';
import { addMatch, emptyStats, patchOf } from '../../../src/core/stats/aggregate.ts';
import { parseStats } from '../../../src/core/stats/parseStats.ts';
import { rawMatch } from './matchFixture.ts';

test('a match adds champions, lane pairs from the lower key and bans', () => {
  const s = emptyStats('16.24');
  assert.ok(addMatch(s, rawMatch({ bans: [99, 99, -1] })));
  assert.ok(addMatch(s, rawMatch({ blue: [11, 2, 3, 4, 5], red: [1, 12, 13, 14, 15] })));
  assert.deepStrictEqual(s.roles.TOP.champions, { 1: [2, 1], 11: [2, 1] });
  assert.deepStrictEqual(s.roles.TOP.pairs, { '1:11': [2, 1] });
  assert.deepStrictEqual(s.roles.SUPPORT.pairs, { '5:15': [2, 2] });
  assert.deepStrictEqual([s.matches, s.bans], [2, { 99: 1 }]);
});

test('other patches, remakes and matches without five roles do not count', () => {
  const s = emptyStats('16.24');
  for (const shape of [{ version: '16.23.1.1' }, { duration: 200 }, { remake: true }, { positions: ['TOP', 'TOP', 'MIDDLE', 'BOTTOM', 'UTILITY'] }, { positions: ['TOP', '', 'MIDDLE', 'BOTTOM', 'UTILITY'] }]) {
    assert.strictEqual(addMatch(s, rawMatch(shape)), false);
  }
  assert.strictEqual(addMatch(s, null), false);
  assert.strictEqual(s.matches, 0);
  assert.strictEqual(patchOf('16.24.735.1234'), '16.24');
});

test('a mirror lane counts for the champion but is no matchup', () => {
  const s = emptyStats('16.24');
  addMatch(s, rawMatch({ red: [1, 12, 13, 14, 15] }));
  assert.deepStrictEqual([s.roles.TOP.champions, s.roles.TOP.pairs], [{ 1: [2, 1] }, {}]);
});

test('a written file is read back; damaged ones are refused', () => {
  const s = emptyStats('16.24', ['LA2'], ['GOLD']);
  addMatch(s, rawMatch());
  assert.deepStrictEqual(parseStats(JSON.stringify(s)), s);
  const damaged = [null, '', '{', '[]', JSON.stringify({ ...s, schema: 99 }), JSON.stringify({ ...s, roles: {} }), JSON.stringify({ ...s, bans: { 1: 'x' } }),
    JSON.stringify({ ...s, roles: { ...s.roles, TOP: { champions: { 1: [1, 5] }, pairs: {} } } })];
  for (const text of damaged) assert.strictEqual(parseStats(text), null);
});
