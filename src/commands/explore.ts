import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { mapsData } from "../data/maps.js";

export default {
  data: new SlashCommandBuilder()
    .setName("explore")
    .setDescription("Venture into the unknown… if you dare."),

  async execute(interaction: ChatInputCommandInteraction) {
    const embed = new EmbedBuilder()
      .setColor(0x00ffff)
      .setTitle("🌲 The Grove Awaits")
      .setDescription(
        [
          "I am **Skye**, guardian of these lands.",
          "",
          "Each path offers **reward**, **risk**, and a chance to make poor life choices.",
          "Choose carefully — I do *not* intervene.",
        ].join("\n"),
      )
      .setFooter({
        text: "Some explorers return wealthy. Others return as legends. Brief legends.",
      });

    const rows: ActionRowBuilder<ButtonBuilder>[] = [];
    let currentRow = new ActionRowBuilder<ButtonBuilder>();

    mapsData.forEach((map, index) => {
      if (currentRow.components.length === 5) {
        rows.push(currentRow);
        currentRow = new ActionRowBuilder<ButtonBuilder>();
      }

      currentRow.addComponents(
        new ButtonBuilder()
          .setCustomId(`${map.id}:${interaction.user.id}`)
          .setLabel(map.name)
          .setStyle(ButtonStyle.Primary),
      );

      if (index === mapsData.length - 1) {
        rows.push(currentRow);
      }
    });

    await interaction.reply({
      embeds: [embed],
      components: rows,
    });
  },
};
