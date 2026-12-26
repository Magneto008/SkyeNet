import { getCreatureById } from "../data/creatures.js";
import { getItemById } from "../data/items.js";
import type { UserDocument } from "../models/user.js";

export interface TotalStats {
  attack: number;
  defense: number;
  luck: number;
  critChance: number;
  blockChance: number;
  moraPercent: number;
  weaponName: string;
  shieldName: string;
  companionName: string;
}

export function getTotalStats(user: UserDocument): TotalStats {
  const weaponItem = user.equipment.weapon
    ? getItemById(user.equipment.weapon)
    : undefined;
  const shieldItem = user.equipment.shield
    ? getItemById(user.equipment.shield)
    : undefined;
  const companion = user.activeCompanion
    ? getCreatureById(user.activeCompanion)
    : undefined;

  const weapon = weaponItem?.type === "weapon" ? weaponItem : undefined;
  const shield = shieldItem?.type === "shield" ? shieldItem : undefined;

  const luckBuff = user.isBuffActive?.("luck") ? 10 : 0;
  const luck = user.baseLuck + (companion?.companionBonus.luck ?? 0) + luckBuff;

  const attack =
    user.baseAttack +
    (weapon?.attack ?? 0) +
    (companion?.companionBonus.attack ?? 0);

  const defense =
    user.baseDefense +
    (shield?.defense ?? 0) +
    (companion?.companionBonus.defense ?? 0);

  const critChance = Math.min(75, 5 + (weapon?.critBonus ?? 0) + luck * 1.2);
  const blockChance = Math.min(60, shield?.blockChance ?? 0);
  const moraPercent = companion?.companionBonus.moraPercent ?? 0;

  return {
    attack,
    defense,
    luck,
    critChance,
    blockChance,
    moraPercent,
    weaponName: weapon ? `${weapon.emoji} ${weapon.name}` : "None",
    shieldName: shield ? `${shield.emoji} ${shield.name}` : "None",
    companionName: companion ? `${companion.emoji} ${companion.name}` : "None",
  };
}
