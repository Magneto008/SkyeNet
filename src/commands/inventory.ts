import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  AttachmentBuilder,
  MessageFlags,
} from "discord.js";
import User from "../models/user.js";
import { itemsData } from "../data/items.js";

// --- Types ---
interface IInventoryItem {
  itemId: string;
  quantity: number;
}

interface IUser {
  userId: string;
  wallet: number;
  lastDaily: Date | null;
  items: IInventoryItem[];
}

export default {
  data: new SlashCommandBuilder()
    .setName("inventory")
    .setDescription("Check your Item Chest inventory!"),

  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.inGuild()) {
      await interaction.reply({
        content: "⚠️ This command can only be used in a server.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const userId = interaction.user.id;
    let user = await User.findOne<IUser>({ userId });

    if (!user) {
      user = await User.create({ userId, wallet: 0, items: [] });
    }

    const attachment = new AttachmentBuilder("./src/images/ItemsChest.png");

    const inventoryLines = user.items
      .map((inventoryItem) => {
        const fullItem = itemsData.find(
          (item) => item.id === inventoryItem.itemId
        );

        if (fullItem) {
          return `${fullItem.emoji} **${fullItem.name}** x${inventoryItem.quantity}`;
        }

        return null;
      })
      .filter((line) => line !== null);

    const inventoryDescription =
      inventoryLines.length > 0
        ? inventoryLines.join("\n")
        : "Your inventory is empty!";

    const embed = new EmbedBuilder()
      .setColor(0x00ffff)
      .setTitle(`${interaction.user.displayName}'s Inventory`)
      .setDescription(inventoryDescription)
      .setThumbnail("attachment://ItemsChest.png")
      .setFooter({
        text: `Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], files: [attachment] });
  },
};
