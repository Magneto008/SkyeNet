import {
  type ChatInputCommandInteraction,
  SectionBuilder,
  SlashCommandBuilder,
  ThumbnailBuilder,
} from "discord.js";
import { getTotalStats } from "../services/equipment.service.js";
import {
  expRequiredForLevel,
  getOrCreateUser,
} from "../services/user.service.js";
import {
  COLORS,
  card,
  divider,
  formatDuration,
  formatMora,
  progressBar,
  text,
  v2Flags,
} from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("profile")
  .setDescription("View your RPG profile, stats, gear, and active buffs.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const user = await getOrCreateUser(interaction.user.id);
  const stats = getTotalStats(user);
  const expNeeded = expRequiredForLevel(user.level);
  const now = Date.now();

  const activeBuffs: string[] = [];
  if (user.lifeShieldExpires > now) {
    activeBuffs.push(
      `🧿 Ward of Life (${formatDuration(user.lifeShieldExpires - now)})`,
    );
  }
  if (user.doubleXpExpires > now) {
    activeBuffs.push(
      `📘 Double XP (${formatDuration(user.doubleXpExpires - now)})`,
    );
  }
  if (user.luckExpires > now) {
    activeBuffs.push(
      `🍀 Luck Boost (${formatDuration(user.luckExpires - now)})`,
    );
  }

  const container = card(COLORS.primary)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          text(
            [
              `## 🧑 ${interaction.user.username}`,
              `❤️ **HP:** ${progressBar(user.health, user.maxHealth)} \`${user.health}/${user.maxHealth}\``,
              `✨ **XP:** ${progressBar(user.experience, expNeeded)} \`${user.experience}/${expNeeded}\` *(Lv.${user.level})*`,
            ].join("\n"),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder({
            media: { url: interaction.user.displayAvatarURL() },
          }),
        ),
    )
    .addSeparatorComponents(divider())
    .addTextDisplayComponents(
      text(
        [
          `💰 **${formatMora(user.wallet)}** • 🔥 Streak: **${user.dailyStreak}d**`,
          `⚔️ ATK **${stats.attack}** • 🛡️ DEF **${stats.defense}** • 🍀 LCK **${stats.luck}** • Crit **${stats.critChance.toFixed(0)}%** • Block **${stats.blockChance}%**`,
        ].join("\n"),
      ),
    )
    .addSeparatorComponents(divider())
    .addTextDisplayComponents(
      text(
        [
          "**Loadout**",
          `Weapon: ${stats.weaponName} • Shield: ${stats.shieldName}`,
          `Companion: ${stats.companionName}`,
        ].join("\n"),
      ),
    )
    .addSeparatorComponents(divider())
    .addTextDisplayComponents(
      text(
        `**Active Buffs**\n${activeBuffs.length > 0 ? activeBuffs.join(" • ") : "None"}`,
      ),
    );

  await interaction.reply({ components: [container], flags: v2Flags() });
}
