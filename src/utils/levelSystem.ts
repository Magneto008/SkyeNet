import User from "../models/user.js";

/**
 * Adds experience to a user and handles level-ups.
 * XP requirement scales by level, and health increases on level-up.
 */
export async function addExperience(
  userId: string,
  amount: number
): Promise<{
  leveledUp: boolean;
  newLevel: number;
  expToNext: number;
  currentXP: number;
}> {
  // Fetch or create user
  let user = await User.findOne({ userId });
  if (!user) {
    user = await User.create({
      userId,
      wallet: 0,
      items: [],
      creatures: [],
      level: 1,
      experience: 0,
      health: 100,
      maxHealth: 100,
    });
  }

  // Add XP
  user.experience += amount;

  let leveledUp = false;

  // Loop in case they jump multiple levels
  while (true) {
    // XP required for next level
    const expToLevel = 200 + (user.level - 1) * 100;
    // Example progression:
    // L1 → 200 XP, L2 → 300 XP, L3 → 400 XP, etc.

    if (user.experience < expToLevel) break;

    // Deduct XP and apply level-up bonuses
    user.experience -= expToLevel;
    user.level += 1;
    user.maxHealth += 15; // Gain +15 max HP per level
    user.health = user.maxHealth;
    leveledUp = true;
  }

  await user.save();

  const expToNext = 200 + (user.level - 1) * 100;

  return {
    leveledUp,
    newLevel: user.level,
    expToNext,
    currentXP: user.experience,
  };
}
