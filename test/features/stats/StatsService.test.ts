import { test } from 'vitest';
import assert from 'node:assert';
import { nodeStorage, tempDir } from '../../helpers.ts';
import { emptyStats } from '../../../src/core/stats/aggregate.ts';
import { STATS_FILE, StatsService } from '../../../src/features/stats/StatsService.ts';

const never = async () => { throw new Error('no network'); };

test('without a file there are no statistics; a new one is read without restarting', async () => {
  const storage = nodeStorage(tempDir());
  const service = new StatsService(storage, null, never);
  assert.strictEqual(await service.load(), null);
  await storage.write(STATS_FILE, JSON.stringify(emptyStats('16.24')));
  assert.strictEqual((await service.update())!.patch, '16.24');
});

test('a download replaces the file only when it is valid', async () => {
  const storage = nodeStorage(tempDir());
  let served: unknown = emptyStats('16.24');
  const service = new StatsService(storage, 'https://example.test/latest.json', async () => served);
  await service.update();
  served = { hello: 1 };
  await assert.rejects(service.update());
  assert.strictEqual((await service.load())!.patch, '16.24');
});
