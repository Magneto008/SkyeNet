import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { renderVendorView } from "../handlers/vendorHelpers.js";
import { rotateVendorStock, vendor } from "../data/vendor.js";

export default {
  data: new SlashCommandBuilder()
    .setName("vendor")
    .setDescription("Check the vendor for items you can buy with Mora!"),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply({});

    // Initialize stock if empty
    if (!vendor.stock.length) rotateVendorStock();

    // Render initial embed
    const { embed, rows } = renderVendorView(interaction.user.id);
    await interaction.editReply({
      embeds: [embed],
      components: rows,
    });
  },
};
