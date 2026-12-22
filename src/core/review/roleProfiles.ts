// What a role usually has, as a multiple of the average of the game's ten players (kill
// participation: the share itself), and how much each figure says about it. The values are
// rounded medians of real games: without them every support would look bad at damage.
import type { Role } from '../data/types.ts';
import type { MetricKey } from './types.ts';

export type Profile = Partial<Record<MetricKey, { expected: number; weight: number }>>;

const m = (expected: number, weight: number) => ({ expected, weight });

const PROFILES: Record<Role, Profile> = {
  TOP: { participation: m(0.41, 2), deaths: m(1, 2.5), damage: m(0.95, 2.5), taken: m(1.15, 2.5), gold: m(1, 1.5), cs: m(1.2, 1.5), vision: m(0.65, 0.5) },
  JUNGLE: { participation: m(0.48, 3), deaths: m(0.95, 2.5), damage: m(0.9, 1.5), taken: m(1.13, 1.5), gold: m(1.04, 1), cs: m(1.13, 1), vision: m(0.75, 1) },
  MIDDLE: { participation: m(0.47, 2.5), deaths: m(0.95, 2.5), damage: m(1.2, 3), taken: m(0.94, 3), gold: m(1.02, 1.5), cs: m(1.2, 1.5), vision: m(0.72, 0.5) },
  BOTTOM: { participation: m(0.5, 2), deaths: m(1, 2.5), damage: m(1.2, 3), taken: m(0.83, 3), gold: m(1.14, 1.5), cs: m(1.21, 2), vision: m(0.72, 0.5) },
  SUPPORT: { participation: m(0.54, 3.5), deaths: m(1.05, 2.5), damage: m(0.42, 0.7), taken: m(0.87, 0.7), gold: m(0.7, 0.3), vision: m(2.1, 3) },
};

// Summoner's Rift with an unknown lane; vision and CS depend too much on the lane to count.
const UNKNOWN: Profile = { participation: m(0.45, 2.5), deaths: m(1, 2.5), damage: m(1, 2), taken: m(1, 2), gold: m(1, 1) };
// One lane for all (ARAM and its variants): no lane farm and no wards.
const ARAM: Profile = { participation: m(0.65, 2.5), deaths: m(1, 2), damage: m(0.95, 3.5), taken: m(1, 3.5), gold: m(1, 1) };

export function profileOf(mode: string | null, role: Role | null): Profile {
  if (mode !== 'CLASSIC') return ARAM;
  return role ? PROFILES[role] : UNKNOWN;
}
