// Whole matches bought only with what the app says to buy: every purchase fits the gold and the
// inventory, and the build gets finished (needs `npm run fetch-data`).
import { test } from 'vitest';
import assert from 'node:assert';
import { loadDatabase } from '../../../helpers.ts';
import { recommendBuild } from '../../../../src/core/engine/builds/recommendBuild.ts';
import { planItem, slotsTaken, type PlanNode } from '../../../../src/core/engine/live/purchases.ts';

const db = loadDatabase();
const ENEMIES = ['Malphite', 'Lillia', 'Syndra', 'Jinx', 'Leona'];
// The enemies finish an item every two visits to the shop.
const ENEMY_ITEMS = ["Sunfire Aegis", "Liandry's Torment", "Luden's Echo", 'Infinity Edge', 'Locket of the Iron Solari'];
const id = (name: string) => db.items.find((i) => i.nameEn === name)?.id as number;
const legendaries = (inv: number[]) => inv.filter((i) => db.itemById[i].category === 'legendary').length;

const nodeOf = (node: PlanNode, wanted: number): PlanNode | null => (node.id === wanted && !node.owned ? node
  : node.children.map((c) => nodeOf(c, wanted)).find(Boolean) || null);

function usedParts(node: PlanNode, inv: number[]): void {
  for (const c of node.children) {
    if (c.owned) inv.splice(inv.indexOf(c.id), 1);
    else usedParts(c, inv);
  }
}

function play(championId: string): number[] {
  const inv = recommendBuild(db, { championId }).starters.map((s) => s.id).filter((i) => db.itemById[i].category === 'starter');
  let gold = 0;
  for (let visit = 1; visit <= 18; visit++) {
    gold += 1100;
    const enemyItems = Object.fromEntries(ENEMIES.map((e, i) => [e, visit > 2 + i ? [id(ENEMY_ITEMS[i])] : []]));
    const enemyLevels = Object.fromEntries(ENEMIES.map((e) => [e, Math.min(18, visit + 3)]));
    for (;;) {
      const next = recommendBuild(db, { championId, enemyIds: ENEMIES, enemyItems, enemyLevels, ownedItems: inv, gold }).next;
      if (!next) assert.ok(legendaries(inv) >= 5, `${championId} done with ${inv.map((i) => db.itemById[i].nameEn).join()}`);
      if (!next?.buy) break;
      if (next.sell) {
        inv.splice(inv.indexOf(next.sell.id), 1);
        gold += next.sell.gold;
      }
      const node = nodeOf(planItem(db, next.id, inv), next.buy.id);
      assert.ok(node && next.buy.cost <= gold, championId);
      usedParts(node, inv);
      inv.push(node.id);
      gold -= next.buy.cost;
      assert.ok(slotsTaken(db, inv) <= 6, `${championId}: ${inv.map((i) => db.itemById[i].nameEn).join()}`);
    }
  }
  return inv;
}

test('following the app from the first item to the last finishes the build', () => {
  for (const c of ['Darius', 'Jinx', 'Ahri', 'Zed', 'Malphite', 'Vayne', 'Viego', 'Ezreal', 'Kayle']) {
    assert.strictEqual(legendaries(play(c)), 5, c);
  }
});
