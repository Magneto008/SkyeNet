import {
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from "discord.js";
import { emojiOr } from "../data/emojis.js";

export const COLORS = {
  primary: 0x38bdf8,
  success: 0x22c55e,
  danger: 0xef4444,
  warning: 0xf59e0b,
  purple: 0xa855f7,
  neutral: 0x64748b,
  gold: 0xeab308,
} as const;

export const RARITY_ORDER = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
] as const;

export type Rarity = (typeof RARITY_ORDER)[number];

export const RARITY_BADGE: Record<Rarity, string> = {
  common: "⚪",
  uncommon: "🟢",
  rare: "🔵",
  epic: "🟣",
  legendary: "🟡",
};

export function progressBar(current: number, max: number, length = 10): string {
  const safeMax = Math.max(1, max);
  const clamped = Math.max(0, Math.min(current, safeMax));
  const filled = Math.round((clamped / safeMax) * length);
  return `${"█".repeat(filled)}${"░".repeat(length - filled)}`;
}

export function formatMora(amount: number): string {
  return `${emojiOr("mora", "🪙")} ${amount.toLocaleString("en-US")} Mora`;
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${totalSeconds % 60}s`;
  return `${totalSeconds}s`;
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/* ── Discord Components V2 Helpers ── */

export function text(content: string): TextDisplayBuilder {
  return new TextDisplayBuilder().setContent(content);
}

export function divider(large = false): SeparatorBuilder {
  return new SeparatorBuilder()
    .setDivider(true)
    .setSpacing(
      large ? SeparatorSpacingSize.Large : SeparatorSpacingSize.Small,
    );
}

export function card(accentColor: number): ContainerBuilder {
  return new ContainerBuilder().setAccentColor(accentColor);
}

export function v2Flags(ephemeral = false): number {
  return ephemeral
    ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
    : MessageFlags.IsComponentsV2;
}

export function errorCard(message: string): ContainerBuilder {
  return card(COLORS.danger).addTextDisplayComponents(text(`❌ ${message}`));
}

export function successCard(
  title: string,
  description: string,
): ContainerBuilder {
  return card(COLORS.success)
    .addTextDisplayComponents(text(`### ${title}`))
    .addSeparatorComponents(divider())
    .addTextDisplayComponents(text(description));
}
