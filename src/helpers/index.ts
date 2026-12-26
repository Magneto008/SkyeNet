export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export function buildBar(
  current: number,
  max: number,
  filledEmoji: string,
  emptyEmoji = "⬛",
  segments = 10,
): string {
  if (max <= 0) return emptyEmoji.repeat(segments);

  const ratio = clamp(current / max, 0, 1);
  const filled = Math.floor(ratio * segments);
  const empty = segments - filled;

  return filledEmoji.repeat(filled) + emptyEmoji.repeat(empty);
}

export { getItemById } from "./items.js";
