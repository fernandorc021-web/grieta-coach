// How much a champion is played in a lane next to the lane's most played one (0–1).
import type { Champion, Db, Role } from '../../data/types.ts';
import { gamesInRole } from '../../stats/estimate.ts';
import type { PatchStats } from '../../stats/types.ts';

export const RARE = 0.15;

const rate = (c: Champion, role: Role) => c.positionRates?.[role] || 0;

export function popularityIn(db: Db, role: Role, stats?: PatchStats | null): (c: Champion) => number {
  const played = gamesInRole(stats, role) || ((c: Champion) => rate(c, role));
  const top = Math.max(...db.champions.map(played));
  return (c) => (top ? played(c) / top : 0);
}
