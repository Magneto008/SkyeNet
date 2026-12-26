import mongoose, { type Model, Schema } from "mongoose";
import type { BuffType } from "../data/items.js";

export interface InventoryEntry {
  itemId: string;
  quantity: number;
}

export interface CreatureEntry {
  creatureId: string;
  quantity: number;
}

export interface EquipmentSlots {
  weapon: string | null;
  shield: string | null;
}

export interface IUser {
  userId: string;
  wallet: number;
  lastDaily: Date | null;
  dailyStreak: number;
  tutorialCompleted: boolean;

  items: InventoryEntry[];
  creatures: CreatureEntry[];
  equipment: EquipmentSlots;
  activeCompanion: string | null;

  level: number;
  experience: number;
  health: number;
  maxHealth: number;

  lifeShieldExpires: number;
  doubleXpExpires: number;
  luckExpires: number;

  baseAttack: number;
  baseDefense: number;
  baseLuck: number;
}

export interface UserDocument extends IUser, mongoose.Document {
  isBuffActive(buff: BuffType): boolean;
  applyBuff(buff: BuffType, durationMs: number): void;
}

const inventorySchema = new Schema<InventoryEntry>(
  {
    itemId: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const creatureSchema = new Schema<CreatureEntry>(
  {
    creatureId: { type: String, required: true },
    quantity: { type: Number, default: 1, min: 1 },
  },
  { _id: false },
);

const equipmentSchema = new Schema<EquipmentSlots>(
  {
    weapon: { type: String, default: null },
    shield: { type: String, default: null },
  },
  { _id: false },
);

const userSchema = new Schema<UserDocument>(
  {
    userId: { type: String, required: true, unique: true },
    wallet: { type: Number, default: 100, min: 0 },
    lastDaily: { type: Date, default: null },
    dailyStreak: { type: Number, default: 0 },
    tutorialCompleted: { type: Boolean, default: false },

    items: { type: [inventorySchema], default: [] },
    creatures: { type: [creatureSchema], default: [] },
    equipment: {
      type: equipmentSchema,
      default: () => ({ weapon: null, shield: null }),
    },
    activeCompanion: { type: String, default: null },

    level: { type: Number, default: 1, min: 1 },
    experience: { type: Number, default: 0, min: 0 },
    health: { type: Number, default: 100, min: 0 },
    maxHealth: { type: Number, default: 100, min: 1 },

    lifeShieldExpires: { type: Number, default: 0 },
    doubleXpExpires: { type: Number, default: 0 },
    luckExpires: { type: Number, default: 0 },

    baseAttack: { type: Number, default: 10 },
    baseDefense: { type: Number, default: 6 },
    baseLuck: { type: Number, default: 5 },
  },
  { timestamps: true },
);

// Fast leaderboard queries
userSchema.index({ wallet: -1 });

userSchema.methods.isBuffActive = function (buff: BuffType): boolean {
  const now = Date.now();
  if (buff === "life_shield") return this.lifeShieldExpires > now;
  if (buff === "double_xp") return this.doubleXpExpires > now;
  return this.luckExpires > now;
};

userSchema.methods.applyBuff = function (buff: BuffType, durationMs: number) {
  const now = Date.now();
  if (buff === "life_shield") {
    this.lifeShieldExpires = Math.max(this.lifeShieldExpires, now) + durationMs;
  } else if (buff === "double_xp") {
    this.doubleXpExpires = Math.max(this.doubleXpExpires, now) + durationMs;
  } else {
    this.luckExpires = Math.max(this.luckExpires, now) + durationMs;
  }
};

const User: Model<UserDocument> =
  (mongoose.models.User as Model<UserDocument>) ||
  mongoose.model<UserDocument>("User", userSchema);

export default User;
