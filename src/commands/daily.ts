import {
  type ChatInputCommandInteraction,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { getOrCreateUser } from "../services/user.service.js";
import {
  errorEmbed,
  formatDuration,
  formatMora,
  successEmbed,
} from "../utils/embeds.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const STREAK_RESET_MS = 48 * 60 * 60 * 1000;

export const data = new SlashCommandBuilder()
  .setName("daily")
  .setDescription("Claim your daily Mora reward (with streak bonus!).");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const user = await getOrCreateUser(interaction.user.id);
  const now = Date.now();
  const last = user.lastDaily?.getTime() ?? 0;
  const elapsed = now - last;

  if (last > 0 && elapsed < DAY_MS) {
    await interaction.reply({
      embeds: [
        errorEmbed(
          `Already claimed! Come back in **${formatDuration(DAY_MS - elapsed)}**.`,
        ),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  user.dailyStreak =
    last > 0 && elapsed <= STREAK_RESET_MS ? user.dailyStreak + 1 : 1;

  const baseReward = 250;
  const streakBonus = Math.min(500, (user.dailyStreak - 1) * 50);
  const totalReward = baseReward + streakBonus;

  user.wallet += totalReward;
  user.lastDaily = new Date(now);
  await user.save();

  await interaction.reply({
    embeds: [
      successEmbed(
        "🎁 Daily Reward Claimed!",
        [
          `Received **${formatMora(totalReward)}** (${formatMora(baseReward)} + ${formatMora(streakBonus)} streak bonus)`,
          `🔥 Streak: **${user.dailyStreak} day${user.dailyStreak === 1 ? "" : "s"}**`,
          `💰 Wallet: **${formatMora(user.wallet)}**`,
        ].join("\n"),
      ),
    ],
  });
}
