// Switching the game to borderless through the client, against a fake LCU.
import { test } from 'vitest';
import assert from 'node:assert';
import { setBorderless } from '../../../src/core/lcu/windowMode.ts';
import type { Lcu } from '../../../src/core/lcu/types.ts';

function fakeLcu(mode: number | undefined, keeps = true) {
  const calls: string[] = [];
  let current = mode;
  const lcu: Lcu = {
    async get() { return { General: { WindowMode: current } }; },
    async request(method, _endpoint, body) {
      calls.push(method);
      if (method === 'PATCH' && keeps) current = (body as { General: { WindowMode: number } }).General.WindowMode;
      return null;
    },
  };
  return { lcu, calls };
}

test('full screen becomes borderless and is saved', async () => {
  const { lcu, calls } = fakeLcu(0);
  assert.strictEqual(await setBorderless(lcu), 'changed');
  assert.deepStrictEqual(calls, ['PATCH', 'POST']);
});

test('modes where the widget shows, and unknown ones, are left alone', async () => {
  for (const [mode, result] of [[1, 'unchanged'], [2, 'unchanged'], [undefined, 'failed']] as const) {
    const { lcu, calls } = fakeLcu(mode);
    assert.strictEqual(await setBorderless(lcu), result);
    assert.deepStrictEqual(calls, []);
  }
});

test('a change the client drops is reported', async () => {
  assert.strictEqual(await setBorderless(fakeLcu(0, false).lcu), 'failed');
});
