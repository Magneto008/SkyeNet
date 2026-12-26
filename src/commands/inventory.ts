import {
  AttachmentBuilder,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { itemsData } from "../data/items.js";
import User, { type UserDocument } from "../models/user.js";

export default {
  data: new SlashCommandBuilder()
    .setName("inventory")
    .setDescription("Peek inside your Item Chest 🧰"),

  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.inGuild()) {
      return interaction.reply({
        content: "⚠️ This command can only be used inside a server.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const userId = interaction.user.id;

    const user =
      (await User.findOne<UserDocument>({ userId })) ??
      (await User.create({ userId, wallet: 0, items: [] }));

    const chestImage = new AttachmentBuilder("./src/images/ItemsChest.png", {
      name: "ItemsChest.png",
    });

    const inventoryLines = user.items.flatMap((invItem) => {
      const item = itemsData.find((i) => i.id === invItem.itemId);
      if (!item || invItem.quantity <= 0) return [];

      return `• ${item.emoji} **${item.name}** × **${invItem.quantity}**`;
    });

    const description =
      inventoryLines.length > 0
        ? inventoryLines.join("\n")
        : "_The chest creaks open…\nNothing but dust and regret._";

    const embed = new EmbedBuilder()
      .setColor(0x00ffff)
      .setTitle(`${interaction.user.displayName}'s Item Chest`)
      .setDescription(description)
      .setThumbnail("attachment://ItemsChest.png")
      .setFooter({
        text: "Pixel Grove • Guarded by Skye",
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp();

    await interaction.reply({
      embeds: [embed],
      files: [chestImage],
    });
  },
};
