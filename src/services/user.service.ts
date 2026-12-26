import User, { type UserDocument } from "../models/user.js";

export async function getOrCreateUser(userId: string): Promise<UserDocument> {
  let user = await User.findOne({ userId });
  if (!user) {
    user = await User.create({ userId });
  }
  return user;
}

export function expRequiredForLevel(level: number): number {
  return 200 + (level - 1) * 100;
}

export function addItemToUser(
  user: UserDocument,
  itemId: string,
  quantity = 1,
): void {
  const existing = user.items.find((entry) => entry.itemId === itemId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    user.items.push({ itemId, quantity });
  }
}

export function removeItemFromUser(
  user: UserDocument,
  itemId: string,
  quantity = 1,
): boolean {
  const existing = user.items.find((entry) => entry.itemId === itemId);
  if (!existing || existing.quantity < quantity) return false;
  existing.quantity -= quantity;
  if (existing.quantity <= 0) {
    user.items = user.items.filter((entry) => entry.itemId !== itemId);
  }
  return true;
}

export function addCreatureToUser(
  user: UserDocument,
  creatureId: string,
  quantity = 1,
): void {
  const existing = user.creatures.find((c) => c.creatureId === creatureId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    user.creatures.push({ creatureId, quantity });
  }
}

export function applyExperience(
  user: UserDocument,
  rawAmount: number,
): {
  xpGained: number;
  leveledUp: boolean;
  levelsGained: number;
  newLevel: number;
  expToNext: number;
  currentXP: number;
} {
  const doubleXp = user.isBuffActive?.("double_xp") ?? false;
  const xpGained = doubleXp ? rawAmount * 2 : rawAmount;
  user.experience += xpGained;

  let levelsGained = 0;

  while (user.experience >= expRequiredForLevel(user.level)) {
    user.experience -= expRequiredForLevel(user.level);
    user.level += 1;
    user.maxHealth += 15;
    user.health = user.maxHealth;
    user.baseAttack += 2;
    user.baseDefense += 1;
    levelsGained += 1;
  }

  return {
    xpGained,
    leveledUp: levelsGained > 0,
    levelsGained,
    newLevel: user.level,
    expToNext: expRequiredForLevel(user.level),
    currentXP: user.experience,
  };
}
