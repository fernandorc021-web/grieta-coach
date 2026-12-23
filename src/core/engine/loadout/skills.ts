// Summoner spells by role and ability max order by class.
import type { Champion, ChampionSpell } from '../../data/types.ts';
import { knownMaxOrder } from '../knowledge/champions.ts';
import type { BuildClass, SkillOrder, Threats } from '../types.ts';

// [Flash's partner spell key, loadout.* reason]
function secondSpell(cls: BuildClass, role: string | null, laner: Champion | null, t: Threats): [string, string] {
  const squishy = ['marksman', 'mage-burst', 'mage-artillery', 'mage-battle', 'enchanter'].includes(cls);
  if (role === 'JUNGLE') return ['SummonerSmite', 'loadout.smite'];
  if (role === 'BOTTOM') return t.cc >= 2.2 ? ['SummonerBoost', 'loadout.cleanse'] : ['SummonerBarrier', 'loadout.barrierBot'];
  if (role === 'SUPPORT') {
    if (cls !== 'enchanter') return ['SummonerDot', 'loadout.ignite'];
    return t.burstAD + t.burstAP >= 0.25 ? ['SummonerExhaust', 'loadout.exhaust'] : ['SummonerHeal', 'loadout.heal'];
  }
  if (role === 'MIDDLE') {
    if (['assassin-ad', 'mage-burst'].includes(cls)) return ['SummonerDot', 'loadout.ignite'];
    if (squishy && laner && laner.archetypes.includes('ASSASSIN')) return ['SummonerBarrier', 'loadout.barrier'];
  }
  return ['SummonerTeleport', 'loadout.teleport'];
}

export function pickSpells(cls: BuildClass, role: string | null, laner: Champion | null, t: Threats): { spells: string[]; reason: string } {
  const [other, reason] = secondSpell(cls, role, laner, t);
  return { spells: ['SummonerFlash', other], reason };
}

// ARAM has neither Smite nor Teleport. The snowball gives melee champions and engagers the way in
// that the single lane denies them; the others stay back and want an answer to who jumps in.
export function aramSpells(champ: Champion, cls: BuildClass, t: Threats): { spells: string[]; reason: string } {
  const goesIn = champ.attackType === 'MELEE' || ['tank', 'support-tank', 'bruiser', 'ap-bruiser'].includes(cls);
  const [other, reason] = goesIn ? ['SummonerSnowball', 'loadout.aramSnowball']
    : t.burstAD + t.burstAP >= 0.25 ? ['SummonerBarrier', 'loadout.aramBarrier']
      : cls === 'enchanter' ? ['SummonerHeal', 'loadout.aramHeal']
        : cls === 'marksman' ? ['SummonerHaste', 'loadout.aramGhost'] : ['SummonerDot', 'loadout.aramIgnite'];
  return { spells: ['SummonerFlash', other], reason };
}

function abilityPriority(spell: ChampionSpell, cls: BuildClass): number {
  const labels = (spell.labels || []).join(' ').toLowerCase();
  let score = (labels.match(/damage/g) || []).length * 2;
  if (['enchanter', 'support-tank'].includes(cls)) score += (labels.match(/heal|shield/g) || []).length * 2.5;
  if (/cooldown/.test(labels)) score += 0.5;
  return score;
}

export function skillOrder(champ: Champion, cls: BuildClass, role: string | null = null): SkillOrder {
  const basics = champ.spells.slice(0, 3);
  const r = champ.spells[3];
  const fixed = knownMaxOrder(champ.id, role);
  const order = fixed ? fixed.split('') : basics.map((s, i) => ({ key: s.key, score: abilityPriority(s, cls) - i * 0.01 }))
    .sort((a, b) => b.score - a.score).map((x) => x.key);
  const standard = r && r.maxrank === 3 && basics.every((s) => s.maxrank === 5);
  if (!standard) return { max: order, levels: null, known: !!fixed };
  const ranks: Record<string, number> = { Q: 0, W: 0, E: 0, R: 0 };
  const levels: string[] = [];
  for (let lvl = 1; lvl <= 18; lvl++) {
    let key: string;
    if ([6, 11, 16].includes(lvl)) key = 'R';
    else if (lvl <= 3) key = order[lvl - 1];
    else key = order.find((k) => ranks[k] < 5 && ranks[k] < Math.ceil(lvl / 2)) || order.find((k) => ranks[k] < 5) || order[0];
    ranks[key] += 1;
    levels.push(key);
  }
  return { max: order, levels, known: !!fixed };
}
