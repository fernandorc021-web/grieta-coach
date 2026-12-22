// Up to three different answers to "what do I pick": the best counter of the lane opponent, the
// best for the team, and the safest one for this player. A kind with nothing to say is left out.
import type { Db, Role } from '../../data/types.ts';
import type { PatchStats } from '../../stats/types.ts';
import type { CounterPick, PickKind, PickOption } from '../types.ts';
import { laneBlind } from './laneMatchup.ts';
import type { Overrides } from './matchup.ts';
import { popularityIn, RARE } from './popularity.ts';

interface Context { role?: Role | null; enemyId?: string | null; overrides?: Overrides; stats?: PatchStats | null }

// The candidates come from suggestCounters (best first), without a limit.
export function pickOptions(db: Db, candidates: CounterPick[], { role = null, enemyId = null, overrides = {}, stats = null }: Context = {}): PickOption[] {
  const options: PickOption[] = [];
  const choose = (kind: PickKind, allowed: (c: CounterPick) => boolean, value: (c: CounterPick) => number) => {
    const free = candidates.filter((c) => allowed(c) && !options.some((o) => o.pick.id === c.id));
    if (!free.length) return;
    const pick = free.reduce((best, c) => (value(c) > value(best) || (value(c) === value(best) && c.score > best.score) ? c : best));
    const first = kind === 'team' ? pick.teamReasons.filter((r) => (r.delta || 0) > 0).sort((a, b) => (b.delta || 0) - (a.delta || 0)) : [];
    options.push({ kind, pick, reasons: [...first, ...pick.reasons.filter((r) => !first.includes(r))] });
  };
  const share = role ? popularityIn(db, role, stats) : () => 1;
  // Off-meta picks are fine for who plays them, not as general advice.
  const usual = (c: CounterPick) => c.parts.self > 0 || share(db.byId[c.id]) >= RARE;
  const meta = (c: CounterPick) => 10 * share(db.byId[c.id]);
  // A losing lane is no good answer, whatever it brings to the team.
  const laneHolds = (c: CounterPick) => !enemyId || c.parts.lane >= 0;
  // Few known counters, not demanding, and above all what the player already plays well.
  const safety = (c: CounterPick) => laneBlind(db.byId[c.id], role, { overrides, stats }).score + 1.5 * c.parts.self + meta(c) + (enemyId ? Math.min(6, c.parts.lane) : 0);

  if (enemyId) choose('counter', (c) => c.parts.lane > 0, (c) => c.parts.lane + 0.5 * c.parts.self);
  choose('team', (c) => c.parts.team > 0 && laneHolds(c) && usual(c), (c) => 2 * c.parts.team + 0.5 * meta(c) + 0.5 * (c.parts.lane + c.parts.self));
  choose('safe', (c) => laneHolds(c) && usual(c), safety);
  return options;
}
