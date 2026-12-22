// Adds ranked matches (Riot match-v5) to the sums of a patch.
import { ROLES, type Role } from '../data/types.ts';
import type { RawJson } from '../shared/json.ts';
import { STATS_SCHEMA, type PatchStats, type Tally } from './types.ts';

const REMAKE_SECONDS = 300;
const POSITION: Record<string, Role> = { TOP: 'TOP', JUNGLE: 'JUNGLE', MIDDLE: 'MIDDLE', BOTTOM: 'BOTTOM', UTILITY: 'SUPPORT' };

export function emptyStats(patch: string, platforms: string[] = [], tiers: string[] = []): PatchStats {
  const roles = Object.fromEntries(ROLES.map((r) => [r, { champions: {}, pairs: {} }])) as unknown as PatchStats['roles'];
  return { schema: STATS_SCHEMA, patch, platforms, tiers, builtAt: '', matches: 0, roles, bans: {} };
}

// "16.24.735.1234" -> "16.24"
export const patchOf = (version: string) => version.split('.').slice(0, 2).join('.');

const add = (tallies: Record<string, Tally>, key: string, win: boolean) => {
  const t = (tallies[key] ||= [0, 0]);
  t[0] += 1;
  if (win) t[1] += 1;
};

interface Side { champion: number; win: boolean }

// Both laners of every role; null unless each team has its five roles.
function lanes(participants: RawJson[]): Map<Role, [Side, Side]> | null {
  const out = new Map<Role, [Side, Side]>();
  for (const role of ROLES) {
    const sides = [100, 200].map((team) => participants.filter((p) => p.teamId === team && POSITION[p.teamPosition] === role));
    if (sides.some((s) => s.length !== 1)) return null;
    const [a, b] = sides.map(([p]): Side => ({ champion: p.championId, win: !!p.win }));
    out.set(role, [a, b]);
  }
  return out;
}

// False when the match does not count: another patch, a remake or incomplete roles.
export function addMatch(stats: PatchStats, match: RawJson): boolean {
  const info = match?.info;
  if (!info || patchOf(String(info.gameVersion || '')) !== stats.patch || info.gameDuration < REMAKE_SECONDS) return false;
  const participants: RawJson[] = info.participants || [];
  if (participants.length !== 10 || participants.some((p) => p.gameEndedInEarlySurrender)) return false;
  const sides = lanes(participants);
  if (!sides) return false;

  for (const [role, [a, b]] of sides) {
    const { champions, pairs } = stats.roles[role];
    add(champions, String(a.champion), a.win);
    add(champions, String(b.champion), b.win);
    if (a.champion === b.champion) continue;
    const [low, high] = a.champion < b.champion ? [a, b] : [b, a];
    add(pairs, `${low.champion}:${high.champion}`, low.win);
  }
  const banned = new Set<number>((info.teams || []).flatMap((t: RawJson) => (t.bans || []).map((x: RawJson) => x.championId)));
  for (const id of banned) if (id > 0) stats.bans[id] = (stats.bans[id] || 0) + 1;
  stats.matches += 1;
  return true;
}
