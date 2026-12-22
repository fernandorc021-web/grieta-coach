import { test } from 'vitest';
import assert from 'node:assert';
import { fixture } from '../../../helpers.ts';
import { Collector, newState, type CollectorOptions } from '../../../../src/core/stats/collector/Collector.ts';
import type { RiotApi } from '../../../../src/core/stats/collector/RiotApi.ts';
import { rawMatch } from '../matchFixture.ts';

// Two players in GOLD I of each server; both played the shared match.
function fakeApi() {
  const fetched: string[] = [];
  const api = fixture<RiotApi>({
    async players(platform: string, _tier: string, division: string, page: number) { return division === 'I' && page === 1 ? [`${platform}-a`, `${platform}-b`] : []; },
    async matchIds(platform: string, puuid: string) { return [`${platform}_shared`, `${puuid}_own`]; },
    async match(_platform: string, id: string) { fetched.push(id); return rawMatch({ version: id.startsWith('LA1-b') ? '16.23.1.1' : '16.24.1.1' }); },
  });
  return { api, fetched };
}
const options = (extra: Partial<CollectorOptions> = {}): CollectorOptions => ({ platforms: ['LA2', 'LA1'], tiers: ['GOLD'], since: 0, ...extra });

test('every match is fetched once, servers take turns and the walk ends', async () => {
  const { api, fetched } = fakeApi();
  const state = newState('16.24');
  await new Collector(api, state, options()).run();
  assert.deepStrictEqual(fetched, ['LA2_shared', 'LA2-a_own', 'LA1_shared', 'LA1-a_own', 'LA2-b_own', 'LA1-b_own']);
  assert.strictEqual(state.stats.matches, 5);
  assert.deepStrictEqual([state.stats.platforms, state.stats.tiers], [['LA1', 'LA2'], ['GOLD']]);
});

test('a match of an older patch ends the player, a newer one does not', async () => {
  const versions: Record<string, string> = { new: '16.25.1.1', now: '16.24.1.1', old: '16.23.1.1', older: '16.22.1.1' };
  const fetched: string[] = [];
  const api = fixture<RiotApi>({
    async players(_p: string, _t: string, division: string, page: number) { return division === 'I' && page === 1 ? ['a'] : []; },
    async matchIds() { return Object.keys(versions); },
    async match(_p: string, id: string) { fetched.push(id); return rawMatch({ version: versions[id] }); },
  });
  const state = newState('16.24');
  let asked = 0;
  await new Collector(api, state, options({ platforms: ['LA2'], shouldStop: () => (asked += 1) > 12 })).run();
  assert.deepStrictEqual([fetched.slice(0, 3), state.stats.matches], [['new', 'now', 'old'], 1]);
});

test('a stopped run continues without counting a match twice, and keeps no player', async () => {
  const { api, fetched } = fakeApi();
  const state = newState('16.24');
  const first = new Collector(api, state, options({ shouldStop: () => state.stats.matches >= 2 }));
  await first.run();
  const saved = JSON.parse(JSON.stringify(first.snapshot()));
  assert.strictEqual(saved.stats.matches, 2);
  assert.ok(!JSON.stringify(saved.stats).includes('LA2-a'));
  await new Collector(api, { ...saved, page: 1 }, options()).run();
  assert.strictEqual(new Set(fetched).size, fetched.length);
  assert.strictEqual(saved.stats.matches, 5);
});
