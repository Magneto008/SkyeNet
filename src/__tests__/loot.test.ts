import { describe, expect, it } from "bun:test";
import { getItemById } from "../data/items.js";
import { getMapById } from "../data/maps.js";
import {
  calculateVendorPrice,
  rollMapLoot,
  weightedPick,
} from "../services/loot.service.js";

describe("loot service", () => {
  it("picks items proportionally using weightedPick", () => {
    const result = weightedPick(
      [
        { item: "a", weight: 10 },
        { item: "b", weight: 90 },
      ],
      () => 0.5,
    );
    expect(result).toBe("b");
  });

  it("returns null when drop roll misses", () => {
    const forest = getMapById("pixel_forest");
    expect(forest).toBeDefined();
    if (!forest) return;
    expect(rollMapLoot(forest, 0, () => 0.99)).toBeNull();
  });

  it("returns a valid map item when drop roll hits", () => {
    const forest = getMapById("pixel_forest");
    expect(forest).toBeDefined();
    if (!forest) return;
    const item = rollMapLoot(forest, 0, () => 0.1);
    expect(item).not.toBeNull();
    if (item) {
      expect(forest.itemIds).toContain(item.id);
    }
  });

  it("prices vendor items within 85%-115% of base buy price", () => {
    const item = getItemById("ember_sword");
    expect(item).toBeDefined();
    if (!item) return;

    const minPrice = calculateVendorPrice(item, () => 0);
    const maxPrice = calculateVendorPrice(item, () => 1);
    expect(minPrice).toBe(Math.round(item.buyPrice * 0.85));
    expect(maxPrice).toBe(Math.round(item.buyPrice * 1.15));
  });
});
