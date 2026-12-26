import {
  ActionRowBuilder,
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
} from "discord.js";
import { getItemById } from "../data/items.js";
import { craftingRecipes } from "../data/recipes.js";
import {
  COLORS,
  card,
  divider,
  formatMora,
  text,
  v2Flags,
} from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("craft")
  .setDescription("Open the crafting bench to forge gear and charms.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const select = new StringSelectMenuBuilder()
    .setCustomId(`craft:select:${interaction.user.id}`)
    .setPlaceholder("Choose a recipe to inspect...")
    .addOptions(
      craftingRecipes.map((recipe) => {
        const output = getItemById(recipe.outputItemId);
        return {
          label: output?.name ?? recipe.id,
          description: `Fee: ${recipe.moraCost} Mora`,
          value: recipe.id,
          emoji: output?.emoji ?? "⚒️",
        };
      }),
    );

  const lines = craftingRecipes.map((r) => {
    const out = getItemById(r.outputItemId);
    return `${out?.emoji ?? "📦"} **${out?.name ?? r.id}** — ${formatMora(r.moraCost)}`;
  });

  const container = card(COLORS.purple)
    .addTextDisplayComponents(text("## ⚒️ Crafting Bench"))
    .addSeparatorComponents(divider())
    .addTextDisplayComponents(text(lines.join("\n")))
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select),
    );

  await interaction.reply({ components: [container], flags: v2Flags() });
}
