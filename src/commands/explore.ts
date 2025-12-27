import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from "discord.js";
import { mapsData } from "../data/maps.js";

export default {
  data: new SlashCommandBuilder()
    .setName("explore")
    .setDescription("Explore different regions to find Mora and rare items!"),

  async execute(interaction: ChatInputCommandInteraction) {
    const embed = new EmbedBuilder()
      .setTitle("🌍 Choose a place to explore")
      .setDescription(
        "Each map gives different rewards and risks. Choose wisely!"
      )
      .setColor(0x00ffff);

    const buttons = mapsData.map((map) =>
      new ButtonBuilder()
        .setCustomId(`${map.id}:${interaction.user.id}`) // mapID:userID
        .setLabel(map.name)
        .setStyle(ButtonStyle.Primary)
    );

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(buttons);

    await interaction.reply({
      embeds: [embed],
      components: [row],
    });
  },
};
