import {
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
} from "discord.js";
import { getOrCreateUser } from "../services/user.service.js";
import { COLORS, card, formatMora, text, v2Flags } from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("balance")
  .setDescription("Check your Mora balance.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const user = await getOrCreateUser(interaction.user.id);
  const container = card(COLORS.gold).addTextDisplayComponents(
    text(
      `### 💰 ${interaction.user.username}'s Wallet\n**${formatMora(user.wallet)}**`,
    ),
  );
  await interaction.reply({ components: [container], flags: v2Flags() });
}
