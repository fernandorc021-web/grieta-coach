// The Riot API calls of the collector: ranked players, their match ids and the matches. The
// key travels only in the request header; no error message carries it.
import type { RawJson } from '../../shared/json.ts';
import { RateLimiter, type Clock } from './RateLimiter.ts';

export type Fetch = (url: string, init: { headers: Record<string, string> }) => Promise<Response>;

const REGION: Record<string, string> = {
  LA1: 'americas', LA2: 'americas', NA1: 'americas', BR1: 'americas',
  EUW1: 'europe', EUN1: 'europe', TR1: 'europe', RU: 'europe', ME1: 'europe',
  KR: 'asia', JP1: 'asia', OC1: 'sea', SG2: 'sea', TW2: 'sea', VN2: 'sea',
};
export const PLATFORMS = Object.keys(REGION);
export const DIVISIONS = ['I', 'II', 'III', 'IV'];
export const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND'];

const SOLO_QUEUE = 420;
const ATTEMPTS = 4;
const RETRY_MS = 2000;

// The key is wrong or expired: nothing else will work either.
export class KeyRejectedError extends Error {}

export class RiotApi {
  private readonly key: string;
  private readonly fetch: Fetch;
  private readonly clock: Clock;
  private readonly limiters = new Map<string, RateLimiter>();

  constructor(key: string, fetch: Fetch, clock: Clock) {
    this.key = key;
    this.fetch = fetch;
    this.clock = clock;
  }

  private limiter(host: string): RateLimiter {
    let limiter = this.limiters.get(host);
    if (!limiter) this.limiters.set(host, limiter = new RateLimiter(this.clock));
    return limiter;
  }

  // null for what the API does not have or keeps failing to give.
  private async get(host: string, path: string): Promise<RawJson | null> {
    const limiter = this.limiter(host);
    for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
      await limiter.take();
      let res: Response;
      try {
        res = await this.fetch(`https://${host.toLowerCase()}.api.riotgames.com${path}`, { headers: { 'X-Riot-Token': this.key } });
      } catch { await this.clock.sleep(RETRY_MS * attempt); continue; }
      limiter.setLimits(res.headers.get('x-app-rate-limit'));
      if (res.ok) return res.json();
      if (res.status === 401 || res.status === 403) throw new KeyRejectedError(`Riot rejected the key (HTTP ${res.status})`);
      if (res.status === 429) limiter.pause((Number(res.headers.get('retry-after')) || 10) * 1000);
      else if (res.status >= 500) await this.clock.sleep(RETRY_MS * attempt);
      else return null;
    }
    return null;
  }

  async players(platform: string, tier: string, division: string, page: number): Promise<string[]> {
    const entries: RawJson[] = await this.get(platform, `/lol/league/v4/entries/RANKED_SOLO_5x5/${tier}/${division}?page=${page}`) || [];
    return entries.map((e) => e.puuid).filter(Boolean);
  }

  async matchIds(platform: string, puuid: string, since: number, count: number): Promise<string[]> {
    return await this.get(REGION[platform], `/lol/match/v5/matches/by-puuid/${puuid}/ids?queue=${SOLO_QUEUE}&startTime=${since}&count=${count}`) || [];
  }

  match(platform: string, id: string): Promise<RawJson | null> {
    return this.get(REGION[platform], `/lol/match/v5/matches/${id}`);
  }
}
