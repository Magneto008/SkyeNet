import {
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { COLORS } from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("help")
  .setDescription("View all SkyeNet RPG commands.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const embed = new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle("✨ SkyeNet — Pixel Grove RPG")
    .setDescription(
      "Explore maps, battle or befriend creatures, craft gear, and climb the leaderboard!",
    )
    .addFields(
      {
        name: "🗺️ Adventure",
        value:
          "`/explore` — Explore a map for Mora, XP, and loot\n" +
          "`/encounter` — Find a creature to fight, befriend, or flee\n" +
          "`/craft` — Forge gear and charms from materials\n" +
          "`/rest` — Recover your HP back to full",
      },
      {
        name: "🧑 Profile & Gear",
        value:
          "`/profile` — Stats, HP/XP bars, gear & active buffs\n" +
          "`/inventory` — View all owned items\n" +
          "`/equip` — Equip a weapon or shield\n" +
          "`/use` — Use a healing potion or buff scroll\n" +
          "`/companions` — View creatures & set your active companion",
      },
      {
        name: "💰 Economy",
        value:
          "`/balance` — Check your Mora\n" +
          "`/daily` — Claim daily Mora with streak bonus\n" +
          "`/vendor` — Buy from the hourly rotating vendor\n" +
          "`/sell` — Sell spare items for Mora\n" +
          "`/leaderboard` — Top 10 richest players",
      },
    );

  await interaction.reply({ embeds: [embed] });
}
