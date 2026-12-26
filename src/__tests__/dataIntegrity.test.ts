import { describe, expect, it } from "bun:test";
import { creaturesData } from "../data/creatures.js";
import { getItemById, itemsData } from "../data/items.js";
import { getMapById, mapsData } from "../data/maps.js";
import { craftingRecipes } from "../data/recipes.js";

describe("data integrity", () => {
  it("contains only unique IDs across items, creatures, maps, and recipes", () => {
    expect(new Set(itemsData.map((i) => i.id)).size).toBe(itemsData.length);
    expect(new Set(creaturesData.map((c) => c.id)).size).toBe(
      creaturesData.length,
    );
    expect(new Set(mapsData.map((m) => m.id)).size).toBe(mapsData.length);
    expect(new Set(craftingRecipes.map((r) => r.id)).size).toBe(
      craftingRecipes.length,
    );
  });

  it("ensures every map rarity weight sums to 100 and references valid items", () => {
    for (const map of mapsData) {
      const sum = Object.values(map.rarityWeights).reduce((a, b) => a + b, 0);
      expect(sum).toBe(100);
      for (const itemId of map.itemIds) {
        expect(getItemById(itemId)).toBeDefined();
      }
    }
  });

  it("ensures every recipe output and ingredient exists", () => {
    for (const recipe of craftingRecipes) {
      expect(getItemById(recipe.outputItemId)).toBeDefined();
      for (const ing of recipe.ingredients) {
        expect(getItemById(ing.itemId)).toBeDefined();
        expect(ing.quantity).toBeGreaterThan(0);
      }
    }
  });

  it("ensures every creature references valid maps and includes common tier", () => {
    expect(creaturesData.some((c) => c.rarity === "common")).toBe(true);
    for (const creature of creaturesData) {
      for (const mapId of creature.mapIds) {
        expect(getMapById(mapId)).toBeDefined();
      }
    }
  });

  it("contains zero hardcoded custom Discord emojis", () => {
    const customEmojiPattern = /<a?:\w+:\d+>/;
    for (const item of itemsData) {
      expect(customEmojiPattern.test(item.emoji)).toBe(false);
    }
    for (const creature of creaturesData) {
      expect(customEmojiPattern.test(creature.emoji)).toBe(false);
    }
    for (const map of mapsData) {
      expect(customEmojiPattern.test(map.emoji)).toBe(false);
    }
  });
});
