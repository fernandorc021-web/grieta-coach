// The item a support turns World Atlas into, first choice and alternative. Written from what each
// kit triggers and checked against what professional supports finish recent games with (each player
// counted once). Champions left out follow their build class.
import type { ItemStyle } from '../types.ts';

export const CELESTIAL = 'Celestial Opposition';
export const DREAM = 'Dream Maker';
export const ZAZZAK = "Zaz'Zak's Realmspike";
export const SLEIGH = 'Solstice Sleigh';
export const BLOODSONG = 'Bloodsong';

type Choice = [first: string, other: string];

const CHAMPIONS: Record<string, Choice> = {
  Alistar: [CELESTIAL, SLEIGH], Bard: [BLOODSONG, CELESTIAL], Blitzcrank: [CELESTIAL, BLOODSONG], Braum: [SLEIGH, CELESTIAL],
  Camille: [BLOODSONG, CELESTIAL], Janna: [SLEIGH, DREAM], Karma: [DREAM, SLEIGH], Leona: [BLOODSONG, CELESTIAL],
  Morgana: [CELESTIAL, ZAZZAK], Nautilus: [CELESTIAL, BLOODSONG], Neeko: [CELESTIAL, ZAZZAK], Pantheon: [BLOODSONG, CELESTIAL],
  Poppy: [CELESTIAL, BLOODSONG], Pyke: [CELESTIAL, BLOODSONG], Renata: [CELESTIAL, SLEIGH], Seraphine: [DREAM, BLOODSONG],
  Shaco: [BLOODSONG, ZAZZAK], Sona: [BLOODSONG, DREAM], TahmKench: [SLEIGH, CELESTIAL], Velkoz: [CELESTIAL, ZAZZAK],
  Zilean: [SLEIGH, CELESTIAL],
};

const MAGES: ItemStyle[] = ['mage-burst', 'mage-battle', 'mage-artillery', 'ap-attacker'];

export function supportChoice(id: string, style: ItemStyle): Choice {
  if (CHAMPIONS[id]) return CHAMPIONS[id];
  if (style === 'enchanter') return [DREAM, CELESTIAL];
  if (MAGES.includes(style)) return [ZAZZAK, CELESTIAL];
  if (['tank', 'support-tank', 'ap-bruiser'].includes(style)) return [CELESTIAL, SLEIGH];
  return [BLOODSONG, CELESTIAL];
}
