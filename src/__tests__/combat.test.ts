import { describe, expect, it } from "bun:test";
import { getCreatureById } from "../data/creatures.js";
import { simulateBattle } from "../services/combat.service.js";
import type { TotalStats } from "../services/equipment.service.js";

const strongStats: TotalStats = {
  attack: 60,
  defense: 25,
  luck: 10,
  critChance: 25,
  blockChance: 20,
  moraPercent: 10,
  weaponName: "Starlight Katana",
  shieldName: "Arcane Ward",
  companionName: "Chrome Saint",
};

const weakStats: TotalStats = {
  attack: 2,
  defense: 0,
  luck: 0,
  critChance: 0,
  blockChance: 0,
  moraPercent: 0,
  weaponName: "None",
  shieldName: "None",
  companionName: "None",
};

describe("simulateBattle", () => {
  it("never lets a winning player end with 0 HP and grants XP + Mora", () => {
    const slime = getCreatureById("moss_slime");
    expect(slime).toBeDefined();
    if (!slime) return;

    const result = simulateBattle(
      100,
      200,
      strongStats,
      slime,
      false,
      () => 0.5,
    );
    expect(result.won).toBe(true);
    expect(result.finalPlayerHp).toBeGreaterThan(0);
    expect(result.xpReward).toBe(slime.xpReward);
    expect(result.moraReward).toBeGreaterThan(0);
    expect(result.moraLost).toBe(0);
  });

  it("protects HP >= 1 and Mora when life_shield is active on defeat", () => {
    const dragon = getCreatureById("frost_dragon");
    expect(dragon).toBeDefined();
    if (!dragon) return;

    const result = simulateBattle(30, 1000, weakStats, dragon, true, () => 0.5);
    expect(result.won).toBe(false);
    expect(result.savedByShield).toBe(true);
    expect(result.finalPlayerHp).toBeGreaterThanOrEqual(1);
    expect(result.moraLost).toBe(0);
  });

  it("deducts Mora on defeat when no life_shield is active", () => {
    const dragon = getCreatureById("frost_dragon");
    expect(dragon).toBeDefined();
    if (!dragon) return;

    const result = simulateBattle(
      30,
      1000,
      weakStats,
      dragon,
      false,
      () => 0.5,
    );
    expect(result.won).toBe(false);
    expect(result.savedByShield).toBe(false);
    expect(result.moraLost).toBe(100);
    expect(result.finalPlayerHp).toBe(0);
  });
});
