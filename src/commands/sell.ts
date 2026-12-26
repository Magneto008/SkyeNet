import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { getItemById, itemsData } from "../data/items.js";
import {
  getOrCreateUser,
  removeItemFromUser,
} from "../services/user.service.js";
import { errorEmbed, formatMora, successEmbed } from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("sell")
  .setDescription("Sell items from your inventory for Mora.")
  .addStringOption((opt) =>
    opt
      .setName("item")
      .setDescription("Item to sell")
      .setRequired(true)
      .setAutocomplete(true),
  )
  .addIntegerOption((opt) =>
    opt
      .setName("quantity")
      .setDescription("Amount to sell (default 1)")
      .setMinValue(1),
  );

export async function autocomplete(
  interaction: AutocompleteInteraction,
): Promise<void> {
  const query = interaction.options.getFocused().toLowerCase();
  const matches = itemsData
    .filter((item) => item.name.toLowerCase().includes(query))
    .slice(0, 25)
    .map((item) => ({
      name: `${item.emoji} ${item.name} (${item.sellPrice} Mora ea)`,
      value: item.id,
    }));
  await interaction.respond(matches);
}

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const itemId = interaction.options.getString("item", true);
  const quantity = interaction.options.getInteger("quantity") ?? 1;
  const item = getItemById(itemId);

  if (!item) {
    await interaction.reply({
      embeds: [errorEmbed("Item not found.")],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const user = await getOrCreateUser(interaction.user.id);
  if (!removeItemFromUser(user, item.id, quantity)) {
    await interaction.reply({
      embeds: [errorEmbed(`You don't have **${quantity}x ${item.name}**.`)],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  // Unequip if selling last equipped copy
  const stillOwns = user.items.some((entry) => entry.itemId === item.id);
  if (!stillOwns) {
    if (user.equipment.weapon === item.id) user.equipment.weapon = null;
    if (user.equipment.shield === item.id) user.equipment.shield = null;
  }

  const earned = item.sellPrice * quantity;
  user.wallet += earned;
  await user.save();

  await interaction.reply({
    embeds: [
      successEmbed(
        "💰 Item Sold!",
        `Sold **${quantity}x ${item.emoji} ${item.name}** for **${formatMora(earned)}**.\nWallet: **${formatMora(user.wallet)}**`,
      ),
    ],
  });
}
