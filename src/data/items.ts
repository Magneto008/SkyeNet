import type { Rarity } from "../utils/embeds.js";
import { emojiOr } from "./emojis.js";

export type ItemType =
  | "material"
  | "consumable"
  | "weapon"
  | "shield"
  | "charm";

export type BuffType = "life_shield" | "double_xp" | "luck";

interface BaseItem {
  id: string;
  name: string;
  emoji: string;
  description: string;
  rarity: Rarity;
  type: ItemType;
  buyPrice: number;
  sellPrice: number;
  /** Relative drop weight inside its rarity tier (0 = non-droppable). */
  dropWeight: number;
}

export interface MaterialItem extends BaseItem {
  type: "material";
}

export interface CharmItem extends BaseItem {
  type: "charm";
  befriendBonus: number; // e.g. 0.2 = +20%
}

export interface ConsumableItem extends BaseItem {
  type: "consumable";
  effect:
    | { kind: "heal"; amount: number }
    | { kind: "buff"; buff: BuffType; durationMs: number };
}

export interface WeaponItem extends BaseItem {
  type: "weapon";
  attack: number;
  critBonus: number; // percentage points
}

export interface ShieldItem extends BaseItem {
  type: "shield";
  defense: number;
  blockChance: number; // percentage points
}

export type GameItem =
  | MaterialItem
  | CharmItem
  | ConsumableItem
  | WeaponItem
  | ShieldItem;

const MINUTE = 60_000;

export const itemsData: GameItem[] = [
  // Materials
  {
    id: "timber",
    name: "Grove Timber",
    emoji: emojiOr("timber", "🪵"),
    description: "Sturdy wood gathered from Pixel Grove.",
    rarity: "common",
    type: "material",
    buyPrice: 40,
    sellPrice: 15,
    dropWeight: 100,
  },
  {
    id: "iron_ore",
    name: "Iron Ore",
    emoji: emojiOr("iron_ore", "🪨"),
    description: "Unrefined ore ready to be smelted into ingots.",
    rarity: "common",
    type: "material",
    buyPrice: 60,
    sellPrice: 25,
    dropWeight: 90,
  },
  {
    id: "iron_ingot",
    name: "Iron Ingot",
    emoji: emojiOr("iron_ingot", "🧱"),
    description: "A clean bar of forged iron for crafting gear.",
    rarity: "uncommon",
    type: "material",
    buyPrice: 220,
    sellPrice: 95,
    dropWeight: 0,
  },
  {
    id: "ember_shard",
    name: "Ember Shard",
    emoji: emojiOr("ember_shard", "🔥"),
    description: "A warm shard pulsing with volcanic heat.",
    rarity: "rare",
    type: "material",
    buyPrice: 450,
    sellPrice: 190,
    dropWeight: 55,
  },
  {
    id: "arcane_crystal",
    name: "Arcane Crystal",
    emoji: emojiOr("arcane_crystal", "🔮"),
    description: "Hums softly with concentrated magical energy.",
    rarity: "epic",
    type: "material",
    buyPrice: 900,
    sellPrice: 400,
    dropWeight: 35,
  },
  {
    id: "starlight_core",
    name: "Starlight Core",
    emoji: emojiOr("starlight_core", "🌟"),
    description: "An ultra-rare fragment fallen from the night sky.",
    rarity: "legendary",
    type: "material",
    buyPrice: 2500,
    sellPrice: 1100,
    dropWeight: 15,
  },

  // Consumables
  {
    id: "health_potion",
    name: "Health Potion",
    emoji: emojiOr("health_potion", "🧪"),
    description: "Restores 50 HP immediately.",
    rarity: "common",
    type: "consumable",
    buyPrice: 90,
    sellPrice: 35,
    dropWeight: 70,
    effect: { kind: "heal", amount: 50 },
  },
  {
    id: "greater_elixir",
    name: "Greater Elixir",
    emoji: emojiOr("greater_elixir", "⚗️"),
    description: "Restores 120 HP immediately.",
    rarity: "rare",
    type: "consumable",
    buyPrice: 280,
    sellPrice: 110,
    dropWeight: 30,
    effect: { kind: "heal", amount: 120 },
  },
  {
    id: "life_shield_scroll",
    name: "Ward of Life",
    emoji: emojiOr("life_shield_scroll", "🧿"),
    description: "Prevents death and Mora loss in explore & combat for 30m.",
    rarity: "rare",
    type: "consumable",
    buyPrice: 500,
    sellPrice: 200,
    dropWeight: 25,
    effect: { kind: "buff", buff: "life_shield", durationMs: 30 * MINUTE },
  },
  {
    id: "xp_tome",
    name: "Tome of Wisdom",
    emoji: emojiOr("xp_tome", "📘"),
    description: "Doubles all XP earned for 30 minutes.",
    rarity: "uncommon",
    type: "consumable",
    buyPrice: 350,
    sellPrice: 140,
    dropWeight: 35,
    effect: { kind: "buff", buff: "double_xp", durationMs: 30 * MINUTE },
  },
  {
    id: "fortune_tonic",
    name: "Fortune Tonic",
    emoji: emojiOr("fortune_tonic", "🍀"),
    description: "Boosts drop luck, crit chance, and befriend odds for 30m.",
    rarity: "rare",
    type: "consumable",
    buyPrice: 480,
    sellPrice: 190,
    dropWeight: 25,
    effect: { kind: "buff", buff: "luck", durationMs: 30 * MINUTE },
  },

  // Charms (consumed on befriend attempt)
  {
    id: "berry_treat",
    name: "Sweet Berry Treat",
    emoji: emojiOr("berry_treat", "🍓"),
    description: "Used automatically when befriending (+20% chance).",
    rarity: "common",
    type: "charm",
    buyPrice: 75,
    sellPrice: 30,
    dropWeight: 60,
    befriendBonus: 0.2,
  },
  {
    id: "friendship_charm",
    name: "Friendship Charm",
    emoji: emojiOr("friendship_charm", "💖"),
    description: "Used automatically when befriending (+35% chance).",
    rarity: "rare",
    type: "charm",
    buyPrice: 320,
    sellPrice: 130,
    dropWeight: 25,
    befriendBonus: 0.35,
  },

  // Weapons
  {
    id: "wooden_sword",
    name: "Wooden Sword",
    emoji: emojiOr("wooden_sword", "🪵"),
    description: "A humble training blade, better than bare hands.",
    rarity: "common",
    type: "weapon",
    buyPrice: 150,
    sellPrice: 60,
    dropWeight: 30,
    attack: 8,
    critBonus: 2,
  },
  {
    id: "iron_blade",
    name: "Iron Blade",
    emoji: emojiOr("iron_blade", "🗡️"),
    description: "Balanced forged sword favored by grove scouts.",
    rarity: "uncommon",
    type: "weapon",
    buyPrice: 420,
    sellPrice: 170,
    dropWeight: 20,
    attack: 16,
    critBonus: 4,
  },
  {
    id: "ember_sword",
    name: "Ember Sword",
    emoji: emojiOr("ember_sword", "⚔️"),
    description: "A blazing blade tempered with volcanic shards.",
    rarity: "rare",
    type: "weapon",
    buyPrice: 950,
    sellPrice: 390,
    dropWeight: 10,
    attack: 26,
    critBonus: 7,
  },
  {
    id: "arcane_greatsword",
    name: "Arcane Greatsword",
    emoji: emojiOr("arcane_greatsword", "🔱"),
    description: "Channeling pure arcane force with every strike.",
    rarity: "epic",
    type: "weapon",
    buyPrice: 1900,
    sellPrice: 800,
    dropWeight: 5,
    attack: 38,
    critBonus: 10,
  },
  {
    id: "starlight_katana",
    name: "Starlight Katana",
    emoji: emojiOr("starlight_katana", "⚡"),
    description: "A legendary blade forged from a fallen star.",
    rarity: "legendary",
    type: "weapon",
    buyPrice: 4500,
    sellPrice: 1900,
    dropWeight: 2,
    attack: 52,
    critBonus: 15,
  },

  // Shields
  {
    id: "wooden_buckler",
    name: "Wooden Buckler",
    emoji: "🪵",
    description: "Light shield that softens weak blows.",
    rarity: "common",
    type: "shield",
    buyPrice: 140,
    sellPrice: 55,
    dropWeight: 30,
    defense: 6,
    blockChance: 10,
  },
  {
    id: "iron_shield",
    name: "Iron Shield",
    emoji: emojiOr("iron_shield", "🛡️"),
    description: "Reliable forged shield built for tough encounters.",
    rarity: "uncommon",
    type: "shield",
    buyPrice: 400,
    sellPrice: 160,
    dropWeight: 20,
    defense: 12,
    blockChance: 16,
  },
  {
    id: "ember_aegis",
    name: "Ember Aegis",
    emoji: emojiOr("ember_aegis", "🔰"),
    description: "Radiates heat that deflects incoming attacks.",
    rarity: "rare",
    type: "shield",
    buyPrice: 920,
    sellPrice: 380,
    dropWeight: 10,
    defense: 20,
    blockChance: 22,
  },
  {
    id: "arcane_ward",
    name: "Arcane Ward",
    emoji: emojiOr("arcane_ward", "💠"),
    description: "A shimmering barrier woven from arcane crystals.",
    rarity: "epic",
    type: "shield",
    buyPrice: 1850,
    sellPrice: 780,
    dropWeight: 5,
    defense: 30,
    blockChance: 28,
  },
];

export const itemsById = new Map<string, GameItem>(
  itemsData.map((item) => [item.id, item]),
);

export function getItemById(id: string): GameItem | undefined {
  return itemsById.get(id);
}
