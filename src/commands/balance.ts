import {
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { getOrCreateUser } from "../services/user.service.js";
import { COLORS, formatMora } from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("balance")
  .setDescription("Check your Mora balance.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const user = await getOrCreateUser(interaction.user.id);
  const embed = new EmbedBuilder()
    .setColor(COLORS.gold)
    .setTitle(`💰 ${interaction.user.username}'s Wallet`)
    .setDescription(`**${formatMora(user.wallet)}**`);

  await interaction.reply({ embeds: [embed] });
}
