import {
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { COLORS } from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("server")
  .setDescription("Display server info.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const guild = interaction.guild;
  if (!guild) {
    await interaction.reply("This command can only be used inside a server.");
    return;
  }

  const embed = new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(guild.name)
    .setThumbnail(guild.iconURL())
    .addFields(
      { name: "👥 Members", value: `${guild.memberCount}`, inline: true },
      {
        name: "📅 Created",
        value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`,
        inline: true,
      },
    );

  await interaction.reply({ embeds: [embed] });
}
