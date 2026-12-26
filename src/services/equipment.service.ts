import type { GameItem, ShieldItem, WeaponItem } from "../data/items.js";
import { getItemById } from "../helpers/items.js";
import User, { type UserDocument } from "../models/user.js";

export type EquipmentSlot = "weapon" | "shield";

export interface EquipmentState {
  weapon: string | null;
  shield: string | null;
}

export interface EquippedStats {
  attack: number;
  defense: number;
  luck: number;
  blockChance: number;
}

export const rarityMultiplier: Record<GameItem["rarity"], number> = {
  common: 1,
  uncommon: 1.2,
  rare: 1.5,
  epic: 2,
  legendary: 3,
};

export async function equipItem(
  userId: string,
  itemId: string,
): Promise<EquipmentState> {
  const item = getItemById(itemId);
  if (!item) {
    throw new Error("Item not found.");
  }

  if (item.type !== "weapon" && item.type !== "shield") {
    throw new Error("Only weapons and shields can be equipped.");
  }

  const user = await User.findOne({ userId });
  if (!user) {
    throw new Error("User profile not found.");
  }

  const inventoryItem = user.items.find((inv) => inv.itemId === itemId);
  if (!inventoryItem || inventoryItem.quantity <= 0) {
    throw new Error("Item is not in your inventory.");
  }

  const slot: EquipmentSlot = item.type === "weapon" ? "weapon" : "shield";
  user.equipment[slot] = item.id;
  await user.save();

  return {
    weapon: user.equipment.weapon,
    shield: user.equipment.shield,
  };
}

export async function unequipItem(
  userId: string,
  slot: EquipmentSlot,
): Promise<EquipmentState> {
  const user = await User.findOne({ userId });
  if (!user) {
    throw new Error("User profile not found.");
  }

  user.equipment[slot] = null;
  await user.save();

  return {
    weapon: user.equipment.weapon,
    shield: user.equipment.shield,
  };
}

function scaledStat(base: number, rarity: GameItem["rarity"]): number {
  return Math.round(base * rarityMultiplier[rarity]);
}

export function getEquippedStats(user: UserDocument): EquippedStats {
  const weaponId = user.equipment?.weapon ?? null;
  const shieldId = user.equipment?.shield ?? null;

  const weaponItem = weaponId ? getItemById(weaponId) : undefined;
  const shieldItem = shieldId ? getItemById(shieldId) : undefined;

  const weapon =
    weaponItem?.type === "weapon" ? (weaponItem as WeaponItem) : null;
  const shield =
    shieldItem?.type === "shield" ? (shieldItem as ShieldItem) : null;

  const attackBase = weapon?.stats.damage ?? 0; // map damage -> attack internally
  const defenseBase = shield?.stats.defense ?? 0;

  const attack = weapon ? scaledStat(attackBase, weapon.rarity) : 0;
  const defense = shield ? scaledStat(defenseBase, shield.rarity) : 0;

  return {
    attack,
    defense,
    luck: 0, // hook for future equipment luck bonuses
    blockChance: shield?.stats.blockChance ?? 0,
  };
}
