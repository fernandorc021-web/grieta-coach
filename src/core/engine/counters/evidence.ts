// How much backs a recommendation. A score that rests on general rules alone stays below the
// top, so it never looks as sure as a known matchup or the player's own results.
import type { Evidence, Reason } from '../types.ts';

const KNOWN = ['reason.knownCounter', 'reason.counteredBy', 'ban.countersYou'];
const SOME_GAMES = 3;
const MANY_GAMES = 10;
const RULES_ONLY_CAP = 80;

export function evidenceOf(reasons: Reason[], games: number): Evidence {
  const known = reasons.some((r) => KNOWN.includes(r.key));
  if (games >= MANY_GAMES || (known && games >= SOME_GAMES)) return 3;
  return known || games >= SOME_GAMES ? 2 : 1;
}

export const capByEvidence = (score: number, evidence: Evidence) => Math.min(evidence === 1 ? RULES_ONLY_CAP : 100, score);
