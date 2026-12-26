import {
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
} from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("ping")
  .setDescription("Check the bot's latency.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const ws = interaction.client.ws.ping;
  await interaction.reply(`🏓 Pong! Latency: **${ws}ms**`);
}
