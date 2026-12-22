// The three main options of the draft and their evidence (needs `npm run fetch-data`).
import { test } from 'vitest';
import assert from 'node:assert';
import { loadDatabase } from '../../../helpers.ts';
import { capByEvidence, evidenceOf } from '../../../../src/core/engine/counters/evidence.ts';
import { pickOptions } from '../../../../src/core/engine/counters/pickOptions.ts';
import { suggestCounters, type CounterRequest } from '../../../../src/core/engine/counters/suggestCounters.ts';
import { COUNTERS } from '../../../../src/core/engine/knowledge/counters.ts';

const db = loadDatabase();
const options = (req: CounterRequest) => pickOptions(db, suggestCounters(db, { ...req, limit: Infinity }), req);

test('with an opponent and allies there are three different champions', () => {
  const o = options({ role: 'TOP', enemyId: 'Darius', enemyIds: ['Darius'], allyIds: ['Viego', 'Zed', 'Ezreal', 'Lulu'] });
  assert.deepStrictEqual(o.map((x) => x.kind), ['counter', 'team', 'safe']);
  assert.strictEqual(new Set(o.map((x) => x.pick.id)).size, 3);
  assert.ok(COUNTERS.Darius.includes(o[0].pick.id));
  assert.ok(o[1].pick.parts.team > 0);
  assert.ok(o[1].pick.teamReasons.includes(o[1].reasons[0]));
  assert.strictEqual(o[1].reasons.length, o[1].pick.reasons.length);
  assert.ok(o.every((x) => x.pick.parts.lane >= 0));
});

test('kinds with nothing to say are left out', () => {
  assert.deepStrictEqual(options({ role: 'MIDDLE' }).map((x) => x.kind), ['safe']);
  assert.deepStrictEqual(pickOptions(db, []), []);
});

test('the safe option follows the pool of the player', () => {
  const o = options({ role: 'TOP', pool: { TOP: ['Garen'] } });
  assert.strictEqual(o.find((x) => x.kind === 'safe')!.pick.id, 'Garen');
});

test('off-meta picks are only offered to who plays them', () => {
  const safe = (pool?: Record<string, string[]>) => options({ role: 'BOTTOM', pool }).find((x) => x.kind === 'safe')!.pick.id;
  assert.ok((db.byId[safe()].positionRates?.BOTTOM || 0) > 1);
  assert.strictEqual(safe({ BOTTOM: ['Swain'] }), 'Swain');
});

test('evidence grows with known matchups and games, and general rules alone stay below the top', () => {
  const known = [{ key: 'reason.knownCounter', delta: 20 }];
  assert.deepStrictEqual([evidenceOf([], 0), evidenceOf(known, 0), evidenceOf([], 3), evidenceOf(known, 3), evidenceOf([], 10)], [1, 2, 2, 3, 3]);
  assert.deepStrictEqual([capByEvidence(95, 1), capByEvidence(95, 2), capByEvidence(120, 3)], [80, 95, 100]);
});
