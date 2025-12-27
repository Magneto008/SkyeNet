import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";

export default {
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Shows the introduction and help message."),

  async execute(interaction: ChatInputCommandInteraction) {
    const embed = new EmbedBuilder()
      .setTitle("🌟 Welcome to Pixel Grove!")
      .setDescription(
        "I am Skye, the Grove Guardian!\n\nTo start your adventure, run the **/explore** command and discover Mora, items, and exciting adventures!"
      )
      .setColor(0x00ffff)
      .setThumbnail(interaction.client.user.displayAvatarURL())
      .setFooter({ text: "Use /explore to begin your journey!" });

    await interaction.reply({
      embeds: [embed],
    });
  },
};
