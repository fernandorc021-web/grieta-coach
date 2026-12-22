// The request limits and the error handling of the collector, on a clock that does not wait.
import { test } from 'vitest';
import assert from 'node:assert';
import { RateLimiter } from '../../../../src/core/stats/collector/RateLimiter.ts';
import { KeyRejectedError, RiotApi } from '../../../../src/core/stats/collector/RiotApi.ts';

const fakeClock = () => {
  let time = 0;
  return { now: () => time, sleep: async (ms: number) => { time += ms; } };
};
const reply = (status: number, body: unknown = null, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers });

test('no window of the limits is ever exceeded', async () => {
  const clock = fakeClock();
  const limiter = new RateLimiter(clock);
  const times: number[] = [];
  for (let i = 0; i < 350; i += 1) { await limiter.take(); times.push(clock.now()); }
  const most = (ms: number) => Math.max(...times.map((t) => times.filter((x) => x >= t && x < t + ms).length));
  assert.ok(most(1000) <= 20 && most(120000) <= 100);
});

test('the limits of the key come from the response', async () => {
  const clock = fakeClock();
  const limiter = new RateLimiter(clock);
  limiter.setLimits('500:10,30000:600');
  for (let i = 0; i < 400; i += 1) await limiter.take();
  assert.strictEqual(clock.now(), 0);
});

test('requests go to the right host with the key only in the header', async () => {
  const calls: { url: string; key: string }[] = [];
  const api = new RiotApi('secret', async (url, init) => { calls.push({ url, key: init.headers['X-Riot-Token'] }); return reply(200, []); }, fakeClock());
  await api.players('LA2', 'GOLD', 'I', 1);
  await api.matchIds('LA2', 'p', 5, 20);
  await api.match('KR', 'KR_1');
  assert.deepStrictEqual(calls.map((c) => new URL(c.url).host), ['la2.api.riotgames.com', 'americas.api.riotgames.com', 'asia.api.riotgames.com']);
  assert.ok(calls.every((c) => c.key === 'secret' && !c.url.includes('secret')));
});

test('a 429 waits as told, server and network errors are retried, a missing match is null', async () => {
  const clock = fakeClock();
  const replies = [() => reply(429, null, { 'retry-after': '7' }), () => { throw new Error('network'); }, () => reply(503), () => reply(200, { ok: 1 })];
  const api = new RiotApi('k', async () => replies.shift()!(), clock);
  assert.deepStrictEqual(await api.match('LA2', 'x'), { ok: 1 });
  assert.ok(clock.now() >= 7000);
  assert.strictEqual(await new RiotApi('k', async () => reply(404), clock).match('LA2', 'x'), null);
});

test('a rejected key stops everything and is not in the message', async () => {
  const api = new RiotApi('secret', async () => reply(403), fakeClock());
  await assert.rejects(api.match('LA2', 'x'), (e: Error) => e instanceof KeyRejectedError && !e.message.includes('secret'));
});
