import { type GameItem, getItemById } from "../data/items.js";
import type { MapData } from "../data/maps.js";
import { RARITY_ORDER, type Rarity } from "../utils/embeds.js";

export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function weightedPick<T>(
  entries: { item: T; weight: number }[],
  rng: () => number = Math.random,
): T | undefined {
  const valid = entries.filter((entry) => entry.weight > 0);
  if (valid.length === 0) return undefined;

  const totalWeight = valid.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = rng() * totalWeight;

  for (const entry of valid) {
    roll -= entry.weight;
    if (roll <= 0) return entry.item;
  }

  return valid[valid.length - 1]?.item;
}

export function rollMapLoot(
  map: MapData,
  luckBonus = 0,
  rng: () => number = Math.random,
): GameItem | null {
  const dropChance = Math.min(95, map.itemDropPercent + luckBonus);
  if (rng() * 100 >= dropChance) return null;

  const mapItems = map.itemIds
    .map((id) => getItemById(id))
    .filter(
      (item): item is GameItem => item !== undefined && item.dropWeight > 0,
    );

  if (mapItems.length === 0) return null;

  const availableRarities = RARITY_ORDER.filter((rarity) =>
    mapItems.some((item) => item.rarity === rarity),
  );

  const chosenRarity = weightedPick<Rarity>(
    availableRarities.map((rarity) => ({
      item: rarity,
      weight: map.rarityWeights[rarity],
    })),
    rng,
  );

  if (!chosenRarity) return null;

  const pool = mapItems.filter((item) => item.rarity === chosenRarity);
  return (
    weightedPick(
      pool.map((item) => ({ item, weight: item.dropWeight })),
      rng,
    ) ?? null
  );
}

export function calculateVendorPrice(
  item: GameItem,
  rng: () => number = Math.random,
): number {
  const variance = 0.85 + rng() * 0.3; // 85% - 115% of base buy price
  return Math.max(10, Math.round(item.buyPrice * variance));
}
