// Starting items and boots for a build class.
import type { Champion, Db, Item } from '../../data/types.ts';
import type { Build, BuildClass, ItemStyle, Threats } from '../types.ts';

const MAGES: BuildClass[] = ['mage-burst', 'mage-battle', 'mage-artillery', 'enchanter'];

function mainStarter(db: Db, cls: BuildClass, role: string | null, laner: Champion | null): Item | undefined {
  const byName = (n: string) => db.items.filter((i) => i.nameEn === n).sort((a, b) => a.id - b.id)[0];
  if (role === 'SUPPORT') return db.items.find((i) => i.category === 'support' && i.nameEn === 'World Atlas') || db.items.find((i) => i.category === 'support');
  if (role === 'JUNGLE') return byName(cls === 'tank' ? 'Mosstomper Seedling' : (cls === 'assassin-ad' ? 'Gustwalker Hatchling' : 'Scorchclaw Pup'));
  if (MAGES.includes(cls) || cls === 'ap-bruiser') return byName("Doran's Ring");
  if (cls === 'tank' || (cls === 'bruiser' && laner && laner.attackType === 'RANGED')) return byName("Doran's Shield");
  return byName("Doran's Blade");
}

export function pickStarters(db: Db, cls: BuildClass, role: string | null, laner: Champion | null): Build['starters'] {
  const potion = db.items.filter((i) => i.nameEn === 'Health Potion').sort((a, b) => a.id - b.id)[0];
  const main = mainStarter(db, cls, role, laner);
  const potions = main && main.nameEn === "Doran's Ring" ? 2 : 1;
  const out: Build['starters'] = [];
  if (main) out.push({ id: main.id, count: 1 });
  if (potion) out.push({ id: potion.id, count: role === 'SUPPORT' ? 2 : potions });
  return out;
}

// ARAM opens with 1400 gold: a Guardian item, boots and three potions.
const TANKS: BuildClass[] = ['tank', 'support-tank'];
const ATTACKERS: ItemStyle[] = ['marksman', 'onhit', 'crit-fighter'];

function guardianItem(cls: BuildClass, style: ItemStyle): string {
  if (TANKS.includes(cls)) return "Guardian's Horn";
  if (MAGES.includes(cls) || cls === 'ap-bruiser' || style === 'ap-attacker') return "Guardian's Orb";
  return ATTACKERS.includes(style) ? "Guardian's Hammer" : "Guardian's Blade";
}

export function aramStarters(db: Db, cls: BuildClass, style: ItemStyle, wearsBoots = true): Build['starters'] {
  const wanted: [string, number][] = [[guardianItem(cls, style), 1], ...(wearsBoots ? [['Boots', 1] as [string, number]] : []), ['Health Potion', 3]];
  return wanted.flatMap(([name, count]) => {
    const item = db.items.filter((i) => i.nameEn === name && !i.noAram).sort((a, b) => a.id - b.id)[0];
    return item ? [{ id: item.id, count }] : [];
  });
}

// attacker: the champion's item style lives off attack speed, whatever its class.
function bootsChoice(cls: BuildClass, t: Threats, attacker: boolean, own?: string): [string, string] {
  // Mages keep their penetration against damage: they answer it from range and with items.
  const mage = ['mage-burst', 'mage-battle', 'mage-artillery'].includes(cls);
  if (t.cc >= 2 || (t.ap >= 0.6 && cls !== 'marksman' && !attacker && !mage)) return ["Mercury's Treads", 'build.bootsMercury'];
  // Those who live off attack speed give it up only against a team that is nearly all AD.
  const against = cls === 'marksman' || attacker ? 0.8 : 0.6;
  if (!mage && t.ad >= against && (t.autoAttack >= 0.4 || t.burstAD >= 0.2)) return ['Plated Steelcaps', 'build.bootsSteelcaps'];
  if (own) return [own, 'build.bootsChampion'];
  if (cls === 'marksman' || attacker) return ["Berserker's Greaves", 'build.bootsBerserker'];
  if (mage) return ["Sorcerer's Shoes", 'build.bootsSorcerer'];
  if (cls === 'enchanter' || cls === 'assassin-ad') return ['Ionian Boots of Lucidity', 'build.bootsLucidity'];
  return [t.ad >= t.ap ? 'Plated Steelcaps' : "Mercury's Treads", 'build.bootsDefault'];
}

// own: the champion's usual boots; null when it cannot wear any. owned: the inventory; a pair with
// a part of its own already bought stays, whatever the enemies buy next.
export function pickBoots(db: Db, cls: BuildClass, t: Threats, attacker = false, own?: string | null, owned?: number[] | null): Build['boots'] {
  if (own === null) return null;
  const [name, reason] = bootsChoice(cls, t, attacker, own);
  const plain = db.items.find((i) => i.nameEn === 'Boots')?.id;
  const started = plain && owned?.includes(plain)
    ? db.items.filter((i) => i.category === 'boots' && i.from.some((f) => f !== plain && owned.includes(f))) : [];
  const boots = started.find((i) => i.nameEn === name) || started[0]
    || db.items.find((i) => i.nameEn === name && i.category === 'boots') || db.items.find((i) => i.category === 'boots');
  return boots ? { id: boots.id, upgrade: boots.into[0] || null, reason } : null;
}
