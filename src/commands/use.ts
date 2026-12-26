import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
} from "discord.js";
import { getItemById, itemsData } from "../data/items.js";
import {
  getOrCreateUser,
  removeItemFromUser,
} from "../services/user.service.js";
import {
  errorCard,
  formatDuration,
  successCard,
  v2Flags,
} from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("use")
  .setDescription("Use a consumable potion or scroll from your inventory.")
  .addStringOption((opt) =>
    opt
      .setName("item")
      .setDescription("Consumable item to use")
      .setRequired(true)
      .setAutocomplete(true),
  );

export async function autocomplete(
  interaction: AutocompleteInteraction,
): Promise<void> {
  const query = interaction.options.getFocused().toLowerCase();
  const options = itemsData
    .filter(
      (i) => i.type === "consumable" && i.name.toLowerCase().includes(query),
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

  if (!item || item.type !== "consumable") {
    await interaction.reply({
      components: [errorCard("That item is not a consumable.")],
      flags: v2Flags(true),
    });
    return;
  }

  const user = await getOrCreateUser(interaction.user.id);
  if (!removeItemFromUser(user, item.id, 1)) {
    await interaction.reply({
      components: [errorCard(`You don't have any **${item.name}**.`)],
      flags: v2Flags(true),
    });
    return;
  }

  let message: string;
  if (item.effect.kind === "heal") {
    const before = user.health;
    user.health = Math.min(user.maxHealth, user.health + item.effect.amount);
    message = `Restored **+${user.health - before} HP** (${user.health}/${user.maxHealth}).`;
  } else {
    user.applyBuff(item.effect.buff, item.effect.durationMs);
    message = `Activated **${item.name}** for **${formatDuration(item.effect.durationMs)}**!`;
  }

  await user.save();

  await interaction.reply({
    components: [successCard(`${item.emoji} Used ${item.name}`, message)],
    flags: v2Flags(),
  });
}
