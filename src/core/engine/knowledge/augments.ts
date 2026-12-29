// The ARAM: Mayhem augments that change what is worth buying, by the client's augment id, and the
// items they ask for. General rules read from what each augment does: Riot allows no augment win
// rates, and nothing here says which augment to choose. Any other augment leaves the build alone.
export interface AugmentRule {
  // Items the augment upgrades or its quest needs (English names).
  items?: string[];
  // Item effects (features.flags) and stats (features.stats) it multiplies.
  flags?: string[];
  stats?: string[];
}

const ON_HIT: AugmentRule = { flags: ['onHitDamage'] };
const ATTACKS: AugmentRule = { flags: ['onHitDamage'], stats: ['as'] };
const CRIT: AugmentRule = { stats: ['crit', 'critDmg'] };
const AP: AugmentRule = { flags: ['apMultiplier'] };
const HEALTH: AugmentRule = { stats: ['hp'] };
const MANA: AugmentRule = { stats: ['mana'] };
const HEALING: AugmentRule = { stats: ['hsp'] };

export const AUGMENTS: Record<number, AugmentRule> = {
  // Quests and item upgrades.
  1152: { items: ['Heartsteel'] },
  1156: { items: ["Rabadon's Deathcap", "Zhonya's Hourglass"] },
  1361: { items: ['Sunfire Aegis', 'Hollow Radiance'] },
  1318: { items: ["Zhonya's Hourglass"] },
  1319: { items: ['Sunfire Aegis', 'Hollow Radiance'] },
  1320: { items: ['The Collector'] },
  1336: { items: ['Infinity Edge'] },
  1340: { items: ["Mikael's Blessing"] },
  1411: { items: ['Thornmail'] },
  1996: { flags: ['spellblade'] },
  2140: { items: ['Ravenous Hydra'] },
  2143: { items: ['Sundered Sky'] },
  2157: { items: ["Death's Dance"] },
  3150: { items: ['Stormsurge'] },
  // On-hit effects and attack speed.
  1022: ON_HIT, 1029: ON_HIT, 1087: ON_HIT, 1107: ON_HIT, 1225: ON_HIT,
  1036: ATTACKS, 1058: ATTACKS,
  1052: { stats: ['as'] }, 1129: { stats: ['as'] },
  // Critical strikes: free crit chance pays for crit damage.
  1047: { stats: ['critDmg'] }, 1048: CRIT, 1077: CRIT, 1080: CRIT, 1092: CRIT,
  1030: AP, 1097: AP, 1180: AP, 1390: AP,
  1041: HEALTH, 1075: HEALTH, 1181: HEALTH, 1353: HEALTH,
  1056: MANA, 1311: MANA,
  1037: HEALING, 1076: HEALING, 1118: HEALING, 1141: HEALING, 1198: HEALING,
  1026: { stats: ['msPct'] }, 1081: { stats: ['msPct'] },
  1082: { stats: ['lethality'] },
  1098: { stats: ['haste'] },
};

export const AUGMENT_IDS = Object.keys(AUGMENTS).map(Number);
