import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  type StringSelectMenuInteraction,
} from "discord.js";
import { craftingRecipes } from "../data/craftingRecepies.js";
import { itemsData } from "../data/items.js";
import User from "../models/user.js"; // Import your User model to fetch user inventory

export async function handleSelectCraft(
  interaction: StringSelectMenuInteraction,
) {
  if (interaction.customId !== "select_craft_recipe") return;

  const selectedRecipeId = interaction.values[0];
  const recipe = craftingRecipes.find((r) => r.id === selectedRecipeId);
  if (!recipe) {
    await interaction.update({
      content: "Invalid recipe selected.",
      components: [],
    });
    return;
  }

  const outputItem = itemsData.find((item) => item.id === recipe.id);
  if (!outputItem) {
    await interaction.update({
      content: "Crafting output item not found.",
      components: [],
    });
    return;
  }

  // Fetch user from database to get their inventory
  const user = await User.findOne({ userId: interaction.user.id });
  if (!user) {
    await interaction.update({
      content: "User profile not found.",
      components: [],
    });
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle(`🛠️ Crafting: ${outputItem.name}`)
    .setDescription("You need the following materials to craft this item:")
    .setColor(0x2ecc71)
    .setFooter({ text: "Press Confirm to craft or Cancel to back out." });

  // Add fields for each ingredient with required and owned amounts
  embed.addFields(
    recipe.ingredients.map(({ itemId, quantity }) => {
      const item = itemsData.find((i) => i.id === itemId);
      const owned = user.items.find((i) => i.itemId === itemId)?.quantity || 0;
      const hasEnough = owned >= quantity;
      const statusEmoji = hasEnough ? "✅" : "❌";

      return {
        name: `${item?.emoji ?? ""} ${item?.name ?? itemId}`,
        value: `${statusEmoji} Need: **${quantity}** | You have: **${owned}**`,
        inline: true,
      };
    }),
  );

  const buttons = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`confirm_craft_${recipe.id}`)
      .setLabel("✅ Confirm")
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId("cancel_craft")
      .setLabel("❌ Cancel")
      .setStyle(ButtonStyle.Danger),
  );

  await interaction.update({
    embeds: [embed],
    components: [buttons],
    content: "", // clear previous text
  });
}
