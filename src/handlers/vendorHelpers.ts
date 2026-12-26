import {
  ActionRowBuilder,
  ButtonBuilder,
  type ButtonInteraction,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  StringSelectMenuBuilder,
  type StringSelectMenuInteraction,
  StringSelectMenuOptionBuilder,
} from "discord.js";
import { itemsData } from "../data/items.js";
import { rotateVendorStock, vendor } from "../data/vendor.js";
import User from "../models/user.js";

export const userVendorSelections = new Map<string, string>(); // userId -> selected itemId
export const VENDOR_EMOJI = "<:Vendor:1427650395504771102>"; // replace with your actual emoji

// ---------------- Helper: Render vendor embed + components ----------------
export function renderVendorView(userId: string) {
  const options: StringSelectMenuOptionBuilder[] = vendor.stock
    .map((stockItem) => {
      const item = itemsData.find((i) => i.id === stockItem.itemId);
      if (!item) return null;
      return new StringSelectMenuOptionBuilder()
        .setLabel(item.name)
        .setValue(stockItem.itemId)
        .setDescription(
          `Price: ${stockItem.price} Mora | Stock: ${stockItem.stock}`,
        )
        .setEmoji(item.emoji ?? "🛒")
        .setDefault(userVendorSelections.get(userId) === stockItem.itemId);
    })
    .filter((o): o is StringSelectMenuOptionBuilder => o !== null);

  const menu = new StringSelectMenuBuilder()
    .setCustomId(`vendor_select:${userId}`)
    .setPlaceholder("Select an item to buy")
    .addOptions(options);

  const selectRow =
    new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);

  const refreshButton = new ButtonBuilder()
    .setCustomId(`vendor_refresh:${userId}`)
    .setLabel("Refresh Stock (5000 Mora)")
    .setStyle(ButtonStyle.Secondary);

  const closeButton = new ButtonBuilder()
    .setCustomId(`vendor_close:${userId}`)
    .setLabel("Close")
    .setStyle(ButtonStyle.Danger);

  const buttonRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
    refreshButton,
    closeButton,
  );

  let description = "";
  for (const stockItem of vendor.stock) {
    const item = itemsData.find((i) => i.id === stockItem.itemId);
    if (!item) continue;
    description += `${item.emoji ?? "🛒"} **${item.name}** — 💰 ${
      stockItem.price
    } Mora | 📦 ${stockItem.stock} left\n`;
  }

  const embed = new EmbedBuilder()
    .setTitle(`${VENDOR_EMOJI} The Magical Vendor`)
    .setDescription(
      `Welcome, traveler!\nBrowse the current stock below or refresh for new deals.\n\n${description}`,
    )
    .setColor(0x00ffff)
    .setTimestamp();

  return { embed, rows: [selectRow, buttonRow] };
}

// ---------------- Handle select menu ----------------
export async function handleVendorSelect(
  interaction: StringSelectMenuInteraction,
) {
  const [, userId] = interaction.customId.split(":");
  if (interaction.user.id !== userId) {
    await interaction.reply({
      content: "❌ This selection isn't for you!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const selectedId = interaction.values[0]!;
  userVendorSelections.set(userId, selectedId);

  const stockItem = vendor.stock.find((s) => s.itemId === selectedId);
  const item = itemsData.find((i) => i.id === selectedId);
  if (!stockItem || !item) {
    await interaction.reply({
      content: "⚠️ Item not found or out of stock.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const buyButton = new ButtonBuilder()
    .setCustomId(`vendor_buy:${userId}`)
    .setLabel(`Buy (${stockItem.price} Mora)`)
    .setStyle(ButtonStyle.Success);

  const cancelButton = new ButtonBuilder()
    .setCustomId(`vendor_cancel:${userId}`)
    .setLabel("Cancel")
    .setStyle(ButtonStyle.Danger);

  const buttonRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
    buyButton,
    cancelButton,
  );

  const embed = new EmbedBuilder()
    .setTitle(`${VENDOR_EMOJI} Purchase: ${item.name}`)
    .setDescription(
      `**Price:** ${stockItem.price} Mora\n**Stock Left:** ${stockItem.stock}\n\nDo you want to buy this item?`,
    )
    .setColor(0x00ff99);

  await interaction.update({ embeds: [embed], components: [buttonRow] });
}

// ---------------- Handle confirm buy ----------------
export async function handleVendorBuy(interaction: ButtonInteraction) {
  const [, userId] = interaction.customId.split(":");
  if (interaction.user.id !== userId) {
    await interaction.reply({
      content: "❌ This action isn't for you!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const selectedId = userVendorSelections.get(userId);
  if (!selectedId) {
    await interaction.reply({
      content: "❌ No item selected.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const stockItem = vendor.stock.find((s) => s.itemId === selectedId);
  const item = itemsData.find((i) => i.id === selectedId);
  const user = await User.findOne({ userId });
  if (!stockItem || !item || !user) {
    await interaction.reply({
      content: "⚠️ Cannot complete purchase.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (user.wallet < stockItem.price) {
    await interaction.reply({
      content: "💸 Not enough Mora!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (stockItem.stock <= 0) {
    await interaction.reply({
      content: "⚠️ Item is out of stock!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  user.wallet -= stockItem.price;
  stockItem.stock -= 1;

  const existingItem = user.items.find((i) => i.itemId === item.id);
  if (existingItem) existingItem.quantity += 1;
  else user.items.push({ itemId: item.id, quantity: 1 });

  await user.save();

  await interaction.update({
    content: `You bought **${item.emoji ?? ""} ${item.name}** for **${
      stockItem.price
    } Mora**!`,
    embeds: [],
    components: [],
  });
}

// ---------------- Handle cancel ----------------
export async function handleVendorCancel(interaction: ButtonInteraction) {
  const [, userId] = interaction.customId.split(":");
  if (interaction.user.id !== userId) {
    await interaction.reply({
      content: "❌ This action isn't for you!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.update({
    content: "Purchase cancelled.",
    embeds: [],
    components: [],
  });
}

// ---------------- Handle close ----------------
export async function handleVendorClose(interaction: ButtonInteraction) {
  const [, userId] = interaction.customId.split(":");
  if (interaction.user.id !== userId) {
    await interaction.reply({
      content: "❌ This action isn't for you!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  userVendorSelections.delete(userId);

  await interaction.update({
    content: "Vendor closed.",
    embeds: [],
    components: [],
  });
}

// ---------------- Handle refresh ----------------
export async function handleVendorRefresh(interaction: ButtonInteraction) {
  const [, userId] = interaction.customId.split(":");
  if (interaction.user.id !== userId) {
    await interaction.reply({
      content: "❌ This action isn't for you!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const user = await User.findOne({ userId });
  if (!user) {
    await interaction.reply({
      content: "⚠️ You must register to refresh.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (user.wallet < 5000) {
    await interaction.reply({
      content: "You need 5000 Mora to refresh.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  user.wallet -= 5000;
  await user.save();
  rotateVendorStock();
  userVendorSelections.delete(userId);

  const { embed, rows } = renderVendorView(userId);
  await interaction.update({ embeds: [embed], components: rows });
}
