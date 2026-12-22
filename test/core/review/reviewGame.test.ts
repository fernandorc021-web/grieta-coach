import { test } from 'vitest';
import assert from 'node:assert';
import type { CompactGame, CompactPlayer } from '../../../src/core/matches/types.ts';
import { highlights, reviewGame } from '../../../src/core/review/reviewGame.ts';

const ROLES = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'SUPPORT'] as const;

// Ten players who all do what their role usually does, except for what `change` says.
export function game(change: Record<number, Partial<CompactPlayer>> = {}, extra: Partial<CompactGame> = {}): CompactGame {
  const players = Array.from({ length: 10 }, (_, i) => {
    const pos = ROLES[i % 5];
    const support = pos === 'SUPPORT';
    return {
      pid: i + 1, puuid: `p${i + 1}`, name: '', tag: '', champ: 'Garen', team: i < 5 ? 100 : 200, pos, spells: [], keystone: null, items: [],
      k: support ? 1 : 5, d: 5, a: support ? 12 : 5, cs: support ? 30 : 200, gold: support ? 8000 : 12000, dmg: support ? 8000 : 21000,
      taken: 20000, vision: support ? 60 : 20, level: 16, multi: 1, win: i < 5, ...change[i + 1],
    } as CompactPlayer;
  });
  return { id: 1, queueId: 420, type: 'solo', mode: 'CLASSIC', created: 0, duration: 1800, version: '16.24', full: true, players, teams: [], ...extra };
}
const of = (g: CompactGame, pid: number) => reviewGame(g)!.find((r) => r.pid === pid)!;

test('players doing what their role usually does score about the same in every role', () => {
  for (const r of reviewGame(game())!) assert.ok(r.score >= 52 && r.score <= 68, `${r.pid}: ${r.score}`);
});

test('ranks are 1 to 10 without repeats, best score first', () => {
  const list = reviewGame(game({ 3: { k: 20, d: 1, dmg: 50000 } }))!;
  assert.deepStrictEqual(list.map((r) => r.rank), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.strictEqual(list[0].pid, 3);
});

test('the result of the game does not change the score', () => {
  const lost = game();
  lost.players.forEach((p) => { p.win = !p.win; });
  assert.deepStrictEqual(reviewGame(lost), reviewGame(game()));
});

test('a support is not judged by farm', () => {
  assert.ok(!of(game(), 5).metrics.some((m) => m.key === 'cs'));
});

test('a front liner is judged by the damage taken, others by the damage dealt', () => {
  const g = game({ 1: { dmg: 8000, taken: 50000 } });
  assert.ok(of(g, 1).metrics.some((m) => m.key === 'taken') && !of(g, 1).metrics.some((m) => m.key === 'damage'));
  assert.ok(of(g, 3).metrics.some((m) => m.key === 'damage') && !of(g, 3).metrics.some((m) => m.key === 'taken'));
});

test('highlights name the best and the worst figures', () => {
  const h = highlights(of(game({ 3: { d: 14, dmg: 60000 } }), 3));
  assert.strictEqual(h.strong[0].key, 'damage');
  assert.strictEqual(h.improve[0].key, 'deaths');
});

test('ARAM has neither farm nor vision', () => {
  const keys = of(game({}, { mode: 'KIWI', type: 'aram' }), 3).metrics.map((m) => m.key);
  assert.ok(!keys.includes('cs') && !keys.includes('vision'));
});

test('remakes, incomplete games, Arena and bot games have no review', () => {
  for (const extra of [{ duration: 73 }, { full: false }, { mode: 'CHERRY' }, { type: 'bots' }]) assert.strictEqual(reviewGame(game({}, extra)), null);
});
