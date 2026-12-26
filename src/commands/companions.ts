import {
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { type CreatureRarity, creaturesData } from "../data/creatures.js";
import User from "../models/user.js";

export default {
  data: new SlashCommandBuilder()
    .setName("companions")
    .setDescription("View all the creatures you've befriended!"),

  async execute(interaction: ChatInputCommandInteraction) {
    try {
      await interaction.deferReply();

      const userId = interaction.user.id;
      const user = await User.findOne({ userId });

      if (!user) {
        await interaction.editReply(
          "❌ You don't have a profile yet. Use `/help` to begin your adventure!",
        );
        return;
      }

      if (!user.creatures || user.creatures.length === 0) {
        await interaction.editReply(
          "💭 You haven't befriended any creatures yet!",
        );
        return;
      }

      // --- Helper: Color per rarity ---
      const rarityColors: Record<CreatureRarity, number> = {
        common: 0x9b9b9b, // gray
        rare: 0x0099ff, // blue
        epic: 0x9932cc, // purple
        legendary: 0xffd700, // gold
      };

      // --- Group creatures by rarity ---
      const grouped: Record<CreatureRarity, string[]> = {
        common: [],
        rare: [],
        epic: [],
        legendary: [],
      };

      for (const owned of user.creatures) {
        const data = creaturesData.find((c) => c.id === owned.creatureId);
        if (!data) continue;

        const line =
          `${data.emoji} **${data.name}** ×${owned.quantity}\n` +
          `> 🩸 HP: ${data.maxHealth} | ⚔️ ATK: ${data.attack}\n` +
          `> 🗒️ ${data.description}`;

        grouped[data.rarity].push(line);
      }

      // --- Build embeds (one per rarity that has entries) ---
      const embeds: EmbedBuilder[] = [];
      const order: CreatureRarity[] = ["legendary", "epic", "rare", "common"];

      for (const rarity of order) {
        const list = grouped[rarity];
        if (list.length === 0) continue;

        embeds.push(
          new EmbedBuilder()
            .setTitle(
              `${rarity.charAt(0).toUpperCase() + rarity.slice(1)} Companions`,
            )
            .setDescription(list.join("\n\n"))
            .setColor(rarityColors[rarity]),
        );
      }

      await interaction.editReply({
        content: `🐾 **${interaction.user.username}'s Companions**`,
        embeds,
      });
    } catch (error) {
      console.error("Error in /companions command:", error);
      await interaction.editReply(
        "❌ Something went wrong while fetching your companions.",
      );
    }
  },
};
