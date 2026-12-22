// Ban recommendations for the player's lane: champions that beat what the player is going to
// play, that the player keeps losing to, and that show up often enough to be worth a ban.
import type { Champion, Db, Role } from '../../data/types.ts';
import { championEstimate } from '../../stats/estimate.ts';
import type { PatchStats } from '../../stats/types.ts';
import type { BanSuggestion, LearningEntry, Reason } from '../types.ts';
import { capByEvidence, evidenceOf } from './evidence.ts';
import { laneMatchup, percent, type LaneSources } from './laneMatchup.ts';
import { counterList, sumDeltas, type Overrides } from './matchup.ts';
import { popularityIn, RARE } from './popularity.ts';

export interface BanRequest {
  role: Role;
  // The champion the player has shown or picked.
  championId?: string | null;
  // Shown or picked by allies: never suggested.
  allyIds?: string[];
  // Banned already, or picked by the enemies.
  excludeIds?: string[];
  pool?: Record<string, string[]> | null;
  overrides?: Overrides;
  history?: LearningEntry[] | null;
  stats?: PatchStats | null;
  limit?: number;
}

const BASE = 40;
const MOST_PLAYED = 3;

// What the player is going to play: the champion shown, else the pool of the role, else the
// champions they play most in it.
export function banTargets(db: Db, req: BanRequest): Champion[] {
  const known = (ids: string[]) => ids.map((id) => db.byId[id]).filter((c): c is Champion => !!c);
  if (req.championId) return known([req.championId]);
  const pool = known((req.pool && req.pool[req.role]) || []);
  if (pool.length) return pool;
  const games: Record<string, number> = {};
  for (const g of req.history || []) if (g.role === req.role) games[g.championId] = (games[g.championId] || 0) + 1;
  return known(Object.entries(games).sort((a, b) => b[1] - a[1]).slice(0, MOST_PLAYED).map(([id]) => id));
}

interface Threat { games: number; reasons: Reason[] }

// The reason is the surest one there is: real results, a known counter, or the general rules.
function laneThreat(c: Champion, targets: Champion[], role: Role, sources: LaneSources): Threat {
  const none = { games: 0, reasons: [] };
  if (!targets.length) return none;
  const lanes = targets.map((me) => ({ me, ...laneMatchup(c, me, role, sources) }));
  const edge = lanes.reduce((s, l) => s + l.score - 50, 0) / lanes.length;
  if (edge <= 0) return none;
  const delta = Math.min(30, Math.round(edge));
  const worst = lanes.filter((l) => l.estimate && l.estimate.rate > 0.5).sort((a, b) => b.estimate!.rate - a.estimate!.rate)[0];
  if (worst?.estimate) {
    const { rate, games } = worst.estimate;
    return { games, reasons: [{ delta, key: 'ban.winRateAgainst', params: { champ: worst.me.id, rate: percent(rate), games } }] };
  }
  const beaten = targets.find((me) => counterList(me.id, sources.overrides).includes(c.id));
  return { games: 0, reasons: [beaten ? { delta, key: 'ban.countersYou', params: { champ: beaten.id } } : { delta: Math.round(delta / 2), key: 'ban.goodAgainstYou' }] };
}

function ownRecord(c: Champion, history: LearningEntry[]): { games: number; reasons: Reason[] } {
  const games = history.filter((g) => g.opponentId === c.id && typeof g.win === 'boolean');
  const wins = games.filter((g) => g.win).length;
  const delta = Math.round((20 * (games.length - 2 * wins)) / (games.length + 2));
  return { games: games.length, reasons: delta ? [{ delta, key: 'ban.record', params: { wins, games: games.length } }] : [] };
}

// A ban on a champion nobody picks is wasted, however well it does against the player.
function popularity(share: number): Reason[] {
  if (share >= 0.4) return [{ delta: Math.round(15 * share), key: 'ban.popular' }];
  return share < RARE ? [{ delta: -20, key: 'ban.rare' }] : [];
}

// How strong the champion is in the role this patch, whoever plays against it.
function strength(c: Champion, role: Role, stats: PatchStats | null): Threat {
  const estimate = championEstimate(stats, role, c);
  const delta = estimate ? Math.round((percent(estimate.rate) - 50) * 2) : 0;
  if (!estimate || delta <= 0) return { games: 0, reasons: [] };
  return { games: estimate.games, reasons: [{ delta, key: 'reason.winRate', params: { rate: percent(estimate.rate), games: estimate.games } }] };
}

export function suggestBans(db: Db, req: BanRequest): BanSuggestion[] {
  const { role, overrides = {}, stats = null, limit = 3 } = req;
  const targets = banTargets(db, req);
  const exclude = new Set([...(req.allyIds || []), ...(req.excludeIds || []), ...targets.map((c) => c.id)]);
  const share = popularityIn(db, role, stats);
  const out: BanSuggestion[] = [];
  for (const c of db.champions) {
    if (exclude.has(c.id) || !c.positions.includes(role)) continue;
    const mine = ownRecord(c, req.history || []);
    const threat = laneThreat(c, targets, role, { overrides, stats });
    // Real results against the player's champions already include how strong it is.
    const strong = threat.games ? { games: 0, reasons: [] } : strength(c, role, stats);
    const reasons = [...threat.reasons, ...strong.reasons, ...mine.reasons, ...popularity(share(c))];
    if (!reasons.length) continue;
    const evidence = evidenceOf(reasons, mine.games, threat.games || strong.games);
    const score = capByEvidence(Math.max(0, Math.round(BASE + sumDeltas(reasons))), evidence);
    out.push({ id: c.id, score, evidence, reasons: reasons.sort((a, b) => (b.delta || 0) - (a.delta || 0)) });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}
