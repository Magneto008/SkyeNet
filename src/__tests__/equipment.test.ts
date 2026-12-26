import { describe, expect, it } from "bun:test";
import { itemsData } from "../data/items.js";
import type { UserDocument } from "../models/user.js";
import {
  getEquippedStats,
  rarityMultiplier,
} from "../services/equipment.service.js";

function createUserWithEquipment(weapon: string | null, shield: string | null) {
  return {
    equipment: { weapon, shield },
  } as unknown as UserDocument;
}

describe("getEquippedStats", () => {
  it("returns zeroes when nothing is equipped", () => {
    const stats = getEquippedStats(createUserWithEquipment(null, null));

    expect(stats).toEqual({
      attack: 0,
      defense: 0,
      luck: 0,
      blockChance: 0,
    });
  });

  it("returns zeroes for unknown item IDs", () => {
    const stats = getEquippedStats(
      createUserWithEquipment("missing_weapon", "missing_shield"),
    );

    expect(stats).toEqual({
      attack: 0,
      defense: 0,
      luck: 0,
      blockChance: 0,
    });
  });

  it("scales weapon attack and shield defense by rarity multiplier", () => {
    const weapon = itemsData.find((item) => item.type === "weapon");
    const shield = itemsData.find((item) => item.type === "shield");

    expect(weapon).toBeDefined();
    expect(shield).toBeDefined();

    if (!weapon || weapon.type !== "weapon") return;
    if (!shield || shield.type !== "shield") return;

    const stats = getEquippedStats(
      createUserWithEquipment(weapon.id, shield.id),
    );

    expect(stats.attack).toBe(
      Math.round(weapon.stats.damage * rarityMultiplier[weapon.rarity]),
    );
    expect(stats.defense).toBe(
      Math.round(shield.stats.defense * rarityMultiplier[shield.rarity]),
    );
    expect(stats.blockChance).toBe(shield.stats.blockChance ?? 0);
  });
});
