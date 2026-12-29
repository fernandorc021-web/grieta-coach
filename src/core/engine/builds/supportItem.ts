// Which of the five support items to take when the World Atlas quest ends: the champion's usual one,
// or its alternative when that one answers the enemy team.
import type { Db } from '../../data/types.ts';
import { BLOODSONG, CELESTIAL, supportChoice, ZAZZAK } from '../knowledge/supportItems.ts';
import type { ItemStyle, SupportItem, Threats } from '../types.ts';

// The last step of the quest item, which the database does not list: the choice is open.
const BOUNTY_OF_WORLDS = 3867;

// The reason an item answers this enemy team, if it does.
function answers(name: string, t: Threats): string | null {
  if (name === CELESTIAL && t.burstAD + t.burstAP >= 0.6) return 'support.vsBurst';
  if ((name === ZAZZAK || name === BLOODSONG) && t.tanks >= 0.4) return 'support.vsTanks';
  return null;
}

export function pickSupportItem(db: Db, championId: string, style: ItemStyle, t: Threats, owned: number[] | null): SupportItem | null {
  const idOf = (name: string) => db.items.find((i) => i.category === 'support' && i.nameEn === name)?.id;
  const [usual, other] = supportChoice(championId, style);
  const swap = !answers(usual, t) && !!answers(other, t);
  const [first, second] = swap ? [other, usual] : [usual, other];
  const [id, alternative] = [idOf(first), idOf(second)];
  if (!id || !alternative) return null;
  const why = answers(first, t);
  const chosen = (owned || []).some((i) => db.itemById[i]?.category === 'support' && db.itemById[i].nameEn !== 'World Atlas');
  return {
    id, alternative, chosen, ready: !chosen && !!owned?.includes(BOUNTY_OF_WORLDS),
    reasons: [...(why ? [{ key: why }] : []), { key: `support.item.${id}` }],
  };
}
