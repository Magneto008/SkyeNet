import {
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
} from "discord.js";
import { getOrCreateUser } from "../services/user.service.js";
import {
  errorCard,
  formatMora,
  successCard,
  v2Flags,
} from "../utils/embeds.js";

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
      components: [errorCard("You're already at full HP!")],
      flags: v2Flags(true),
    });
    return;
  }

  const fee = user.health === 0 || user.wallet < REST_COST ? 0 : REST_COST;
  user.wallet -= fee;
  user.health = user.maxHealth;
  await user.save();

  await interaction.reply({
    components: [
      successCard(
        "⛺ Rested & Recovered",
        `Your HP is now **${user.health}/${user.maxHealth}**.\n${fee > 0 ? `Camp fee: **${formatMora(fee)}**` : "Free recovery!"}`,
      ),
    ],
    flags: v2Flags(),
  });
}
