// The roles of a finished Summoner's Rift game. The client's history guesses lanes and is often
// wrong (top laners reported as junglers, no lane at all), so a team whose lanes cannot be right
// gets its roles from Smite, the support quest item, the reported lane and where champions play.
import { ROLES, type Db, type Role } from '../data/types.ts';
import { roleFit } from '../engine/roles.ts';
import type { MatchStore } from './MatchStore.ts';
import type { CompactGame, CompactPlayer } from './types.ts';

const SMITE = 11;
const hasSmite = (p: CompactPlayer) => p.spells.includes(SMITE);

function plausible(team: CompactPlayer[]): boolean {
  const roles = new Set(team.map((p) => p.pos));
  return roles.size === team.length && !roles.has(null) && team.every((p) => !hasSmite(p) || p.pos === 'JUNGLE');
}

function evidence(db: Db, p: CompactPlayer, role: Role): number {
  const champ = p.champ ? db.byId[p.champ] : null;
  let score = champ ? roleFit(champ, role) : 0;
  if (p.pos === role) score += 1;
  if (role === 'JUNGLE' && hasSmite(p)) score += 8;
  if (role === 'SUPPORT' && p.items.some((id) => db.itemById[id]?.category === 'support')) score += 6;
  return score;
}

// The assignment of all roles with the most evidence.
function assign(db: Db, team: CompactPlayer[]): Role[] {
  let best: Role[] = [];
  let bestScore = -1;
  const visit = (chosen: Role[], score: number) => {
    if (chosen.length === team.length) {
      if (score > bestScore) { best = chosen; bestScore = score; }
      return;
    }
    for (const role of ROLES) if (!chosen.includes(role)) visit([...chosen, role], score + evidence(db, team[chosen.length], role));
  };
  visit([], 0);
  return best;
}

// A player known without the team (list entries of the history): only Smite can contradict the lane.
function lonePosition(db: Db, p: CompactPlayer): Role | null {
  if (hasSmite(p)) return 'JUNGLE';
  if (p.pos !== 'JUNGLE') return p.pos;
  const champ = p.champ ? db.byId[p.champ] : null;
  return champ?.positions.find((r) => r !== 'JUNGLE') || null;
}

// The game with corrected roles; the same object when nothing changes.
export function withPositions(db: Db, game: CompactGame): CompactGame {
  if (game.mode !== 'CLASSIC') return game;
  const fixed = new Map<number, Role | null>();
  for (const id of new Set(game.players.map((p) => p.team))) {
    const team = game.players.filter((p) => p.team === id);
    if (team.length !== ROLES.length) for (const p of team) fixed.set(p.pid, lonePosition(db, p));
    else if (!plausible(team)) assign(db, team).forEach((role, i) => fixed.set(team[i].pid, role));
  }
  if (!game.players.some((p) => fixed.has(p.pid) && fixed.get(p.pid) !== p.pos)) return game;
  return { ...game, players: game.players.map((p) => (fixed.has(p.pid) ? { ...p, pos: fixed.get(p.pid) ?? null } : p)) };
}

// Games cached before the roles were corrected.
export function repairPositions(db: Db, store: MatchStore): void {
  store.transform((g) => withPositions(db, g));
}
