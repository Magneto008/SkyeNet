import type { ButtonInteraction } from "discord.js";
import { craftingRecipes } from "../data/craftingRecepies.js";
import User from "../models/user.js";
import { craftItem } from "../utils/craftUtils.js";

export async function handleCraftConfirmation(interaction: ButtonInteraction) {
  const { customId } = interaction;

  if (customId === "cancel_craft") {
    await interaction.update({
      content: "❌ Crafting cancelled.",
      embeds: [],
      components: [],
    });
    return;
  }

  if (customId.startsWith("confirm_craft_")) {
    const recipeId = customId.replace("confirm_craft_", "");
    const recipe = craftingRecipes.find((r) => r.id === recipeId);

    if (!recipe) {
      await interaction.update({
        content: "Invalid recipe confirmation.",
        components: [],
      });
      return;
    }

    const user = await User.findOne({ userId: interaction.user.id });
    if (!user) {
      await interaction.update({
        content: "User profile not found.",
        components: [],
      });
      return;
    }

    const resultEmbed = await craftItem(user, recipe);

    await interaction.update({
      content: "", // clear any previous plain text
      embeds: [resultEmbed],
      components: [],
    });
  }
}
