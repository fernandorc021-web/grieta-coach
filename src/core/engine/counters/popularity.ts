// How much a champion is played in a lane next to the lane's most played one (0–1).
import type { Champion, Db, Role } from '../../data/types.ts';

export const RARE = 0.15;

const rate = (c: Champion, role: Role) => c.positionRates?.[role] || 0;

export function popularityIn(db: Db, role: Role): (c: Champion) => number {
  const top = Math.max(...db.champions.map((c) => rate(c, role)));
  return (c) => (top ? rate(c, role) / top : 0);
}
