import {
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
} from "discord.js";
import User from "../models/user.js";
import {
  COLORS,
  card,
  divider,
  formatMora,
  text,
  v2Flags,
} from "../utils/embeds.js";

const MEDALS = ["🥇", "🥈", "🥉"];

export const data = new SlashCommandBuilder()
  .setName("leaderboard")
  .setDescription("Show the top 10 richest adventurers.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const top = await User.find().sort({ wallet: -1 }).limit(10).lean();

  if (top.length === 0) {
    await interaction.reply({
      components: [
        card(COLORS.neutral).addTextDisplayComponents(
          text("No adventurers yet! Try `/explore` to begin."),
        ),
      ],
      flags: v2Flags(),
    });
    return;
  }

  const lines = top.map((entry, idx) => {
    const rank = MEDALS[idx] ?? `\`#${idx + 1}\``;
    return `${rank} <@${entry.userId}> — **${formatMora(entry.wallet)}** *(Lv.${entry.level})*`;
  });

  const container = card(COLORS.gold)
    .addTextDisplayComponents(text("## 🏆 Pixel Grove Leaderboard"))
    .addSeparatorComponents(divider())
    .addTextDisplayComponents(text(lines.join("\n")));

  await interaction.reply({ components: [container], flags: v2Flags() });
}
