// The game's item groups: a player can hold only one finished item of each. The database does
// not say which item is in which group, so the finished ones are listed here
// (https://wiki.leagueoflegends.com/en-us/Item_group).
export const ITEM_GROUPS: Record<string, number[]> = {
  // Banshee's Veil, Edge of Night
  Annul: [3102, 3814],
  // Bloodletter's Curse, Cryptbloom, Terminus, Void Staff
  Blight: [8010, 3137, 3302, 3135],
  // Black Cleaver, Lord Dominik's Regards, Mortal Reminder, Serylda's Grudge, Terminus
  Fatality: [3071, 3036, 3033, 6694, 3302],
  // Profane Hydra, Ravenous Hydra, Stridebreaker, Titanic Hydra
  Hydra: [6698, 3074, 6631, 3748],
  // Sunfire Aegis, Hollow Radiance
  Immolate: [3068, 6664],
  // Archangel's Staff, Immortal Shieldbow, Maw of Malmortius, Protoplasm Harness, Sterak's Gage
  Lifeline: [3003, 6673, 3156, 2525, 3053],
  // Archangel's Staff, Manamune, Winter's Approach
  Manaflow: [3003, 3004, 3119],
  // Dusk and Dawn, Essence Reaver, Iceborn Gauntlet, Lich Bane, Trinity Force
  Spellblade: [2510, 3508, 6662, 3100, 3078],
};

export const sameGroup = (a: number, b: number) => Object.values(ITEM_GROUPS).some((ids) => ids.includes(a) && ids.includes(b));
