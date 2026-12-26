import type { Rarity } from "../utils/embeds.js";
import { emojiOr } from "./emojis.js";

export interface CompanionBonus {
  attack?: number;
  defense?: number;
  luck?: number;
  moraPercent?: number;
}

export interface CreatureData {
  id: string;
  name: string;
  emoji: string;
  rarity: Rarity;
  description: string;
  maxHealth: number;
  attack: number;
  defense: number;
  xpReward: number;
  moraMin: number;
  moraMax: number;
  befriendBaseChance: number;
  mapIds: string[];
  companionBonus: CompanionBonus;
}

export const creaturesData: CreatureData[] = [
  // Common (early game)
  {
    id: "moss_slime",
    name: "Moss Slime",
    emoji: emojiOr("moss_slime", "🟢"),
    rarity: "common",
    description: "A bouncy puddle of forest moss that loves shiny pebbles.",
    maxHealth: 45,
    attack: 10,
    defense: 2,
    xpReward: 25,
    moraMin: 40,
    moraMax: 90,
    befriendBaseChance: 0.45,
    mapIds: ["pixel_forest"],
    companionBonus: { moraPercent: 5 },
  },
  {
    id: "meadow_fox",
    name: "Meadow Fox",
    emoji: emojiOr("meadow_fox", "🦊"),
    rarity: "common",
    description: "Quick on its paws and endlessly curious about adventurers.",
    maxHealth: 55,
    attack: 12,
    defense: 3,
    xpReward: 30,
    moraMin: 55,
    moraMax: 110,
    befriendBaseChance: 0.4,
    mapIds: ["pixel_forest"],
    companionBonus: { luck: 3 },
  },
  {
    id: "pebble_crab",
    name: "Pebble Crab",
    emoji: emojiOr("pebble_crab", "🦀"),
    rarity: "common",
    description: "Carries a tiny stone shell around the cavern floor.",
    maxHealth: 65,
    attack: 13,
    defense: 6,
    xpReward: 35,
    moraMin: 60,
    moraMax: 120,
    befriendBaseChance: 0.4,
    mapIds: ["crystal_caves"],
    companionBonus: { defense: 3 },
  },

  // Uncommon
  {
    id: "grove_owl",
    name: "Grove Owl",
    emoji: emojiOr("grove_owl", "🦉"),
    rarity: "uncommon",
    description: "Watches over the forest canopy with sharp golden eyes.",
    maxHealth: 75,
    attack: 16,
    defense: 5,
    xpReward: 45,
    moraMin: 90,
    moraMax: 160,
    befriendBaseChance: 0.35,
    mapIds: ["pixel_forest"],
    companionBonus: { luck: 5 },
  },
  {
    id: "crystal_bat",
    name: "Crystal Bat",
    emoji: emojiOr("crystal_bat", "🦇"),
    rarity: "uncommon",
    description: "Its wings glint like shattered quartz in the dark.",
    maxHealth: 85,
    attack: 19,
    defense: 6,
    xpReward: 55,
    moraMin: 110,
    moraMax: 200,
    befriendBaseChance: 0.32,
    mapIds: ["crystal_caves"],
    companionBonus: { attack: 4 },
  },
  {
    id: "ember_imp",
    name: "Ember Imp",
    emoji: emojiOr("ember_imp", "🔥"),
    rarity: "uncommon",
    description: "A mischievous spark that thrives near molten lakes.",
    maxHealth: 90,
    attack: 22,
    defense: 5,
    xpReward: 65,
    moraMin: 130,
    moraMax: 240,
    befriendBaseChance: 0.3,
    mapIds: ["ashen_caldera"],
    companionBonus: { attack: 5 },
  },

  // Rare
  {
    id: "shadow_lynx",
    name: "Shadow Lynx",
    emoji: emojiOr("shadow_lynx", "🐆"),
    rarity: "rare",
    description: "A silent hunter weaving between twilight shadows.",
    maxHealth: 115,
    attack: 24,
    defense: 8,
    xpReward: 85,
    moraMin: 180,
    moraMax: 320,
    befriendBaseChance: 0.25,
    mapIds: ["pixel_forest", "crystal_caves"],
    companionBonus: { attack: 6, luck: 4 },
  },
  {
    id: "magma_golem",
    name: "Magma Golem",
    emoji: emojiOr("magma_golem", "🗿"),
    rarity: "rare",
    description: "Slow, heavy, and forged from cooled obsidian.",
    maxHealth: 145,
    attack: 26,
    defense: 14,
    xpReward: 95,
    moraMin: 220,
    moraMax: 380,
    befriendBaseChance: 0.22,
    mapIds: ["ashen_caldera"],
    companionBonus: { defense: 8 },
  },

  // Epic
  {
    id: "frost_dragon",
    name: "Frost Dragon",
    emoji: emojiOr("frost_dragon", "🐉"),
    rarity: "epic",
    description: "Majestic dragon whose icy breath freezes the cavern air.",
    maxHealth: 190,
    attack: 34,
    defense: 14,
    xpReward: 150,
    moraMin: 360,
    moraMax: 600,
    befriendBaseChance: 0.16,
    mapIds: ["crystal_caves"],
    companionBonus: { attack: 10, defense: 6 },
  },
  {
    id: "ash_phoenix",
    name: "Ash Phoenix",
    emoji: emojiOr("ash_phoenix", "🦅"),
    rarity: "epic",
    description: "Reborn from embers, shedding glowing feathers as it flies.",
    maxHealth: 175,
    attack: 38,
    defense: 11,
    xpReward: 160,
    moraMin: 400,
    moraMax: 650,
    befriendBaseChance: 0.15,
    mapIds: ["ashen_caldera"],
    companionBonus: { attack: 12, moraPercent: 10 },
  },

  // Legendary
  {
    id: "chrome_saint",
    name: "Chrome Saint",
    emoji: emojiOr("chrome_saint", "✨"),
    rarity: "legendary",
    description: "A radiant guardian clad in mirror-bright celestial armor.",
    maxHealth: 260,
    attack: 44,
    defense: 18,
    xpReward: 260,
    moraMin: 700,
    moraMax: 1200,
    befriendBaseChance: 0.1,
    mapIds: ["ashen_caldera"],
    companionBonus: { attack: 14, defense: 10, luck: 8, moraPercent: 15 },
  },
];

export const creaturesById = new Map<string, CreatureData>(
  creaturesData.map((c) => [c.id, c]),
);

export function getCreatureById(id: string): CreatureData | undefined {
  return creaturesById.get(id);
}
