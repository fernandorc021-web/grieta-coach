// The lane matchup from both sources: the general rules (matchup) and the patch statistics.
// The more games two champions have against each other, the less the rules count.
import type { Champion, Role } from '../../data/types.ts';
import { championEstimate, pairEstimate, type Estimate } from '../../stats/estimate.ts';
import type { PatchStats } from '../../stats/types.ts';
import type { Reason } from '../types.ts';
import { blindScore, matchup, sumDeltas, type Overrides } from './matchup.ts';

export interface LaneSources { overrides: Overrides; stats?: PatchStats | null }
export interface LaneResult { score: number; reasons: Reason[]; estimate: Estimate | null }

// One percentage point over an even game is worth three points of the score.
const POINTS_PER_PERCENT = 3;
const MAX_DELTA = 25;

export const percent = (rate: number) => Math.round(rate * 1000) / 10;

function rateReason(key: string, e: Estimate, params: Record<string, string> = {}): Reason {
  const delta = Math.round((percent(e.rate) - 50) * POINTS_PER_PERCENT);
  return { delta: Math.max(-MAX_DELTA, Math.min(MAX_DELTA, delta)), key, params: { ...params, rate: percent(e.rate), games: e.games } };
}

const softened = (reasons: Reason[], weight: number) => reasons
  .map((r) => ({ ...r, delta: Math.round((r.delta || 0) * (1 - weight)) })).filter((r) => r.delta);

export function laneMatchup(me: Champion, enemy: Champion, role: Role | null, { overrides, stats }: LaneSources): LaneResult {
  const rules = matchup(me, enemy, role, overrides);
  const estimate = pairEstimate(stats, role, me, enemy);
  if (!estimate) return { ...rules, estimate };
  // What the player set by hand is their decision, whatever the numbers say.
  const byHand = !!(overrides[enemy.id]?.includes(me.id) || overrides[me.id]?.includes(enemy.id));
  const reasons = [rateReason('reason.winRateAgainst', estimate, { champ: enemy.id }), ...(byHand ? rules.reasons : softened(rules.reasons, estimate.weight))];
  return { score: Math.max(0, Math.min(100, 50 + sumDeltas(reasons))), reasons, estimate };
}

// The lane when the opponent is unknown: blind-pick safety and the champion's results.
export function laneBlind(me: Champion, role: Role | null, { overrides, stats }: LaneSources): LaneResult {
  const rules = blindScore(me, overrides);
  const estimate = championEstimate(stats, role, me);
  if (!estimate) return { ...rules, estimate };
  const reason = rateReason('reason.winRate', estimate);
  return { score: rules.score + (reason.delta || 0), reasons: [reason, ...rules.reasons], estimate };
}
