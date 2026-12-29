// What an item gains from the augments the player already has.
import type { Champion, Item } from '../../data/types.ts';
import type { SituationalReason } from '../builds/itemScoring.ts';
import { AUGMENTS } from '../knowledge/augments.ts';

// In the units of the item scores: an item the augment names goes into the build; an effect or a
// stat it multiplies only moves an item up.
const NAMED = 4;
const EFFECT = 1.2;
const STAT = 0.9;

// Spellblade also hits with an attack, but only right after an ability: it is no on-hit item.
const hasEffect = (item: Item, flag: string) => !!item.features.flags[flag] && !(flag === 'onHitDamage' && item.features.flags.spellblade);

export const askedFor = (item: Item, augments: number[]) => augments.some((id) => !!AUGMENTS[id]?.items?.includes(item.nameEn));

export function augmentReasons(item: Item, champ: Champion, augments: number[]): SituationalReason[] {
  return augments.flatMap((id) => {
    const rule = AUGMENTS[id];
    if (!rule) return [];
    const stats = (rule.stats || []).filter((s) => s !== 'mana' || champ.resource === 'MANA');
    const v = askedFor(item, [id]) ? NAMED
      : rule.flags?.some((f) => hasEffect(item, f)) ? EFFECT
        : stats.some((s) => s in item.features.stats) ? STAT : 0;
    return v ? [{ v, key: 'build.augment', params: { augment: id } }] : [];
  });
}

// One augment asks for both items although they do not normally go together (Icathia's Fall).
export const askedTogether = (a: Item, b: Item, augments: number[]) => augments.includes(1361)
  && askedFor(a, [1361]) && askedFor(b, [1361]);
