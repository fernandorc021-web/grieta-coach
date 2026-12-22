// Game mode gating, match roster with ranks and its merge into live data (needs `npm run fetch-data`).
import { test } from 'vitest';
import assert from 'node:assert';
import { loadDatabase } from '../../helpers.ts';
import { LcuWatcher } from '../../../src/core/lcu/LcuWatcher.ts';

const db = loadDatabase();
const session = (id, extra = {}) => ({ gameData: { queue: { id, gameMode: id === 450 ? 'ARAM' : 'CLASSIC' }, ...extra } });

// A custom game as the gameflow session reports it: no queue id, map and game mode on the queue.
const customSession = (mapId, gameMode) => ({ gameData: { isCustomGame: true, queue: { id: -1, mapId, gameMode } }, map: { id: mapId, gameMode } });

test('the watcher roster takes the role the player chooses in Draft later', () => {
  const sent = [];
  const watcher = new LcuWatcher({ getDb: () => null, getPuuid: () => 'me', send: (channel, payload) => sent.push([channel, payload]) });
  watcher.setRoster([{ puuid: 'me', championId: 'Ahri', team: 'ORDER', position: null, rank: null }]);

  watcher.setMyRole('JUNGLE');

  assert.strictEqual(watcher.roster[0].position, 'JUNGLE');
  assert.deepStrictEqual(sent.at(-1), ['lcu:roster', watcher.roster]);
});

// A connected client in ARAM champion select; `cards` answers the champion cards request.
async function aramSelect(cards: () => Promise<unknown>) {
  const drafts = [];
  let onEvent, onStatus;
  const lcu = {
    start() {}, onStatus(fn) { onStatus = fn; }, onEvent(fn) { onEvent = fn; }, request: async () => null,
    async get(endpoint) {
      if (endpoint.endsWith('subset-champion-list')) return cards();
      if (endpoint.endsWith('gameflow-phase')) return 'ChampSelect';
      if (endpoint === '/lol-gameflow/v1/session') return { gameData: { queue: { id: 450, gameMode: 'ARAM' } } };
      throw new Error('not found');
    },
  };
  const watcher = new LcuWatcher({ lcu, getDb: () => db, getPuuid: () => 'me', send: (channel, payload) => { if (channel === 'lcu:draft' && payload) drafts.push(payload); } });
  onStatus({ connected: true });
  await new Promise((done) => { setTimeout(done, 5); });
  const update = (championId, bench = []) => onEvent({ uri: '/lol-champ-select/v1/session', eventType: 'Update', data: {
    gameId: 1, localPlayerCellId: 0, benchEnabled: true, benchChampions: bench.map((id) => ({ championId: db.byId[id].key })), theirTeam: [],
    myTeam: [{ cellId: 0, championId: championId ? db.byId[championId].key : 0, assignedPosition: '' }], actions: [],
  } });
  return { watcher, drafts, update };
}

test('ARAM shows the cards and the bench, and gives nobody a role', async () => {
  const { watcher, update } = await aramSelect(async () => [db.byId.Lux.key, db.byId.Zed.key]);
  watcher.setMyRole('JUNGLE');
  watcher.setRoster([{ puuid: 'me', championId: 'Lux', team: 'ORDER', position: null, rank: null }]);

  update(null, ['Ziggs']);
  await new Promise((done) => { setTimeout(done, 5); });

  assert.deepStrictEqual([watcher.draft.cards, watcher.draft.bench, watcher.draft.allyRoles], [['Lux', 'Zed'], ['Ziggs'], {}]);
  assert.strictEqual(watcher.roster[0].position, null);
});

test('a slow answer never brings back an older champion select', async () => {
  let calls = 0;
  const { watcher, update } = await aramSelect(() => new Promise((done) => { calls += 1; setTimeout(() => done([]), calls === 1 ? 30 : 1); }));

  update('Lux');
  update('Zed');
  await new Promise((done) => { setTimeout(done, 60); });

  assert.strictEqual(watcher.draft.myTeam[0].championId, 'Zed');
});
