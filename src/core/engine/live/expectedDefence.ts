// What the enemies will have once a build's last items are bought: their level and items by then,
// from what they own now and what their champions usually buy (knowledge/items.ts).
import type { Db } from '../../data/types.ts';
import { knownItems } from '../knowledge/items.ts';
import type { BuildRequest, Threats } from '../types.ts';
import { enemyDefence } from './enemyProfile.ts';

const LEVEL = 14;
const ITEMS = 3;

type Request = Pick<BuildRequest, 'enemyIds' | 'enemyId' | 'enemyLevels' | 'enemyItems'>;

export function expectedDefence(db: Db, req: Request): Threats['defence'] {
  const ids = [...new Set([req.enemyId, ...(req.enemyIds || [])])].filter((id): id is string => !!id && !!db.byId[id]);
  const enemyItems = Object.fromEntries(ids.map((id) => {
    const owned = (req.enemyItems || {})[id] || [];
    const finished = owned.filter((i) => db.itemById[i]?.category === 'legendary').length;
    const usual = knownItems(id, db.byId[id].positions[0]).map((name) => db.items.find((i) => i.nameEn === name)?.id)
      .filter((i): i is number => !!i && !owned.includes(i));
    return [id, [...owned, ...usual.slice(0, Math.max(0, ITEMS - finished))]];
  }));
  const enemyLevels = Object.fromEntries(ids.map((id) => [id, Math.max(LEVEL, (req.enemyLevels || {})[id] || 0)]));
  const defence = enemyDefence(db, { enemyId: req.enemyId, enemyItems, enemyLevels });
  return defence && { ...defence, expected: true };
}
