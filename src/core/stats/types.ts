// Statistics of one patch, collected from ranked games (scripts/collect-stats.ts) and read by
// the app as one file. Only sums: no player and no match can be told from it. Champions are
// their numeric keys, so the file does not depend on the champion database.
import type { Role } from '../data/types.ts';

// Bump when the layout changes; the app ignores files of another schema.
export const STATS_SCHEMA = 1;

// Games and wins.
export type Tally = [games: number, wins: number];

export interface RoleStats {
  champions: Record<string, Tally>;
  // Lane opponents, stored once as "<lower key>:<higher key>"; the wins are of the lower key.
  pairs: Record<string, Tally>;
}

export interface PatchStats {
  schema: number;
  patch: string;
  platforms: string[];
  tiers: string[];
  builtAt: string;
  matches: number;
  roles: Record<Role, RoleStats>;
  // Matches in which the champion was banned.
  bans: Record<string, number>;
}
