import {
  ActionRowBuilder,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";
import { craftingRecipes } from "../data/craftingRecepies.js";
import { itemsData } from "../data/items.js";

export const data = new SlashCommandBuilder()
  .setName("craft")
  .setDescription("Craft an item using your ingredients");

export async function execute(interaction: ChatInputCommandInteraction) {
  try {
    // --- Build recipe options dynamically ---
    const options = craftingRecipes.map((recipe) => {
      const item = itemsData.find((i) => i.id === recipe.id);
      const label = item ? `${item.name}` : recipe.id;

      return new StringSelectMenuOptionBuilder()
        .setLabel(label)
        .setValue(recipe.id)
        .setDescription(`Craft ${item?.name ?? recipe.id}`);
    });

    // --- Create the select menu ---
    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId("select_craft_recipe")
      .setPlaceholder("🧰 Choose an item to craft")
      .addOptions(options);

    const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
      selectMenu,
    );

    // --- Replace with your bot’s custom emoji ID ---
    const emojiId = "1427069858495070208"; // <-- your actual emoji ID here
    const emojiUrl = `https://cdn.discordapp.com/emojis/${emojiId}.webp?size=96&quality=lossless`;

    // --- Create the embed ---
    const craftEmbed = new EmbedBuilder()
      .setTitle("⚒️ Crafting Station")
      .setDescription(
        "Welcome to the **Crafting Station**!\n\nSelect a recipe from the menu below to see what ingredients are required.\nOnce you select, I’ll show you the materials you need to craft it.",
      )
      .setColor("Blue")
      .setThumbnail(emojiUrl)
      .setFooter({
        text: "Tip: Crafted items can be used in battles or traded with others!",
      });

    // --- Send the embed and menu ---
    await interaction.reply({
      embeds: [craftEmbed],
      components: [row],
    });
  } catch (error) {
    console.error("Craft command error:", error);
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(
        "❌ Something went wrong while opening the crafting menu.",
      );
    } else {
      await interaction.reply(
        "❌ Something went wrong while opening the crafting menu.",
      );
    }
  }
}
