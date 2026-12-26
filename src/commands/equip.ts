import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { getItemById } from "../helpers/items.js";
import User from "../models/user.js";
import { equipItem } from "../services/equipment.service.js";

export default {
  data: new SlashCommandBuilder()
    .setName("equip")
    .setDescription("Equip a weapon or shield from your inventory")
    .addStringOption((option) =>
      option
        .setName("item")
        .setDescription("Weapon or shield to equip")
        .setRequired(true)
        .setAutocomplete(true),
    ),

  async autocomplete(interaction: AutocompleteInteraction) {
    const user = await User.findOne({ userId: interaction.user.id });
    if (!user) {
      await interaction.respond([]);
      return;
    }

    const focused = interaction.options.getFocused().toLowerCase();

    const choices = user.items
      .filter((inv) => inv.quantity > 0)
      .map((inv) => getItemById(inv.itemId))
      .filter(
        (item): item is NonNullable<typeof item> =>
          !!item && (item.type === "weapon" || item.type === "shield"),
      )
      .map((item) => ({ name: item.name, value: item.id }))
      .filter(
        (choice) =>
          choice.name.toLowerCase().includes(focused) ||
          choice.value.toLowerCase().includes(focused),
      )
      .slice(0, 25);

    await interaction.respond(choices);
  },

  async execute(interaction: ChatInputCommandInteraction) {
    const itemId = interaction.options.getString("item", true).toLowerCase();

    try {
      const equipment = await equipItem(interaction.user.id, itemId);
      const equippedItem = getItemById(itemId);
      const weapon = equipment.weapon
        ? getItemById(equipment.weapon)
        : undefined;
      const shield = equipment.shield
        ? getItemById(equipment.shield)
        : undefined;

      await interaction.reply(
        `Fine. You are now using **${equippedItem?.name ?? itemId}**.\n` +
          `Weapon: **${weapon?.name ?? "None"}**\n` +
          `Shield: **${shield?.name ?? "None"}**`,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to equip this item.";

      await interaction.reply({
        content: `Cannot equip that. ${message}`,
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
