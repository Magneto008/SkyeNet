import {
  type ChatInputCommandInteraction,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { getOrCreateUser } from "../services/user.service.js";
import { errorEmbed, formatMora, successEmbed } from "../utils/embeds.js";

const REST_COST = 40;

export const data = new SlashCommandBuilder()
  .setName("rest")
  .setDescription("Rest at the camp to restore your HP to full.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const user = await getOrCreateUser(interaction.user.id);

  if (user.health >= user.maxHealth) {
    await interaction.reply({
      embeds: [errorEmbed("You're already at full HP!")],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  // Free if knocked out or broke, otherwise small camp fee
  const fee = user.health === 0 || user.wallet < REST_COST ? 0 : REST_COST;
  user.wallet -= fee;
  user.health = user.maxHealth;
  await user.save();

  await interaction.reply({
    embeds: [
      successEmbed(
        "⛺ Rested & Recovered",
        `Your HP is now **${user.health}/${user.maxHealth}**.\n${fee > 0 ? `Camp fee: **${formatMora(fee)}**` : "Free recovery!"}`,
      ),
    ],
  });
}
