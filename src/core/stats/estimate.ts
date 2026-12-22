// Win rates that can be trusted: few games are pulled towards what is known without them, so
// a 5–0 record does not look like a 100 % matchup.
import type { Champion, Role } from '../data/types.ts';
import type { PatchStats, Tally } from './types.ts';

// Games at which the observed result weighs as much as the starting guess.
const CHAMPION_PRIOR = 300;
const PAIR_PRIOR = 120;
const MIN_CHAMPION_GAMES = 100;
const MIN_PAIR_GAMES = 30;
// Matches from which the play rates of a lane are more reliable than the database's.
const MIN_MATCHES = 300;

export interface Estimate {
  // Estimated win rate, 0–1.
  rate: number;
  games: number;
  // How much the data decides over general rules, 0–1.
  weight: number;
}

const shrink = ([games, wins]: Tally, prior: number, strength: number) => (wins + prior * strength) / (games + strength);

const championTally = (stats: PatchStats, role: Role, key: number): Tally => stats.roles[role].champions[key] || [0, 0];

const championRate = (stats: PatchStats, role: Role, key: number) => shrink(championTally(stats, role, key), 0.5, CHAMPION_PRIOR);

export function championEstimate(stats: PatchStats | null | undefined, role: Role | null, c: Champion): Estimate | null {
  if (!stats || !role) return null;
  const [games] = championTally(stats, role, c.key);
  if (games < MIN_CHAMPION_GAMES) return null;
  return { rate: championRate(stats, role, c.key), games, weight: games / (games + CHAMPION_PRIOR) };
}

// The win rate two champions would have by their overall strength alone.
function expected(a: number, b: number): number {
  const odds = (a / (1 - a)) / (b / (1 - b));
  return odds / (1 + odds);
}

// How often `me` wins against `enemy` as lane opponents.
export function pairEstimate(stats: PatchStats | null | undefined, role: Role | null, me: Champion, enemy: Champion): Estimate | null {
  if (!stats || !role || me.key === enemy.key) return null;
  const low = me.key < enemy.key;
  const [games, lowWins] = stats.roles[role].pairs[low ? `${me.key}:${enemy.key}` : `${enemy.key}:${me.key}`] || [0, 0];
  if (games < MIN_PAIR_GAMES) return null;
  const prior = expected(championRate(stats, role, me.key), championRate(stats, role, enemy.key));
  return { rate: shrink([games, low ? lowWins : games - lowWins], prior, PAIR_PRIOR), games, weight: games / (games + PAIR_PRIOR) };
}

// Games of a champion in the role, or null while there are too few matches to tell.
export function gamesInRole(stats: PatchStats | null | undefined, role: Role): ((c: Champion) => number) | null {
  return stats && stats.matches >= MIN_MATCHES ? (c) => championTally(stats, role, c.key)[0] : null;
}
