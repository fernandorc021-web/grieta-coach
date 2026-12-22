import { test } from 'vitest';
import assert from 'node:assert';
import { objectiveTimers } from '../../../src/core/live/objectiveTimers.ts';
import type { LiveGame } from '../../../src/core/live/types.ts';

function game(gameTime: number, kills: [string, number][] = [], dragons: string[] = [], gameMode = 'CLASSIC'): LiveGame {
  return { gameTime, gameMode, feed: kills.map(([type, t]) => ({ type, t })).reverse(), objectives: { ally: { dragons }, enemy: { dragons: [] } } } as unknown as LiveGame;
}

test('before any kill the first spawns count down', () => {
  assert.deepStrictEqual(objectiveTimers(game(240)), [{ key: 'dragon', left: 60 }, { key: 'baron', left: 960 }]);
});

test('an objective on the map has nothing left', () => {
  assert.deepStrictEqual(objectiveTimers(game(1300)).map((t) => t.left), [0, 0]);
});

test('a kill starts the respawn: five minutes for a drake, six for Baron', () => {
  const g = game(1500, [['dragons', 1400], ['barons', 1450]], ['Fire']);
  assert.deepStrictEqual(objectiveTimers(g).map((t) => t.left), [200, 310]);
});

test('the fourth drake of a team brings the Elder Dragon six minutes later', () => {
  const four = ['Fire', 'Air', 'Earth', 'Water'];
  assert.deepStrictEqual(objectiveTimers(game(1500, [['dragons', 1500]], four))[0], { key: 'elder', left: 360 });
  assert.strictEqual(objectiveTimers(game(1500, [['dragons', 1500]], [...four.slice(0, 3), 'Elder']))[0].key, 'dragon');
});

test('other modes have no countdowns', () => {
  assert.deepStrictEqual(objectiveTimers(game(600, [], [], 'ARAM')), []);
});
