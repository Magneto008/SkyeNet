import mongoose, { type Model, Schema } from "mongoose";

/* ---------- Types ---------- */

interface InventoryItem {
  itemId: string;
  quantity: number;
}

interface Creature {
  creatureId: string;
  quantity: number;
}

interface EquipmentSlots {
  weapon: string | null;
  shield: string | null;
}

export type Buff = "life_shield" | "double_xp" | "luck";

/* ---------- Base User Shape (NO mongoose methods here) ---------- */

export interface IUser {
  userId: string;
  wallet: number;
  lastDaily: Date | null;

  items: InventoryItem[];
  creatures: Creature[];
  equipment: EquipmentSlots;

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

/* ---------- Document Type (THIS has .save()) ---------- */

export interface UserDocument extends IUser, mongoose.Document {
  isLifeShieldActive(): boolean;
  isDoubleXpActive(): boolean;
  isLuckActive(): boolean;
  applyBuff(buff: Buff, durationMs: number): void;
}

/* ---------- Sub Schemas ---------- */

const inventoryItemSchema = new Schema<InventoryItem>(
  {
    itemId: { type: String, required: true },
    quantity: { type: Number, required: true },
  },
  { _id: false },
);

const creatureSchema = new Schema<Creature>(
  {
    creatureId: { type: String, required: true },
    quantity: { type: Number, default: 1 },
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

/* ---------- User Schema ---------- */

const userSchema = new Schema<UserDocument>({
  userId: { type: String, required: true, unique: true },

  wallet: { type: Number, default: 0 },
  lastDaily: { type: Date, default: null },

  items: { type: [inventoryItemSchema], default: [] },
  creatures: { type: [creatureSchema], default: [] },
  equipment: {
    type: equipmentSchema,
    default: () => ({ weapon: null, shield: null }),
  },

  level: { type: Number, default: 1 },
  experience: { type: Number, default: 0 },

  health: { type: Number, default: 100 },
  maxHealth: { type: Number, default: 100 },

  lifeShieldExpires: { type: Number, default: 0 },
  doubleXpExpires: { type: Number, default: 0 },
  luckExpires: { type: Number, default: 0 },

  baseAttack: { type: Number, default: 10 },
  baseDefense: { type: Number, default: 10 },
  baseLuck: { type: Number, default: 10 },
});

/* ---------- Methods ---------- */

userSchema.methods.isLifeShieldActive = function () {
  return this.lifeShieldExpires > Date.now();
};

userSchema.methods.isDoubleXpActive = function () {
  return this.doubleXpExpires > Date.now();
};

userSchema.methods.isLuckActive = function () {
  return this.luckExpires > Date.now();
};

userSchema.methods.applyBuff = function (buff: Buff, durationMs: number) {
  const now = Date.now();

  if (buff === "life_shield") {
    this.lifeShieldExpires = this.isLifeShieldActive()
      ? this.lifeShieldExpires + durationMs
      : now + durationMs;
  }

  if (buff === "double_xp") {
    this.doubleXpExpires = this.isDoubleXpActive()
      ? this.doubleXpExpires + durationMs
      : now + durationMs;
  }

  if (buff === "luck") {
    this.luckExpires = this.isLuckActive()
      ? this.luckExpires + durationMs
      : now + durationMs;
  }
};

/* ---------- Model ---------- */

const User: Model<UserDocument> = mongoose.model<UserDocument>(
  "User",
  userSchema,
);

export default User;
