import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
} from "discord.js";
import { env } from "../config/env.js";
import { getItemById, itemsData } from "../data/items.js";
import {
  addItemToUser,
  getOrCreateUser,
  removeItemFromUser,
} from "../services/user.service.js";
import {
  errorCard,
  formatMora,
  successCard,
  v2Flags,
} from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("admin")
  .setDescription("Owner-only administration commands.")
  .addSubcommand((sub) =>
    sub
      .setName("addmora")
      .setDescription("Grant Mora to a user.")
      .addUserOption((o) =>
        o.setName("target").setDescription("User").setRequired(true),
      )
      .addIntegerOption((o) =>
        o
          .setName("amount")
          .setDescription("Amount of Mora")
          .setRequired(true)
          .setMinValue(1),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName("additem")
      .setDescription("Give an item to a user.")
      .addUserOption((o) =>
        o.setName("target").setDescription("User").setRequired(true),
      )
      .addStringOption((o) =>
        o
          .setName("item")
          .setDescription("Item ID")
          .setRequired(true)
          .setAutocomplete(true),
      )
      .addIntegerOption((o) =>
        o.setName("quantity").setDescription("Quantity").setMinValue(1),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName("removeitem")
      .setDescription("Remove an item from a user.")
      .addUserOption((o) =>
        o.setName("target").setDescription("User").setRequired(true),
      )
      .addStringOption((o) =>
        o
          .setName("item")
          .setDescription("Item ID")
          .setRequired(true)
          .setAutocomplete(true),
      )
      .addIntegerOption((o) =>
        o.setName("quantity").setDescription("Quantity").setMinValue(1),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName("heal")
      .setDescription("Fully heal a user.")
      .addUserOption((o) =>
        o.setName("target").setDescription("User").setRequired(true),
      ),
  );

export async function autocomplete(
  interaction: AutocompleteInteraction,
): Promise<void> {
  const query = interaction.options.getFocused().toLowerCase();
  const options = itemsData
    .filter((i) => i.name.toLowerCase().includes(query))
    .slice(0, 25)
    .map((i) => ({ name: `${i.emoji} ${i.name}`, value: i.id }));
  await interaction.respond(options);
}

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  if (!env.DISCORD_OWNER_ID || interaction.user.id !== env.DISCORD_OWNER_ID) {
    await interaction.reply({
      components: [errorCard("Only the bot owner can use `/admin`.")],
      flags: v2Flags(true),
    });
    return;
  }

  const sub = interaction.options.getSubcommand(true);
  const target = interaction.options.getUser("target", true);
  const user = await getOrCreateUser(target.id);

  if (sub === "addmora") {
    const amount = interaction.options.getInteger("amount", true);
    user.wallet += amount;
    await user.save();
    await interaction.reply({
      components: [
        successCard(
          "Mora Added",
          `Added **${formatMora(amount)}** to <@${target.id}>.\nNew balance: **${formatMora(user.wallet)}**`,
        ),
      ],
      flags: v2Flags(true),
    });
    return;
  }

  if (sub === "heal") {
    user.health = user.maxHealth;
    await user.save();
    await interaction.reply({
      components: [
        successCard(
          "User Healed",
          `<@${target.id}> restored to **${user.health}/${user.maxHealth} HP**.`,
        ),
      ],
      flags: v2Flags(true),
    });
    return;
  }

  const itemId = interaction.options.getString("item", true);
  const quantity = interaction.options.getInteger("quantity") ?? 1;
  const item = getItemById(itemId);
  if (!item) {
    await interaction.reply({
      components: [errorCard("Item not found.")],
      flags: v2Flags(true),
    });
    return;
  }

  if (sub === "additem") {
    addItemToUser(user, item.id, quantity);
    await user.save();
    await interaction.reply({
      components: [
        successCard(
          "Item Added",
          `Gave **${quantity}x ${item.emoji} ${item.name}** to <@${target.id}>.`,
        ),
      ],
      flags: v2Flags(true),
    });
    return;
  }

  if (sub === "removeitem") {
    if (!removeItemFromUser(user, item.id, quantity)) {
      await interaction.reply({
        components: [errorCard("User doesn't have enough of that item.")],
        flags: v2Flags(true),
      });
      return;
    }
    await user.save();
    await interaction.reply({
      components: [
        successCard(
          "Item Removed",
          `Removed **${quantity}x ${item.emoji} ${item.name}** from <@${target.id}>.`,
        ),
      ],
      flags: v2Flags(true),
    });
  }
}
