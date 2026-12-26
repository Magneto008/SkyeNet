import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type MessageComponentInteraction,
} from "discord.js";
import { getItemById } from "../data/items.js";
import { getRecipeById } from "../data/recipes.js";
import {
  addItemToUser,
  getOrCreateUser,
  removeItemFromUser,
} from "../services/user.service.js";
import {
  COLORS,
  card,
  divider,
  errorCard,
  formatMora,
  successCard,
  text,
  v2Flags,
} from "../utils/embeds.js";
import { isOwnerOfComponent } from "./router.js";

export async function handleCraftComponent(
  interaction: MessageComponentInteraction,
): Promise<void> {
  const parts = interaction.customId.split(":");
  const action = parts[1];
  const ownerId = parts[parts.length - 1];

  if (!isOwnerOfComponent(interaction, ownerId)) {
    await interaction.reply({
      components: [errorCard("That crafting bench belongs to someone else.")],
      flags: v2Flags(true),
    });
    return;
  }

  if (action === "cancel") {
    const cancelled = card(COLORS.neutral).addTextDisplayComponents(
      text("Crafting cancelled."),
    );
    await interaction.update({ components: [cancelled] });
    return;
  }

  if (action === "select" && interaction.isStringSelectMenu()) {
    const recipeId = interaction.values[0];
    const recipe = recipeId ? getRecipeById(recipeId) : undefined;
    if (!recipe) return;

    const output = getItemById(recipe.outputItemId);
    const user = await getOrCreateUser(interaction.user.id);

    const ingredientLines = recipe.ingredients.map((ing) => {
      const def = getItemById(ing.itemId);
      const owned =
        user.items.find((i) => i.itemId === ing.itemId)?.quantity ?? 0;
      const ok = owned >= ing.quantity ? "✅" : "❌";
      return `${ok} ${def?.emoji ?? "📦"} **${def?.name ?? ing.itemId}** — ${owned}/${ing.quantity}`;
    });

    const moraOk = user.wallet >= recipe.moraCost ? "✅" : "❌";
    ingredientLines.push(`${moraOk} **Fee:** ${formatMora(recipe.moraCost)}`);

    const canCraft =
      user.wallet >= recipe.moraCost &&
      recipe.ingredients.every((ing) => {
        const owned =
          user.items.find((i) => i.itemId === ing.itemId)?.quantity ?? 0;
        return owned >= ing.quantity;
      });

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`craft:confirm:${recipe.id}:${interaction.user.id}`)
        .setLabel("Craft Item")
        .setEmoji("⚒️")
        .setStyle(ButtonStyle.Success)
        .setDisabled(!canCraft),
      new ButtonBuilder()
        .setCustomId(`craft:cancel:${interaction.user.id}`)
        .setLabel("Cancel")
        .setStyle(ButtonStyle.Secondary),
    );

    const container = card(canCraft ? COLORS.purple : COLORS.danger)
      .addTextDisplayComponents(
        text(
          `## ⚒️ Craft ${output?.emoji ?? ""} ${output?.name ?? recipe.id}\n*${output?.description ?? ""}*`,
        ),
      )
      .addSeparatorComponents(divider())
      .addTextDisplayComponents(
        text(`**Required Ingredients**\n${ingredientLines.join("\n")}`),
      )
      .addSeparatorComponents(divider())
      .addActionRowComponents(row);

    await interaction.update({ components: [container] });
    return;
  }

  if (action === "confirm" && interaction.isButton()) {
    const recipeId = parts[2];
    const recipe = recipeId ? getRecipeById(recipeId) : undefined;
    if (!recipe) return;

    const user = await getOrCreateUser(interaction.user.id);
    const hasAll =
      user.wallet >= recipe.moraCost &&
      recipe.ingredients.every((ing) => {
        const owned =
          user.items.find((i) => i.itemId === ing.itemId)?.quantity ?? 0;
        return owned >= ing.quantity;
      });

    if (!hasAll) {
      await interaction.update({
        components: [errorCard("You no longer have all required ingredients.")],
      });
      return;
    }

    user.wallet -= recipe.moraCost;
    for (const ing of recipe.ingredients) {
      removeItemFromUser(user, ing.itemId, ing.quantity);
    }
    addItemToUser(user, recipe.outputItemId, recipe.outputQuantity);
    await user.save();

    const output = getItemById(recipe.outputItemId);
    await interaction.update({
      components: [
        successCard(
          "✨ Item Crafted!",
          `You crafted ${output?.emoji ?? ""} **${output?.name ?? recipe.outputItemId}** x${recipe.outputQuantity}!\nRemaining wallet: **${formatMora(user.wallet)}**`,
        ),
      ],
    });
  }
}
