// Practice Tool and custom games: no assigned roles and possibly no enemies at all; the Draft,
// loading screen and match features still answer (needs `npm run fetch-data`).
import { test } from 'vitest';
import assert from 'node:assert';
import { loadDatabase } from '../../helpers.ts';
import { championList, choosingCard, normalizeSession } from '../../../src/core/lcu/champselect.ts';

const db = loadDatabase();
const keyOf = (id) => Number(db.byId[id].key);

// Champion select of the Practice Tool: the player alone, no assigned position, no enemies.
const practiceSelect = { localPlayerCellId: 0, myTeam: [{ cellId: 0, championId: keyOf('Ahri'), assignedPosition: '' }], theirTeam: [], actions: [] };

test('a champion select without assigned positions gives members without a role', () => {
  const draft = normalizeSession(practiceSelect, db);

  assert.deepStrictEqual([draft.myTeam[0].role, draft.myTeam[0].isMe, draft.theirTeam.length], [null, true, 0]);
});

test('the ban is pending until the player completes it', () => {
  const withBan = (completed: boolean) => normalizeSession({ ...practiceSelect, actions: [[{ type: 'ban', actorCellId: 0, championId: 0, completed }, { type: 'ban', actorCellId: 5, championId: 0, completed: false }]] }, db);

  assert.deepStrictEqual([withBan(false)!.banPending, withBan(true)!.banPending, normalizeSession(practiceSelect, db)!.banPending], [true, false, false]);
});

test('the ARAM bench is read only when the mode has one', () => {
  const bench = { benchChampions: [{ championId: keyOf('Ziggs') }, { championId: 0 }] };

  assert.deepStrictEqual(normalizeSession({ ...practiceSelect, ...bench, benchEnabled: true }, db)!.bench, ['Ziggs']);
  assert.deepStrictEqual(normalizeSession({ ...practiceSelect, ...bench, benchEnabled: false }, db)!.bench, []);
  assert.deepStrictEqual(championList([keyOf('Lux'), { championId: keyOf('Zed') }, -1, null], db), ['Lux', 'Zed']);
});

test('the cards matter until the player settles on one', () => {
  const choosing = (championId: number, phase: string) => choosingCard(normalizeSession({ ...practiceSelect, timer: { phase }, myTeam: [{ cellId: 0, championId }] }, db)!);

  assert.deepStrictEqual([choosing(0, 'BAN_PICK'), choosing(keyOf('Lux'), 'BAN_PICK'), choosing(keyOf('Lux'), 'FINALIZATION')], [true, true, false]);
});
