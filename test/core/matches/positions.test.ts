// Roles of finished games when the client's lanes are wrong (needs `npm run fetch-data`).
import { test } from 'vitest';
import assert from 'node:assert';
import { fixture, loadDatabase } from '../../helpers.ts';
import { withPositions } from '../../../src/core/matches/positions.ts';
import type { CompactGame } from '../../../src/core/matches/types.ts';

const db = loadDatabase();
const SUPPORT_ITEM = 3870;
type Row = [champ: string, pos: string | null, extra?: 'smite' | 'support'];
const game = (rows: Row[], mode = 'CLASSIC') => fixture<CompactGame>({
  id: 1, mode, players: rows.map(([champ, pos, extra], i) => ({ pid: i + 1, team: 100, champ, pos, spells: extra === 'smite' ? [4, 11] : [4, 14], items: extra === 'support' ? [SUPPORT_ITEM] : [] })),
});
const roles = (g: CompactGame) => g.players.map((p) => p.pos);
const ALL = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'SUPPORT'];

test('a top laner reported as a second jungler goes back to top', () => {
  const g = withPositions(db, game([['Darius', 'JUNGLE'], ['Amumu', 'JUNGLE', 'smite'], ['Akali', 'MIDDLE'], ['Caitlyn', 'BOTTOM'], ['Karma', 'SUPPORT', 'support']]));
  assert.deepStrictEqual(roles(g), ALL);
});

test('a team without lanes is read from Smite, the support item and the champions', () => {
  const g = withPositions(db, game([['Shen', null], ['Udyr', null, 'smite'], ['TwistedFate', null], ['Lucian', null], ['Leona', null, 'support']]));
  assert.deepStrictEqual(roles(g), ALL);
});

test('a second wrong lane in the same team is corrected too', () => {
  const g = withPositions(db, game([['Gangplank', 'JUNGLE'], ['Ambessa', 'JUNGLE', 'smite'], ['Orianna', 'TOP'], ['Vayne', 'BOTTOM'], ['Nami', 'SUPPORT', 'support']]));
  assert.deepStrictEqual(roles(g), ALL);
});

test('plausible lanes, off-role picks included, and other modes stay as they are', () => {
  const offRole = game([['Vayne', 'TOP'], ['Viego', 'JUNGLE', 'smite'], ['Galio', 'MIDDLE'], ['Ezreal', 'BOTTOM'], ['Morgana', 'SUPPORT', 'support']]);
  assert.strictEqual(withPositions(db, offRole), offRole);
  const aram = game([['Darius', null], ['Amumu', null]], 'ARAM');
  assert.strictEqual(withPositions(db, aram), aram);
});

test('a player known alone is no jungler without Smite', () => {
  assert.deepStrictEqual(roles(withPositions(db, game([['Darius', 'JUNGLE']]))), ['TOP']);
  assert.deepStrictEqual(roles(withPositions(db, game([['Udyr', null, 'smite']]))), ['JUNGLE']);
  assert.deepStrictEqual(roles(withPositions(db, game([['Ahri', 'MIDDLE']]))), ['MIDDLE']);
});

test('correcting a game twice changes nothing more', () => {
  const once = withPositions(db, game([['Darius', 'JUNGLE'], ['Amumu', 'JUNGLE', 'smite'], ['Akali', 'MIDDLE'], ['Caitlyn', 'BOTTOM'], ['Karma', 'SUPPORT']]));
  assert.strictEqual(withPositions(db, once), once);
});
