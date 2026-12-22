// How much backs a recommendation. A score that rests on general rules alone stays below the
// top, so it never looks as sure as real results or a known matchup.
import type { Evidence, Reason } from '../types.ts';

const KNOWN = ['reason.knownCounter', 'reason.counteredBy', 'ban.countersYou'];
const RULES_ONLY_CAP = 80;

// Each source gives one step, or two when it has many games.
const steps = (games: number, some: number, many: number) => (games >= many ? 2 : games >= some ? 1 : 0);

// `games`: the player's own; `statGames`: those behind the patch statistics used.
export function evidenceOf(reasons: Reason[], games: number, statGames = 0): Evidence {
  const known = reasons.some((r) => KNOWN.includes(r.key)) ? 1 : 0;
  return Math.min(3, 1 + known + steps(games, 3, 10) + steps(statGames, 100, 500)) as Evidence;
}

export const capByEvidence = (score: number, evidence: Evidence) => Math.min(evidence === 1 ? RULES_ONLY_CAP : 100, score);
