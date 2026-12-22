// How a champion's kit suits a single lane with constant team fights and no recalls: general
// rules read from its kit, not win rates.
import type { Champion } from '../../data/types.ts';
import { has, hasCC, isEngager, isFrontline, isPoker } from '../team/predicates.ts';
import type { Reason } from '../types.ts';

const isFlanker = (c: Champion) => c.attackType === 'MELEE' && has(c, ['ASSASSIN']) && c.ratings.toughness <= 1;
const isDuelist = (c: Champion) => c.attackType === 'MELEE' && has(c, ['SKIRMISHER']) && !hasCC(c);

export const ARAM_RULES: [string, number, (c: Champion) => boolean][] = [
  ['aram.poke', 9, isPoker],
  ['aram.ranged', 4, (c) => c.attackType === 'RANGED' && !isPoker(c)],
  ['aram.frontline', 7, isFrontline],
  ['aram.engage', 5, (c) => isEngager(c) && hasCC(c)],
  ['aram.sustain', 5, (c) => has(c, ['ENCHANTER']) || c.traits.heal >= 2],
  ['aram.area', 3, (c) => c.traits.zone >= 1 && c.ratings.damage >= 2],
  ['aram.needsFlank', -7, isFlanker],
  ['aram.duelist', -5, (c) => isDuelist(c) && !isFlanker(c)],
  ['aram.noReach', -5, (c) => c.attackType === 'MELEE' && c.ratings.mobility <= 1 && !isFrontline(c) && !hasCC(c)],
];

export const aramTraits = (c: Champion): Reason[] => ARAM_RULES.filter(([, , applies]) => applies(c)).map(([key, delta]) => ({ key, delta }));
