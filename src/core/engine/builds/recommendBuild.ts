// Item build recommendation. Items are scored from their parsed stats against the
// champion's class weights and from what their passives do, adjusted for the enemy laner and
// enemy team threats (damage type, healing, tanks, burst, crowd control, auto-attackers,
// shields; in a match the enemies' real stats and items). The build is then picked item by
// item: each pick is the best next to the items already bought or chosen (synergy.ts).
import type { Champion, Db, Item } from '../../data/types.ts';
import type { TextKey } from '../../shared/json.ts';
import { aramRole } from '../aram/aramRole.ts';
import { askedFor, askedTogether, augmentReasons } from '../aram/augmentItems.ts';
import { recommendLoadout } from '../loadout/recommendLoadout.ts';
import { knownBoots, knownItems } from '../knowledge/items.ts';
import { itemLessons } from '../history/learning.ts';
import { applyEnemyItems, fedEnemy, threatWeights } from '../live/enemyItems.ts';
import { expectedDefence } from '../live/expectedDefence.ts';
import { enemyDefence } from '../live/enemyProfile.ts';
import { nextPurchase, paidShare, purchaseOrder } from '../live/purchases.ts';
import type { Build, BuildClass, BuildRequest, ItemStyle, Threats } from '../types.ts';
import { classOf } from './classOf.ts';
import { effectScore } from './itemEffects.ts';
import { itemStyle } from './itemStyle.ts';
import { baseScore, conflicts, coreBonus, fedAnswered, knownScore, lateItem, situational, usable, WEIGHTS, type SituationalReason } from './itemScoring.ts';
import { aramStarters, pickBoots, pickStarters } from './starters.ts';
import { pickSupportItem } from './supportItem.ts';
import { synergy, synergyScore } from './synergy.ts';
import { analyzeThreats, threatLines } from './threats.ts';

interface Scored {
  item: Item;
  base: number;
  // The player's own results; twice the weight next to a known list, whose items are further apart.
  lesson: number;
  top: string[];
  sit: SituationalReason[];
  learned: TextKey[];
  // Place in the champion's own item list; Infinity when it is not there.
  rank: number;
  // The most its general worth can count for.
  limit: number;
  sitScore: number;
  // What the player's augments add: as sure at the start of a match as at its end.
  augment: number;
  // Share of its price already in the inventory as parts: changing plans wastes them.
  paid: number;
}

const PAID = 3;

function scoreItems(db: Db, champ: Champion, cls: ItemStyle, t: Threats, req: BuildRequest, known: string[]): Scored[] {
  const lessons = itemLessons(req.history || null, { championId: req.championId, enemyId: req.enemyId || null, enemyIds: req.enemyIds || [] });
  const fits = (i: Item) => known.includes(i.nameEn) || !known.length || usable(i, cls);
  return db.items.filter((i) => i.category === 'legendary' && !(req.aram && i.noAram) && fits(i)).map((item) => {
    const base = baseScore(item, WEIGHTS[cls], champ);
    const enemies = situational(item, cls, t);
    const augment = augmentReasons(item, champ, req.augments || []);
    const lesson = lessons[item.id];
    // The player's own results with this champion in similar matches nudge item values.
    const learned = lesson && Math.abs(lesson.bonus) >= 0.1
      ? [{ key: lesson.bonus > 0 ? 'build.historyWin' : 'build.historyLoss', params: { wins: lesson.wins, games: lesson.games } }] : [];
    // Heal and shield power and mana regeneration mark an enchanter's item: its effects serve allies.
    const forAllies = cls !== 'enchanter' && (item.features.stats.hsp || item.features.stats.manaRegen) ? 1.5 : 0;
    // Crit chance is paid for and unused by a style that does not build crit.
    const wasted = (WEIGHTS[cls].crit || 0) < 0.5 && 'crit' in item.features.stats ? 1 : 0;
    const place = known.indexOf(item.nameEn);
    const rank = place < 0 ? Infinity : place;
    const own = place >= 0 ? knownScore(place)
      : base.score + effectScore(item, cls).score + (known.length ? 0 : coreBonus(item, cls)) - forAllies - wasted;
    return {
      item, base: own, lesson: lesson ? lesson.bonus * (known.length ? 2 : 1) : 0, top: base.top, sit: [...enemies, ...augment], learned, rank,
      limit: known.length ? knownScore(4) - 0.1 : Infinity, sitScore: enemies.reduce((s, r) => s + r.v, 0),
      augment: augment.reduce((s, r) => s + r.v, 0),
      paid: paidShare(db, item, req.ownedItems || null),
    };
  });
}

// Adds items to `chosen` up to `size`: each time the one worth the most next to what is
// already there, never one whose passive is already in the build.
function grow(scored: Scored[], chosen: Item[], size: number, sitWeight: number, cls: ItemStyle, augments: number[]): Item[] {
  const out = [...chosen];
  while (out.length < size) {
    let best: Scored | null = null;
    let bestValue = -Infinity;
    for (const s of scored) {
      if (out.includes(s.item) || conflicts(s.item, out.filter((o) => !askedTogether(o, s.item, augments)))) continue;
      // The champion's own list is already in an order that works; another item only passes one of
      // its first five for the enemies or the player's results, not for its general worth.
      const worth = s.rank < Infinity ? s.base : Math.min(s.limit, s.base + synergyScore(s.item, out, cls));
      const value = worth + s.lesson + s.augment + s.paid * PAID + (s.sitScore - fedAnswered(s.item, s.sit, out)) * sitWeight;
      if (value > bestValue) { best = s; bestValue = value; }
    }
    if (!best) break;
    out.push(best.item);
  }
  return out;
}

function pickSituational(scored: Scored[], taken: Item[], cls: ItemStyle): Scored[] {
  const situ: Scored[] = [];
  const candidates = scored.filter((x) => x.sitScore + x.augment > 0 && x.base > 0.6 && (x.rank < Infinity || usable(x.item, cls)));
  for (const s of [...candidates].sort((a, b) => (b.sitScore + b.augment + b.base * 0.4) - (a.sitScore + a.augment + a.base * 0.4))) {
    if (situ.length >= 5) break;
    if (!taken.includes(s.item) && !conflicts(s.item, [...taken, ...situ.map((x) => x.item)])) situ.push(s);
  }
  return situ;
}

// The threats of a request: static champion traits, then what the match shows.
function threatsOf(db: Db, req: BuildRequest, laner: Champion | null, weights: Record<string, number>): Threats {
  const enemies = (req.enemyIds || []).map((id) => (id ? db.byId[id] : undefined)).filter((c): c is Champion => !!c);
  const t = applyEnemyItems(db, analyzeThreats(laner, enemies, (e) => weights[e.id] || 1), req.enemyItems || null, weights);
  const allies = Object.values(req.allyItems || {}).flat();
  return { ...t, defence: enemyDefence(db, req) || expectedDefence(db, req), fed: fedEnemy(enemies, weights), allyGrievous: allies.some((id) => !!db.itemById[id]?.features.flags.grievous) };
}

// Boots follow the item style where it changes what the champion needs: Akali (an assassin who
// builds AP) wants Sorcerer's Shoes, Ezreal (a marksman casting spells) wants haste.
function bootsClass(cls: BuildClass, style: ItemStyle): BuildClass {
  if (style === 'caster-ad') return 'assassin-ad';
  return ['onhit', 'crit-fighter', 'ap-attacker', 'caster-ad'].includes(style) ? cls : style as BuildClass;
}

export function recommendBuild(db: Db, req: BuildRequest): Build {
  const champ = db.byId[req.championId];
  if (!champ) throw new Error(`Unknown champion ${req.championId}`);
  const aram = !!req.aram;
  const enemyId = aram ? null : req.enemyId || null;
  const role = req.role || (aram ? aramRole(champ) : champ.positions[0]);
  const laner = enemyId ? db.byId[enemyId] || null : null;
  const cls = classOf(champ, role);
  const weights = threatWeights(db, req.enemyStats || null, req.enemyItems || null);
  const t = threatsOf(db, req, laner, weights);
  const owned = new Set((req.ownedItems || []).filter((id) => db.itemById[id] && db.itemById[id].category === 'legendary'));

  // Items follow the champion's own style where its kit differs from the class.
  const style = itemStyle(champ, cls, role);
  const known = knownItems(champ.id, role);
  const scored = scoreItems(db, champ, style, t, req, known);
  // The last items are finished late: they answer what the enemies will have by then. A finished
  // match (the review) has nothing left to expect.
  const later = req.enemyLevels && req.ownedItems ? scoreItems(db, champ, style, { ...t, defence: expectedDefence(db, req) }, req, known) : scored;
  const byItem = new Map([...later, ...scored].map((s) => [s.item, s]));
  // Items already bought in game stay in the build (first) and are never replaced. In a
  // running match the situation weighs more, so the core adapts too (not only boots).
  const have = scored.filter((s) => owned.has(s.item.id)).map((s) => s.item);
  const augments = req.augments || [];
  // Resistances are a tank's core, so theirs depends on the enemies from the first item.
  const tank = cls === 'tank' || cls === 'support-tank';
  const start = grow(scored, have, 3, t.live || tank ? 0.6 : 0.15, style, augments);
  // Buy order of the core: owned items first, then what an augment asks for, then the champion's
  // own order; without one, % penetration and multiplier items last.
  const place = (i: Item) => askedFor(i, augments) ? -1 : Math.min(byItem.get(i)?.rank ?? Infinity, 10 + lateItem(i)) - PAID * (byItem.get(i)?.paid || 0);
  const core = start.slice(0, 3).sort((a, b) => (Number(owned.has(b.id)) - Number(owned.has(a.id))) || (place(a) - place(b)));
  const taken = [...core, ...start.slice(3)];
  const situ = pickSituational(scored, taken, style);
  // In a running match the situation counts more: a fed burst enemy pulls Maw / Edge of Night in.
  // Boots in the slot the game does not report (role quest) leave room for a sixth item.
  // A champion without boots (Cassiopeia) has it too.
  const boots = pickBoots(db, bootsClass(cls, style), t, (WEIGHTS[style].as || 0) >= 0.8, knownBoots(champ.id), req.ownedItems);
  const size = req.hiddenBoots || !boots ? 6 : 5;
  // Around a champion's own core, the last items are the ones that answer the enemies.
  const answer = known.length ? 0.9 : t.live ? 0.6 : 0.3;
  const full = grow(later, taken, size, answer, style, augments).slice(0, size);
  // Why an item: the enemy situation, the player's history, and what it does with the rest.
  const reasonsOf = (item: Item): TextKey[] => {
    const s = byItem.get(item);
    const own = s ? [...s.sit, ...synergy(item, full.filter((x) => x !== item), style)].filter((r) => r.v > 0).sort((a, b) => b.v - a.v) : [];
    const usual = s && s.rank < Infinity ? [{ key: 'build.champItem' }] : [];
    return [...own.map((r) => ({ key: r.key, ...(r.params ? { params: r.params } : {}) })), ...(s ? s.learned : []), ...usual];
  };

  const build: Build = {
    championId: champ.id, enemyId, role, cls, style, aram, mayhem: aram && !!req.mayhem, threats: threatLines(t, weights),
    starters: aram ? aramStarters(db, cls, style, !!boots) : pickStarters(db, cls, role, laner),
    boots,
    support: role === 'SUPPORT' && !aram ? pickSupportItem(db, champ.id, style, t, req.ownedItems || null) : null,
    core: core.map((item) => ({ id: item.id, stats: byItem.get(item)?.top || [], owned: owned.has(item.id), reasons: reasonsOf(item) })),
    situational: situ.map((s) => ({ id: s.item.id, reasons: reasonsOf(s.item) })),
    full: full.map((i) => i.id),
    order: [],
    // The augments that speak for an item shown.
    augments: augments.filter((id) => [...full, ...situ.map((s) => s.item)].some((i) => augmentReasons(i, champ, [id]).length)),
    ...recommendLoadout(db, { champ, cls, role, laner, threats: t, aram }),
  };
  build.order = purchaseOrder(build);
  if (req.ownedItems) {
    build.next = nextPurchase(db, build, req.ownedItems, req.gold ?? null, req.hiddenBoots || null);
    const next = build.next && db.itemById[build.next.id];
    if (build.next && next) build.next.reasons = build.boots && next.id === build.boots.id ? [{ key: build.boots.reason }] : reasonsOf(next);
  }
  return build;
}
