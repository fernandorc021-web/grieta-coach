// Compares the champions the player can have in ARAM: their own, their cards and the bench. Each
// gets what its kit does in one lane, what the team is missing and the player's own experience.
// The enemies are hidden in ARAM champion select, so nothing here depends on them.
import type { Champion, Db } from '../../data/types.ts';
import { capByEvidence, evidenceOf } from '../counters/evidence.ts';
import { poolBonus, teamNeeds } from '../counters/teamFit.ts';
import { championRecord } from '../history/learning.ts';
import { isFrontline } from '../team/predicates.ts';
import type { Evidence, LearningEntry, Reason } from '../types.ts';
import { aramTraits } from './aramTraits.ts';

const BASE = 50;
// What the team lacks decides more than in a lane phase: every fight is five against five.
const TEAM_WEIGHT = 1.5;
const RECORD_WEIGHT = 12;
const MIN_ALLIES = 2;
const ENOUGH_FRONTLINE = 2;

export interface BenchRequest {
  // The player's champion, null before they have one.
  current: string | null;
  // The bench and the player's cards.
  options: string[];
  allyIds: string[];
  mastery?: Record<number, number> | null;
  mayhem?: boolean;
  // The player's games in this mode (matches/learningEntries.ts).
  history?: LearningEntry[] | null;
}

export interface BenchPick { id: string; score: number; reasons: Reason[]; evidence: Evidence; current: boolean }

function teamReasons(c: Champion, allies: Champion[]): Reason[] {
  const reasons = teamNeeds(c, allies).map((r) => ({ ...r, delta: Math.round((r.delta || 0) * TEAM_WEIGHT) }));
  if (allies.length < MIN_ALLIES) return reasons;
  if (c.attackType === 'RANGED' && allies.every((a) => a.attackType === 'MELEE')) reasons.push({ delta: 6, key: 'aram.teamNeedsRange' });
  if (isFrontline(c) && allies.filter(isFrontline).length >= ENOUGH_FRONTLINE) reasons.push({ delta: -5, key: 'aram.enoughFrontline' });
  return reasons;
}

export function rankBench(db: Db, { current, options, allyIds, mastery = null, history = null, mayhem = false }: BenchRequest): BenchPick[] {
  const allies = allyIds.map((id) => db.byId[id]).filter((c): c is Champion => !!c);
  const ids = [...new Set([...(current ? [current] : []), ...options])].filter((id) => db.byId[id]);
  return ids.map((id) => {
    const c = db.byId[id];
    const { wins, games } = championRecord(history, id);
    const record = Math.round((RECORD_WEIGHT * (2 * wins - games)) / (games + 3));
    const own: Reason[] = record ? [{ delta: record, key: mayhem ? 'mayhem.record' : 'aram.record', params: { wins, games } }] : [];
    const reasons = [...aramTraits(c), ...teamReasons(c, allies), ...poolBonus(c, null, null, mastery), ...own]
      .sort((a, b) => Math.abs(b.delta || 0) - Math.abs(a.delta || 0));
    const evidence = evidenceOf(reasons, games);
    const score = capByEvidence(Math.max(0, BASE + reasons.reduce((s, r) => s + (r.delta || 0), 0)), evidence);
    return { id, score, reasons, evidence, current: id === current };
  }).sort((a, b) => b.score - a.score || Number(b.current) - Number(a.current));
}
