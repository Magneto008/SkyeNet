import { describe, expect, it } from "bun:test";
import type { UserDocument } from "../models/user.js";
import {
  addItemToUser,
  applyExperience,
  removeItemFromUser,
} from "../services/user.service.js";

function mockUser(overrides: Partial<UserDocument> = {}): UserDocument {
  return {
    level: 1,
    experience: 0,
    health: 40,
    maxHealth: 100,
    baseAttack: 10,
    baseDefense: 6,
    items: [],
    isBuffActive: () => false,
    ...overrides,
  } as unknown as UserDocument;
}

describe("user progression", () => {
  it("handles multi-level jumps and boosts stats + heals", () => {
    const user = mockUser();
    const res = applyExperience(user, 550); // L1: 200, L2: 300 -> L3 with 50 XP

    expect(res.leveledUp).toBe(true);
    expect(res.levelsGained).toBe(2);
    expect(res.newLevel).toBe(3);
    expect(res.currentXP).toBe(50);
    expect(user.maxHealth).toBe(130);
    expect(user.health).toBe(130);
    expect(user.baseAttack).toBe(14);
    expect(user.baseDefense).toBe(8);
  });

  it("doubles XP when double_xp buff is active", () => {
    const user = mockUser({ isBuffActive: (b) => b === "double_xp" });
    const res = applyExperience(user, 100);
    expect(res.xpGained).toBe(200);
    expect(res.leveledUp).toBe(true);
    expect(res.newLevel).toBe(2);
  });

  it("adds and removes inventory items cleanly", () => {
    const user = mockUser();
    addItemToUser(user, "iron_ore", 3);
    addItemToUser(user, "iron_ore", 2);
    expect(user.items).toEqual([{ itemId: "iron_ore", quantity: 5 }]);

    expect(removeItemFromUser(user, "iron_ore", 6)).toBe(false);
    expect(removeItemFromUser(user, "iron_ore", 5)).toBe(true);
    expect(user.items).toEqual([]);
  });
});
