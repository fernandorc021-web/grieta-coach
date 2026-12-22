// The role whose knowledge (class, runes, ability order) fits a champion where nobody has one.
// Everyone earns the same gold in ARAM, so supports build like the solo-lane version of
// themselves, except the enchanters, whose job is still their allies.
import type { Champion, Role } from '../../data/types.ts';
import { hasArchetype as has } from '../archetypes.ts';

export function aramRole(c: Champion): Role {
  const main = c.positions[0] || 'MIDDLE';
  return main === 'SUPPORT' && !has(c, ['ENCHANTER']) ? 'MIDDLE' : main;
}
