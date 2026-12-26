import type { Rarity } from "../utils/embeds.js";

export interface MapData {
  id: string;
  name: string;
  emoji: string;
  description: string;
  minLevel: number;
  moraMin: number;
  moraMax: number;
  xpMin: number;
  xpMax: number;
  itemDropPercent: number;
  deathChance: number; // 0..1
  /** Normalized weights summing to 100. */
  rarityWeights: Record<Rarity, number>;
  itemIds: string[];
}

export const mapsData: MapData[] = [
  {
    id: "pixel_forest",
    name: "Pixel Forest",
    emoji: "🌲",
    description: "Sunlit trails, gentle monsters, and reliable supplies.",
    minLevel: 1,
    moraMin: 60,
    moraMax: 160,
    xpMin: 20,
    xpMax: 35,
    itemDropPercent: 45,
    deathChance: 0.05,
    rarityWeights: {
      common: 55,
      uncommon: 28,
      rare: 13,
      epic: 3,
      legendary: 1,
    },
    itemIds: [
      "timber",
      "iron_ore",
      "health_potion",
      "berry_treat",
      "wooden_sword",
      "wooden_buckler",
      "xp_tome",
      "iron_blade",
      "friendship_charm",
    ],
  },
  {
    id: "crystal_caves",
    name: "Crystal Caves",
    emoji: "💎",
    description: "Echoing caverns rich with iron, crystals, and rare beasts.",
    minLevel: 3,
    moraMin: 140,
    moraMax: 320,
    xpMin: 35,
    xpMax: 55,
    itemDropPercent: 48,
    deathChance: 0.1,
    rarityWeights: {
      common: 35,
      uncommon: 32,
      rare: 22,
      epic: 9,
      legendary: 2,
    },
    itemIds: [
      "iron_ore",
      "health_potion",
      "greater_elixir",
      "iron_shield",
      "iron_blade",
      "xp_tome",
      "life_shield_scroll",
      "fortune_tonic",
      "arcane_crystal",
      "arcane_ward",
    ],
  },
  {
    id: "ashen_caldera",
    name: "Ashen Caldera",
    emoji: "🌋",
    description: "Volcanic wastes home to high-tier loot and legends.",
    minLevel: 5,
    moraMin: 260,
    moraMax: 520,
    xpMin: 55,
    xpMax: 85,
    itemDropPercent: 52,
    deathChance: 0.14,
    rarityWeights: {
      common: 20,
      uncommon: 26,
      rare: 30,
      epic: 18,
      legendary: 6,
    },
    itemIds: [
      "iron_ore",
      "ember_shard",
      "greater_elixir",
      "fortune_tonic",
      "life_shield_scroll",
      "ember_sword",
      "ember_aegis",
      "arcane_crystal",
      "arcane_greatsword",
      "starlight_core",
      "starlight_katana",
    ],
  },
];

export const mapsById = new Map<string, MapData>(
  mapsData.map((map) => [map.id, map]),
);

export function getMapById(id: string): MapData | undefined {
  return mapsById.get(id);
}
