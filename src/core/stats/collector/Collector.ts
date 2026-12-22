// Walks the ranked ladder and adds the recent matches of its players to the sums of a patch.
// Tiers and servers take turns, so a short run is not made of a single one. The state can be
// saved and continued; it keeps no player ids (Riot encrypts them differently for every key).
import { compareVersions } from '../../data/store.ts';
import { addMatch, emptyStats, patchOf } from '../aggregate.ts';
import type { PatchStats } from '../types.ts';
import { DIVISIONS, type RiotApi } from './RiotApi.ts';

export interface CollectorState { stats: PatchStats; seen: string[]; page: number }

export interface CollectorOptions {
  platforms: string[];
  tiers: string[];
  // Only matches started after this time (epoch seconds).
  since: number;
  onMatch?: (matches: number) => Promise<void> | void;
  shouldStop?: () => boolean;
}

interface Player { platform: string; puuid: string }

// Few per player, so nobody's champions weigh too much.
const MATCHES_PER_PLAYER = 20;

export const newState = (patch: string): CollectorState => ({ stats: emptyStats(patch), seen: [], page: 1 });

export class Collector {
  private readonly api: RiotApi;
  private readonly state: CollectorState;
  private readonly options: CollectorOptions;
  private readonly seen: Set<string>;

  constructor(api: RiotApi, state: CollectorState, options: CollectorOptions) {
    this.api = api;
    this.state = state;
    this.options = options;
    this.seen = new Set(state.seen);
    const merge = (known: string[], added: string[]) => [...new Set([...known, ...added])].sort();
    state.stats.platforms = merge(state.stats.platforms, options.platforms);
    state.stats.tiers = merge(state.stats.tiers, options.tiers);
  }

  snapshot(): CollectorState { return { ...this.state, seen: [...this.seen] }; }

  // One page of every server, tier and division, dealt out one player at a time.
  private async nextPlayers(): Promise<Player[]> {
    const pages: Player[][] = [];
    for (const tier of this.options.tiers) for (const division of DIVISIONS) for (const platform of this.options.platforms) {
      if (this.stopped) return [];
      const ids = await this.api.players(platform, tier, division, this.state.page);
      pages.push(ids.map((puuid) => ({ platform, puuid })));
    }
    const longest = Math.max(0, ...pages.map((p) => p.length));
    return Array.from({ length: longest }, (_, i) => pages.flatMap((p) => p.slice(i, i + 1))).flat();
  }

  private get stopped() { return !!this.options.shouldStop?.(); }

  private async addPlayer({ platform, puuid }: Player): Promise<void> {
    for (const id of await this.api.matchIds(platform, puuid, this.options.since, MATCHES_PER_PLAYER)) {
      if (this.stopped) return;
      if (this.seen.has(id)) continue;
      const match = await this.api.match(platform, id);
      if (!match) continue;
      this.seen.add(id);
      if (addMatch(this.state.stats, match)) await this.options.onMatch?.(this.state.stats.matches);
      // Newest first: from an older patch on, the player has nothing more to give.
      else if (compareVersions(patchOf(String(match.info?.gameVersion || '0')), this.state.stats.patch) < 0) return;
    }
  }

  // Until told to stop, or until a walk over the whole ladder brings nothing new.
  async run(): Promise<void> {
    let before = this.seen.size;
    while (!this.stopped) {
      const players = await this.nextPlayers();
      if (this.stopped) return;
      this.state.page += 1;
      for (const player of players) {
        if (this.stopped) return;
        await this.addPlayer(player);
      }
      if (players.length) continue;
      this.state.page = 1;
      if (this.seen.size === before) return;
      before = this.seen.size;
    }
  }
}
