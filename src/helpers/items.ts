import { type GameItem, itemsData } from "../data/items.js";

export function getItemById(id: string): GameItem | undefined {
  return itemsData.find((item) => item.id === id);
}
