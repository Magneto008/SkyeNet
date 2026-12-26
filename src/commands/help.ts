import {
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
} from "discord.js";
import { COLORS, card, divider, text, v2Flags } from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("help")
  .setDescription("View all SkyeNet RPG commands.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const container = card(COLORS.primary)
    .addTextDisplayComponents(
      text(
        "## ✨ SkyeNet — Pixel Grove RPG\nExplore maps, battle or befriend creatures, craft gear, and climb the leaderboard!",
      ),
    )
    .addSeparatorComponents(divider())
    .addTextDisplayComponents(
      text(
        [
          "**🗺️ Adventure**",
          "`/tutorial` — Interactive beginner guide & starter gift",
          "`/explore` — Explore a map for Mora, XP, and loot",
          "`/encounter` — Find a creature to fight, befriend, or flee",
          "`/craft` — Forge gear and charms from materials",
          "`/rest` — Recover your HP back to full",
        ].join("\n"),
      ),
    )
    .addSeparatorComponents(divider())
    .addTextDisplayComponents(
      text(
        [
          "**🧑 Profile & Gear**",
          "`/profile` — Stats, HP/XP bars, gear & active buffs",
          "`/inventory` — View all owned items",
          "`/equip` — Equip a weapon or shield",
          "`/use` — Use a healing potion or buff scroll",
          "`/companions` — View creatures & set your active companion",
        ].join("\n"),
      ),
    )
    .addSeparatorComponents(divider())
    .addTextDisplayComponents(
      text(
        [
          "**💰 Economy**",
          "`/balance` — Check your Mora",
          "`/daily` — Claim daily Mora with streak bonus",
          "`/vendor` — Buy from the hourly rotating vendor",
          "`/sell` — Sell spare items for Mora",
          "`/leaderboard` — Top 10 richest players",
        ].join("\n"),
      ),
    );

  await interaction.reply({ components: [container], flags: v2Flags() });
}
