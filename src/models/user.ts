import mongoose, { Document, Model } from "mongoose";

// Inventory Item and Creature interfaces
interface InventoryItem {
  itemId: string;
  quantity: number;
}

interface Creature {
  creatureId: string;
  quantity: number;
}

// Buff names (you can define custom buffs based on your system)
type Buff = "life_shield" | "double_xp" | "luck";

// Extend Document with our instance fields (no methods now)
export interface IUser extends Document {
  userId: string;
  wallet: number;
  lastDaily: Date | null;
  items: InventoryItem[];
  creatures: Creature[];
  level: number;
  experience: number;
  health: number;
  maxHealth: number;

  // Buff expirations (used for calculations during the interaction)
  lifeShieldExpires: number;
  doubleXpExpires: number;
  luckExpires: number;

  // Base Stats (you can calculate the total dynamically when needed)
  baseAttack: number;
  baseDefense: number;
  baseLuck: number;

  // Methods to check if buffs are active
  isLifeShieldActive(): boolean;
  isDoubleXpActive(): boolean;
  isLuckActive(): boolean;
  applyBuff(buff: Buff, durationMs: number): void;
}

// Schema for Inventory Item
const inventoryItemSchema = new mongoose.Schema<InventoryItem>(
  {
    itemId: { type: String, required: true },
    quantity: { type: Number, required: true },
  },
  { _id: false }
);

// Schema for Creature
const creatureSchema = new mongoose.Schema<Creature>(
  {
    creatureId: { type: String, required: true },
    quantity: { type: Number, default: 1 },
  },
  { _id: false }
);

// Main User Schema
const userSchema = new mongoose.Schema<IUser>({
  userId: { type: String, required: true, unique: true },
  wallet: { type: Number, default: 0 },
  lastDaily: { type: Date, default: null },
  items: [inventoryItemSchema],
  creatures: [creatureSchema],
  level: { type: Number, default: 1 },
  experience: { type: Number, default: 0 },
  health: { type: Number, default: 100 },
  maxHealth: { type: Number, default: 100 },

  // Buff expirations (used for dynamic calculations during interactions)
  lifeShieldExpires: { type: Number, default: 0 },
  doubleXpExpires: { type: Number, default: 0 },
  luckExpires: { type: Number, default: 0 },

  // Base stats (used for dynamic calculation during interactions like fights)
  baseAttack: { type: Number, default: 10 },
  baseDefense: { type: Number, default: 10 },
  baseLuck: { type: Number, default: 10 },
});

// --- Buff Active Methods ---
userSchema.methods.isLifeShieldActive = function () {
  return this.lifeShieldExpires > Date.now();
};

userSchema.methods.isDoubleXpActive = function () {
  return this.doubleXpExpires > Date.now();
};

userSchema.methods.isLuckActive = function () {
  return this.luckExpires > Date.now();
};

// --- Apply Buff Method ---
userSchema.methods.applyBuff = function (buff: Buff, durationMs: number) {
  const now = Date.now();
  switch (buff) {
    case "life_shield":
      this.lifeShieldExpires = this.isLifeShieldActive()
        ? this.lifeShieldExpires + durationMs
        : now + durationMs;
      break;
    case "double_xp":
      this.doubleXpExpires = this.isDoubleXpActive()
        ? this.doubleXpExpires + durationMs
        : now + durationMs;
      break;
    case "luck":
      this.luckExpires = this.isLuckActive()
        ? this.luckExpires + durationMs
        : now + durationMs;
      break;
  }
};

// Export the User model
const User: Model<IUser> = mongoose.model<IUser>("User", userSchema);
export default User;
