import { describe, expect, it, mock } from "bun:test";
import type { UserDocument } from "../models/user.js";
import { addExperience } from "../utils/levelSystem.js";

function createMockUser(overrides: Partial<UserDocument> = {}) {
  const save = mock(async () => {});
  const user = {
    level: 1,
    experience: 0,
    health: 50,
    maxHealth: 100,
    save,
    ...overrides,
  } as unknown as UserDocument;
  return { user, save };
}

describe("addExperience", () => {
  it("adds XP without leveling up when below threshold", async () => {
    const { user, save } = createMockUser({ level: 1, experience: 50 });

    const result = await addExperience(user, 100);

    expect(result).toEqual({
      leveledUp: false,
      newLevel: 1,
      expToNext: 200,
      currentXP: 150,
    });
    expect(user.health).toBe(50);
    expect(user.maxHealth).toBe(100);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("levels up once, increases maxHealth by 15, and restores health", async () => {
    const { user, save } = createMockUser({
      level: 1,
      experience: 150,
      health: 20,
      maxHealth: 100,
    });

    const result = await addExperience(user, 100);

    expect(result).toEqual({
      leveledUp: true,
      newLevel: 2,
      expToNext: 300,
      currentXP: 50,
    });
    expect(user.maxHealth).toBe(115);
    expect(user.health).toBe(115);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("handles multiple level-ups in a single XP award", async () => {
    // L1->L2 costs 200, L2->L3 costs 300, total 500 -> leaves 75 XP at L3
    const { user, save } = createMockUser({
      level: 1,
      experience: 0,
      health: 10,
      maxHealth: 100,
    });

    const result = await addExperience(user, 575);

    expect(result).toEqual({
      leveledUp: true,
      newLevel: 3,
      expToNext: 400,
      currentXP: 75,
    });
    expect(user.maxHealth).toBe(130);
    expect(user.health).toBe(130);
    expect(save).toHaveBeenCalledTimes(1);
  });
});
