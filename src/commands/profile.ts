import {
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { getTotalStats } from "../services/equipment.service.js";
import {
  expRequiredForLevel,
  getOrCreateUser,
} from "../services/user.service.js";
import {
  COLORS,
  formatDuration,
  formatMora,
  progressBar,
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

  const embed = new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(`🧑 ${interaction.user.username}'s Profile`)
    .setThumbnail(interaction.user.displayAvatarURL())
    .setDescription(
      [
        `❤️ **HP:** ${progressBar(user.health, user.maxHealth)} \`${user.health}/${user.maxHealth}\``,
        `✨ **XP:** ${progressBar(user.experience, expNeeded)} \`${user.experience}/${expNeeded}\` *(Lv.${user.level})*`,
      ].join("\n"),
    )
    .addFields(
      {
        name: "💰 Economy",
        value: `**${formatMora(user.wallet)}**\n🔥 Streak: **${user.dailyStreak}d**`,
        inline: true,
      },
      {
        name: "⚔️ Stats",
        value: `ATK **${stats.attack}** • DEF **${stats.defense}** • LCK **${stats.luck}**\nCrit **${stats.critChance.toFixed(0)}%** • Block **${stats.blockChance}%**`,
        inline: true,
      },
      {
        name: "🎒 Loadout",
        value: `Weapon: ${stats.weaponName}\nShield: ${stats.shieldName}\nCompanion: ${stats.companionName}`,
      },
      {
        name: "🧪 Active Buffs",
        value: activeBuffs.length > 0 ? activeBuffs.join("\n") : "None",
      },
    );

  await interaction.reply({ embeds: [embed] });
}
