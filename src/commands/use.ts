import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { type ConsumableItem, itemsData } from "../data/items.js";
import User from "../models/user.js";

export const data = new SlashCommandBuilder()
  .setName("use")
  .setDescription("Use an item from your inventory")
  .addStringOption((option) =>
    option
      .setName("item")
      .setDescription("Select an item to use")
      .setRequired(true)
      .setAutocomplete(true),
  );

export async function autocomplete(interaction: AutocompleteInteraction) {
  const userId = interaction.user.id;
  const focusedValue = interaction.options.getFocused().toLowerCase();

  const user = await User.findOne({ userId });
  if (!user) return interaction.respond([]);

  const choices = user.items
    .map((i) => {
      const item = itemsData.find((it) => it.id === i.itemId);
      return item?.name;
    })
    .filter((n): n is string => !!n)
    .filter((name) => name.toLowerCase().includes(focusedValue))
    .slice(0, 25);

  await interaction.respond(choices.map((name) => ({ name, value: name })));
}

export async function execute(interaction: ChatInputCommandInteraction) {
  const userId = interaction.user.id;
  const itemName = interaction.options.getString("item", true);

  const user = await User.findOne({ userId });
  if (!user) {
    await interaction.reply({
      content: "You have no inventory!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  // Find inventory item
  const inventoryItem = user.items.find(
    (i) =>
      itemsData.find((it) => it.id === i.itemId)?.name.toLowerCase() ===
      itemName.toLowerCase(),
  );

  if (!inventoryItem) {
    await interaction.reply({
      content: "Item not found in your inventory.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const item = itemsData.find((it) => it.id === inventoryItem.itemId);
  if (!item || item.type !== "consumable") {
    await interaction.reply({
      content: "You can't use that item!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const consumable = item as ConsumableItem;
  let message = "";

  // Use health potions
  if (consumable.effect.stat === "health") {
    const prevHealth = user.health;
    user.health = Math.min(
      user.health + consumable.effect.amount,
      user.maxHealth,
    );
    const healed = user.health - prevHealth;
    message =
      healed > 0
        ? `💖 You used ${item.name} and restored **${healed} HP**! (Health: ${user.health}/${user.maxHealth})`
        : "✨ You're already at full health!";
  }
  // Use books (buffs)
  else if (
    ["life_shield", "double_xp", "luck"].includes(consumable.effect.stat)
  ) {
    const duration = 10 * 60 * 1000; // 10 minutes
    user.applyBuff(
      consumable.effect.stat as "life_shield" | "double_xp" | "luck",
      duration,
    );
    message = `✨ You used **${item.name}**! The effect will last for 10 minutes.`;
  }

  // Reduce inventory quantity
  inventoryItem.quantity -= 1;
  if (inventoryItem.quantity <= 0)
    user.items = user.items.filter((i) => i.itemId !== inventoryItem.itemId);

  await user.save();

  const embed = new EmbedBuilder()
    .setTitle(`Used ${item.name}`)
    .setDescription(message)
    .setColor(0x00ff00)
    .setThumbnail(interaction.user.displayAvatarURL())
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
