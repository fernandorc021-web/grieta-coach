// When the dragon and Baron Nashor come back, from the kills the game announces to everyone
// (the same countdown its own scoreboard gives). Only for the classic Summoner's Rift: the
// other modes have their own times.
import type { LiveGame } from './types.ts';

const FIRST = { dragon: 5 * 60, baron: 20 * 60 };
const DRAKE_RESPAWN = 5 * 60;
const ELDER_RESPAWN = 6 * 60;
const BARON_RESPAWN = 6 * 60;
const SOUL = 4;

export interface ObjectiveTimer {
  key: 'dragon' | 'elder' | 'baron';
  // Seconds left; 0 when it is already on the map.
  left: number;
}

export function objectiveTimers(game: LiveGame): ObjectiveTimer[] {
  if (game.gameMode !== 'CLASSIC') return [];
  const last = (type: string) => Math.max(-1, ...game.feed.filter((e) => e.type === type).map((e) => e.t));
  const left = (at: number) => Math.max(0, Math.ceil(at - game.gameTime));
  const drakes = (list: string[]) => list.filter((d) => d !== 'Elder').length;
  const elder = [game.objectives.ally, game.objectives.enemy].some((o) => drakes(o.dragons) >= SOUL);
  const dragon = last('dragons');
  const baron = last('barons');
  return [
    { key: elder ? 'elder' : 'dragon', left: left(dragon < 0 ? FIRST.dragon : dragon + (elder ? ELDER_RESPAWN : DRAKE_RESPAWN)) },
    { key: 'baron', left: left(baron < 0 ? FIRST.baron : baron + BARON_RESPAWN) },
  ];
}
