// The finished items a player ended a game with against what the engine recommends for that
// champion, lane and enemy team, knowing what everyone had at the end.
import type { Db } from '../data/types.ts';
import { recommendBuild } from '../engine/builds/recommendBuild.ts';
import { knownItems } from '../engine/knowledge/items.ts';
import { conflicts } from '../engine/builds/itemScoring.ts';
import { isFinishedBoots } from '../engine/live/purchases.ts';
import type { LearningEntry } from '../engine/types.ts';
import { isAram, isMayhem } from '../shared/modes.ts';
import type { CompactGame, CompactPlayer } from '../matches/types.ts';
import type { BuildReview, ItemVerdict } from './types.ts';

const MAX_MISSING = 3;
// Items that turn into another one by themselves count as the one that was bought.
const BOUGHT_AS: Record<number, number> = { 3040: 3003, 3042: 3004, 3121: 3119 };

// history: the player's other games; the reviewed game itself is left out, or its own items
// would count as experience in their favour. Null when there is nothing to compare (another
// mode, unknown lane, no finished item).
export function reviewBuild(db: Db, game: CompactGame, me: CompactPlayer, history: LearningEntry[] = []): BuildReview | null {
  const aram = isAram(game.mode);
  if (!aram && (game.mode !== 'CLASSIC' || !me.pos)) return null;
  if (!game.full || !me.champ || !db.byId[me.champ]) return null;
  const legendary = me.items.map((id) => BOUGHT_AS[id] || id).filter((id) => db.itemById[id]?.category === 'legendary');
  if (!legendary.length) return null;
  const enemies = game.players.filter((p) => p.team !== me.team && p.champ);
  const by = <T>(players: CompactPlayer[], read: (p: CompactPlayer) => T) => Object.fromEntries(players.map((p) => [p.champ as string, read(p)]));
  const build = recommendBuild(db, {
    championId: me.champ,
    aram,
    mayhem: isMayhem(game.mode),
    augments: me.augments || null,
    role: me.pos,
    enemyId: aram ? null : enemies.find((p) => p.pos === me.pos)?.champ || null,
    enemyIds: enemies.map((p) => p.champ),
    enemyItems: by(enemies, (p) => p.items),
    enemyStats: by(enemies, (p) => ({ kills: p.k, deaths: p.d, assists: p.a })),
    enemyLevels: by(enemies, (p) => p.level),
    allyItems: by(game.players.filter((p) => p.team === me.team && p.pid !== me.pid && p.champ), (p) => p.items),
    history: history.filter((h) => String(h.id) !== String(game.id)),
  });
  // The champion's usual items are never a mistake, even when this enemy team called for others.
  const usual = knownItems(build.championId, build.role);
  const verdict = (id: number): ItemVerdict => {
    if (build.full.includes(id)) return 'planned';
    return build.situational.some((s) => s.id === id) || usual.includes(db.itemById[id].nameEn) ? 'situational' : 'other';
  };
  const bought: BuildReview['bought'] = legendary.map((id) => ({ id, verdict: verdict(id) }));
  const boots = me.items.find((id) => isFinishedBoots(db, id));
  if (boots && build.boots) {
    const fits = [build.boots.id, build.boots.upgrade].includes(boots) || !!db.itemById[boots]?.from.includes(build.boots.id);
    bought.push({ id: boots, verdict: fits ? 'planned' : 'other' });
  }
  const unplanned = legendary.filter((id) => verdict(id) === 'other').length;
  const kept = legendary.filter((id) => verdict(id) !== 'other').map((id) => db.itemById[id]);
  const reasons = new Map([...build.situational, ...build.core].map((x) => [x.id, x.reasons]));
  const missing = build.full.filter((id) => !legendary.includes(id) && !conflicts(db.itemById[id], kept)).slice(0, Math.min(MAX_MISSING, unplanned))
    .map((id) => ({ id, reasons: reasons.get(id) || [] }));
  return { bought, missing };
}
