import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { getItemById, itemsData } from "../data/items.js";
import { getOrCreateUser } from "../services/user.service.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("equip")
  .setDescription("Equip a weapon or shield from your inventory.")
  .addStringOption((opt) =>
    opt
      .setName("item")
      .setDescription("Weapon or shield to equip")
      .setRequired(true)
      .setAutocomplete(true),
  );

export async function autocomplete(
  interaction: AutocompleteInteraction,
): Promise<void> {
  const query = interaction.options.getFocused().toLowerCase();
  const options = itemsData
    .filter(
      (i) =>
        (i.type === "weapon" || i.type === "shield") &&
        i.name.toLowerCase().includes(query),
    )
    .slice(0, 25)
    .map((i) => ({ name: `${i.emoji} ${i.name}`, value: i.id }));
  await interaction.respond(options);
}

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const itemId = interaction.options.getString("item", true);
  const item = getItemById(itemId);

  if (!item || (item.type !== "weapon" && item.type !== "shield")) {
    await interaction.reply({
      embeds: [errorEmbed("Only weapons and shields can be equipped.")],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const user = await getOrCreateUser(interaction.user.id);
  const owned = user.items.find((i) => i.itemId === item.id);
  if (!owned || owned.quantity <= 0) {
    await interaction.reply({
      embeds: [errorEmbed(`You don't own **${item.name}**.`)],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (item.type === "weapon") {
    user.equipment.weapon = item.id;
  } else {
    user.equipment.shield = item.id;
  }
  await user.save();

  await interaction.reply({
    embeds: [
      successEmbed(
        "🛡️ Gear Equipped!",
        `Equipped ${item.emoji} **${item.name}** in your **${item.type}** slot.`,
      ),
    ],
  });
}
