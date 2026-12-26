import {
  ActionRowBuilder,
  ButtonBuilder,
  type ButtonInteraction,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";
import { itemsData } from "../data/items.js";
import { vendor } from "../data/vendor.js";
import User from "../models/user.js";

export default async function handleVendorButton(
  interaction: ButtonInteraction,
) {
  const [action, itemId, allowedUserId] = interaction.customId.split(":");

  if (action !== "buy_item") return;

  // Restrict button to command user
  if (interaction.user.id !== allowedUserId) {
    await interaction.reply({
      content: "❌ Only the user who ran this command can buy this item!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  // Ensure itemId exists
  if (!itemId) {
    await interaction.reply({
      content: "❌ Item ID missing!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const userId = interaction.user.id;
  let user = await User.findOne({ userId });
  if (!user) {
    user = await User.create({
      userId,
      wallet: 0,
      items: [],
      creatures: [],
      level: 1,
      experience: 0,
      health: 100,
      maxHealth: 100,
    });
  }

  // Find item in vendor stock
  const stockItem = vendor.stock.find((s) => s.itemId === itemId);
  if (!stockItem) {
    await interaction.reply({
      content: "❌ This item is no longer available from the vendor.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (user.wallet < stockItem.price) {
    await interaction.reply({
      content: "❌ You don't have enough Mora to buy this item.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  // Deduct Mora and add item
  user.wallet -= stockItem.price;
  const existingItem = user.items.find((i) => i.itemId === itemId);
  if (existingItem) existingItem.quantity += 1;
  else user.items.push({ itemId, quantity: 1 });
  await user.save();

  const itemData = itemsData.find((i) => i.id === itemId);

  // Disable buttons after purchase
  if (interaction.message && interaction.message.components.length > 0) {
    const disabledRows = interaction.message.components.map((row) => {
      if (row instanceof ActionRowBuilder) {
        const newRow = new ActionRowBuilder<ButtonBuilder>();
        for (const comp of row.components) {
          if (comp.type === 2) {
            const button = ButtonBuilder.from(comp).setDisabled(true);
            newRow.addComponents(button);
          }
        }
        return newRow;
      }
      return row;
    });
    await interaction.message.edit({ components: disabledRows });
  }

  // Create embed for purchase
  const embed = new EmbedBuilder()
    .setTitle("🛒 Purchase Successful!")
    .setDescription(
      `**${interaction.user.username}** bought **${
        itemData?.name || "Unknown Item"
      }** for ◇${stockItem.price}!`,
    )
    .setColor(0x00ff99)
    .setFooter({ text: `Wallet: ◇${user.wallet}` })
    .setTimestamp();

  if (!interaction.replied && !interaction.deferred) {
    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  } else {
    await interaction.followUp({
      embeds: [embed],
      flags: MessageFlags.Ephemeral,
    });
  }
}
