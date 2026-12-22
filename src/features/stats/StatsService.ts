// The patch statistics the engine uses: one file in the data folder, written by the collector
// (npm run collect-stats) or downloaded, so new numbers never need a new version of the app.
import { parseStats } from '../../core/stats/parseStats.ts';
import type { PatchStats } from '../../core/stats/types.ts';
import type { RawJson } from '../../core/shared/json.ts';
import type { Storage } from '../../core/shared/storage.ts';
import { Store } from '../../shared/lib/Store.ts';

export const STATS_FILE = 'stats/latest.json';

export class StatsService {
  readonly store = new Store<{ stats: PatchStats | null }>({ stats: null });

  constructor(
    private readonly storage: Storage,
    // Where new statistics are published; null while there is no such place.
    private readonly url: string | null,
    private readonly fetchJson: (url: string) => Promise<RawJson>,
  ) {}

  get value() { return this.store.get().stats; }
  get downloadable() { return !!this.url; }

  // A missing or damaged file leaves the engine with its rules.
  async load(): Promise<PatchStats | null> {
    const stats = parseStats(await this.storage.read(STATS_FILE).catch((): null => null));
    this.store.set({ stats });
    return stats;
  }

  // Replaces the file only with statistics that can be read.
  async update(): Promise<PatchStats | null> {
    if (this.url) {
      const text = JSON.stringify(await this.fetchJson(this.url));
      if (!parseStats(text)) throw new Error('Invalid statistics file');
      await this.storage.write(STATS_FILE, text);
    }
    return this.load();
  }
}
