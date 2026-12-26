import {
  AttachmentBuilder,
  type CommandInteraction,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import User from "../models/user.js"; // points to src/models/user.js

export default {
  data: new SlashCommandBuilder()
    .setName("daily")
    .setDescription("Claim your daily Mora!"),

  async execute(interaction: CommandInteraction) {
    if (!interaction.inGuild()) {
      await interaction.reply({
        content: "This command can only be used in a server.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const userId = interaction.user.id;
    const dailyAmount = 1000;
    const cooldown = 24 * 60 * 60 * 1000;

    let user = await User.findOne({ userId });
    if (!user) user = await User.create({ userId, wallet: 0, lastDaily: null });

    const now = new Date();
    if (user.lastDaily && now.getTime() - user.lastDaily.getTime() < cooldown) {
      const nextClaim = new Date(user.lastDaily.getTime() + cooldown);
      const remaining = Math.floor(
        (nextClaim.getTime() - now.getTime()) / 1000,
      );
      const hours = Math.floor(remaining / 3600);
      const minutes = Math.floor((remaining % 3600) / 60);
      const seconds = remaining % 60;

      await interaction.reply({
        content: `⏰ You’ve already claimed your daily! Next claim in ${hours}h ${minutes}m ${seconds}s.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Give Mora
    user.wallet += dailyAmount;
    user.lastDaily = now;
    await user.save();

    // Embed with local image
    const attachment = new AttachmentBuilder("./src/images/morachest.png");
    const embed = new EmbedBuilder()
      .setColor(0xffd700)
      .setTitle("Daily Mora Claimed!")
      .setDescription(
        `You received **◇${dailyAmount.toLocaleString()} Mora** today!`,
      )
      .setThumbnail("attachment://morachest.png")
      .setFooter({
        text: `Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], files: [attachment] });
  },
};
