// The player's own inventory decides the next item to buy: the buy order, the recipe tree
// against what is owned, and the biggest part affordable right now.
import type { Db, Item } from '../../data/types.ts';
import type { Build, NextPurchase } from '../types.ts';

// Rune-granted Slightly Magical Boots count as plain Boots when planning purchases.
const ALIASES: Record<number, number> = { 2422: 1001 };
// Boots the shop does not sell, so the database lacks them: Symbiotic Soles and its upgrades
// (Synchronized Souls, Forever Forward), Mobility Boots, Ghostcrawlers.
const UNLISTED_BOOTS = new Set([3005, 3010, 3013, 3117, 3176]);
const TRINKETS = new Set([3330, 3340, 3363, 3364, 3513]);
const INVENTORY_SLOTS = 6;

// Finished boots in the inventory, wherever they sit (the boots slot too). Riot does not tag every
// upgrade as boots (Gunmetal Greaves), so anything built from a pair of boots counts as well.
export function isFinishedBoots(db: Db, id: number): boolean {
  if (UNLISTED_BOOTS.has(id)) return true;
  const it = db.itemById[id];
  if (!it) return false;
  return it.category === 'boots' || it.category === 'boots-upgrade' || it.from.some((f) => db.itemById[f]?.category === 'boots');
}

export interface PlanNode {
  id: number;
  owned: boolean;
  // Gold still needed for this node.
  cost: number;
  children: PlanNode[];
}

// Buy order: first item, boots, then the rest (owned items keep their place at the front). The
// build has five items, six when the boots sit in the extra slot.
export function purchaseOrder(build: Pick<Build, 'full' | 'boots'>): number[] {
  const full = build.full.slice(0, 6);
  const boots = build.boots ? [build.boots.id] : [];
  return [...full.slice(0, 1), ...boots, ...full.slice(1)];
}

// The recipe tree of `id` against the inventory: owned parts are used up (each once) and
// cost nothing.
export function planItem(db: Db, id: number, owned: number[] | null): PlanNode {
  const inv = (owned || []).map((x) => ALIASES[x] || x);
  const take = (x: number) => { const i = inv.indexOf(x); if (i < 0) return false; inv.splice(i, 1); return true; };
  const walk = (x: number, top: boolean): PlanNode => {
    if (!top && take(x)) return { id: x, owned: true, cost: 0, children: [] };
    const it = db.itemById[x];
    const children = (it.from || []).filter((c) => db.itemById[c]).map((c) => walk(c, false));
    const cost = (children.length ? it.gold.base : it.gold.total) + children.reduce((s, c) => s + c.cost, 0);
    return { id: x, owned: false, cost, children };
  };
  return walk(id, true);
}

// Inventory slots taken (the trinket slot and sellable consumables aside; items the database
// does not know still take a slot).
export function slotsTaken(db: Db, owned: number[] | null): number {
  return (owned || []).filter((id) => {
    const cat = db.itemById[id]?.category;
    return !TRINKETS.has(id) && cat !== 'trinket' && cat !== 'consumable';
  }).length;
}

const ownedParts = (node: PlanNode): number => node.children.reduce((s, c) => s + (c.owned ? 1 : ownedParts(c)), 0);

// Share (0–1) of an item's price already paid with parts in the inventory.
export function paidShare(db: Db, item: Item, owned: number[] | null): number {
  return owned?.length ? 1 - planItem(db, item.id, owned).cost / item.gold.total : 0;
}

// What to buy now towards `node`: the whole item when affordable, else the most expensive
// missing part that fits in `gold` and in the `free` slots, counting those its own parts leave
// (null when there is none: time to save).
function buyNow(node: PlanNode, gold: number, free: number): PlanNode | null {
  if (node.cost <= gold) return node;
  let best: PlanNode | null = null;
  const visit = (n: PlanNode) => n.children.forEach((c) => {
    if (c.owned) return;
    if (c.cost <= gold && 1 - ownedParts(c) <= free && (!best || c.cost > best.cost)) best = c;
    visit(c);
  });
  visit(node);
  return best;
}

// What to sell when the slots are full: an item the remaining build has no use for, a starting
// item before a loose part.
function spareItem(db: Db, order: number[], owned: number[]): Item | null {
  const used = (node: PlanNode): number[] => node.children.flatMap((c) => (c.owned ? [c.id] : used(c)));
  const needed = new Set(order.filter((id) => db.itemById[id] && !owned.includes(id)).flatMap((id) => used(planItem(db, id, owned))));
  const spare = owned.map((id) => db.itemById[id])
    .filter((it): it is Item => !!it && ['starter', 'component'].includes(it.category) && !needed.has(it.id) && it.nameEn !== 'Boots');
  return spare.sort((a, b) => Number(b.category === 'starter') - Number(a.category === 'starter') || a.gold.total - b.gold.total)[0] || null;
}

// Next purchase: the first item of the buy order not owned yet, the part to buy for it now
// and its direct parts (owned or not). An item that would not fit the inventory (six slots
// full and none of its parts owned, boots as a seventh item) is skipped, unless something can be
// sold for it. Hidden boots (in a slot the game does not report) take no inventory slot: finished
// ones end the boots, plain ones are a part of the boots to buy.
export function nextPurchase(db: Db, build: Pick<Build, 'full' | 'boots'>, owned: number[] | null, gold: number | null = null,
  hidden: { id: number | null; finished: boolean } | null = null): NextPurchase | null {
  const have = new Set(owned || []);
  const bootsDone = (owned || []).some((id) => isFinishedBoots(db, id)) || !!hidden?.finished;
  const taken = slotsTaken(db, owned);
  const order = purchaseOrder(build);
  const spare = taken >= INVENTORY_SLOTS ? spareItem(db, order, owned || []) : null;
  for (const id of order) {
    if (have.has(id) || !db.itemById[id]) continue;
    const isBoots = !!build.boots && id === build.boots.id;
    if (isBoots && bootsDone) continue;
    const hiddenPart = isBoots && hidden && hidden.id !== null ? [hidden.id] : [];
    const plan = planItem(db, id, [...(owned || []), ...hiddenPart]);
    const fits = hiddenPart.length > 0 || taken - ownedParts(plan) + 1 <= INVENTORY_SLOTS;
    if (!fits && !spare) continue;
    let buy = gold === null || !fits ? null : buyNow(plan, gold, INVENTORY_SLOTS - taken);
    // Selling is worth it only for something better than what is sold, bought right away.
    const swap = gold !== null && !buy && spare ? buyNow(plan, gold + spare.gold.sell, INVENTORY_SLOTS - taken + 1) : null;
    const sold = swap && spare && swap.cost > spare.gold.total ? spare : null;
    if (sold) buy = swap;
    return {
      id,
      cost: plan.cost,
      buy: buy ? { id: buy.id, cost: buy.cost } : null,
      ...(sold ? { sell: { id: sold.id, gold: sold.gold.sell } } : {}),
      parts: plan.children.map((c) => ({ id: c.id, owned: c.owned, cost: c.cost })),
    };
  }
  return null;
}
