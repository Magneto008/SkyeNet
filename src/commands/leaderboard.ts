import {
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import User from "../models/user.js";
import { COLORS, formatMora } from "../utils/embeds.js";

const MEDALS = ["🥇", "🥈", "🥉"];

export const data = new SlashCommandBuilder()
  .setName("leaderboard")
  .setDescription("Show the top 10 richest adventurers.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const top = await User.find().sort({ wallet: -1 }).limit(10).lean();

  if (top.length === 0) {
    await interaction.reply("No adventurers yet! Try `/explore` to begin.");
    return;
  }

  const lines = top.map((entry, idx) => {
    const rank = MEDALS[idx] ?? `\`#${idx + 1}\``;
    return `${rank} <@${entry.userId}> — **${formatMora(entry.wallet)}** *(Lv.${entry.level})*`;
  });

  const embed = new EmbedBuilder()
    .setColor(COLORS.gold)
    .setTitle("🏆 Pixel Grove Leaderboard")
    .setDescription(lines.join("\n"))
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
