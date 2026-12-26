import {
  AttachmentBuilder,
  type CommandInteraction,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import User from "../models/user.js";

export default {
  data: new SlashCommandBuilder()
    .setName("balance")
    .setDescription("Check your Mora Chest balance!"),

  async execute(interaction: CommandInteraction) {
    if (!interaction.inGuild()) {
      await interaction.reply({
        content: "⚠️ This command can only be used in a server.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const userId = interaction.user.id;

    let user = await User.findOne({ userId });
    if (!user) {
      user = await User.create({ userId, wallet: 0, lastDaily: null });
    }

    // Attach the local Mora Chest image
    const attachment = new AttachmentBuilder("./src/images/morachest.png");

    const moraEmoji = "<:Mora:1425096649671180359>";

    const embed = new EmbedBuilder()
      .setColor(0x00ffff)
      .setTitle("Mora Chest")
      .setDescription(`${interaction.user.displayName}'s current Mora balance:`)
      .addFields({
        name: "In Chest",
        value: `${moraEmoji} ${user.wallet.toLocaleString()}`, // emoji left, amount right
        inline: true,
      })
      .setThumbnail("attachment://morachest.png")
      .setFooter({
        text: `Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], files: [attachment] });
  },
};
