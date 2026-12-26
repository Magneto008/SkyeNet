import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { itemsData } from "../data/items.js";
import User from "../models/user.js";

export default {
  async autocomplete(interaction: AutocompleteInteraction) {
    const focusedValue = interaction.options.getFocused();

    const filteredChoices = itemsData.filter(
      (item) =>
        item.name.toLowerCase().includes(focusedValue.toLowerCase()) ||
        item.id.toLowerCase().includes(focusedValue.toLowerCase()),
    );

    const results = filteredChoices.slice(0, 25).map((choice) => ({
      name: `${choice.emoji} ${choice.name}`,
      value: choice.id,
    }));

    await interaction.respond(results);
  },

  data: new SlashCommandBuilder()
    .setName("removeitem")
    .setDescription("Remove an item from a user's inventory (Owner only)") // Updated description
    .addUserOption((option) =>
      option.setName("user").setDescription("Select a user").setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("itemid")
        .setDescription("The unique ID of the item to remove")
        .setRequired(true)
        .setAutocomplete(true),
    )
    .addIntegerOption((option) =>
      option
        .setName("quantity")
        .setDescription("Quantity of the item to remove")
        .setRequired(true)
        .setMinValue(1),
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    // --- 🛡️ Permission Check ---
    if (interaction.user.id !== process.env.DISCORD_OWNER_ID) {
      return interaction.reply({
        content: "❌ This command can only be used by the bot owner.",
        flags: MessageFlags.Ephemeral,
      });
    }

    // --- Command logic continues if the check passes ---
    const targetUser = interaction.options.getUser("user", true);
    const itemId = interaction.options.getString("itemid", true).toLowerCase();
    const quantity = interaction.options.getInteger("quantity", true);

    const foundItem = itemsData.find((i) => i.id === itemId);

    if (!foundItem) {
      return interaction.reply(
        `❌ An item with the ID **${itemId}** does not exist.`,
      );
    }

    const updateResult = await User.updateOne(
      {
        userId: targetUser.id,
        items: {
          $elemMatch: {
            itemId: foundItem.id,
            quantity: { $gte: quantity },
          },
        },
      },
      { $inc: { "items.$.quantity": -quantity } },
    );

    if (updateResult.modifiedCount === 0) {
      return interaction.reply(
        `❌ Could not remove items. ${targetUser.username} does not have ${quantity}x ${foundItem.emoji} **${foundItem.name}**.`,
      );
    }

    await User.updateOne(
      { userId: targetUser.id },
      { $pull: { items: { quantity: { $lte: 0 } } } },
    );

    await interaction.reply(
      `✅ Removed ${quantity}x ${foundItem.emoji} **${foundItem.name}** from ${targetUser.username}'s inventory.`,
    );
  },
};
