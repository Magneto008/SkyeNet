import {
  EmbedBuilder,
  type MessageComponentInteraction,
  MessageFlags,
} from "discord.js";
import { getMapById } from "../data/maps.js";
import { randomInt, rollMapLoot } from "../services/loot.service.js";
import {
  addItemToUser,
  applyExperience,
  getOrCreateUser,
} from "../services/user.service.js";
import { exploreCooldowns } from "../utils/cooldown.js";
import {
  COLORS,
  RARITY_BADGE,
  capitalize,
  errorEmbed,
  formatMora,
} from "../utils/embeds.js";
import { isOwnerOfComponent } from "./router.js";

const COOLDOWN_MS = 5_000;

export async function handleExploreComponent(
  interaction: MessageComponentInteraction,
): Promise<void> {
  if (!interaction.isButton()) return;

  const [, mapId, ownerId] = interaction.customId.split(":");
  if (!isOwnerOfComponent(interaction, ownerId)) {
    await interaction.reply({
      embeds: [errorEmbed("Those explore buttons belong to someone else.")],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const map = mapId ? getMapById(mapId) : undefined;
  if (!map) return;

  const cooldownKey = `${interaction.user.id}:${map.id}`;
  const remaining = exploreCooldowns.remainingMs(cooldownKey);
  if (remaining > 0) {
    await interaction.reply({
      embeds: [
        errorEmbed(
          `Catch your breath! Try **${map.name}** again in **${(remaining / 1000).toFixed(1)}s**.`,
        ),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const user = await getOrCreateUser(interaction.user.id);
  if (user.health <= 0) {
    await interaction.reply({
      embeds: [
        errorEmbed(
          "You're knocked out at **0 HP**! Use `/rest` or a healing potion with `/use` first.",
        ),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (user.level < map.minLevel) {
    await interaction.reply({
      embeds: [
        errorEmbed(
          `**${map.name}** requires **Level ${map.minLevel}** (you are Level ${user.level}).`,
        ),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  exploreCooldowns.set(cooldownKey, true, COOLDOWN_MS);
  await interaction.deferUpdate();

  const lifeShield = user.isBuffActive("life_shield");
  const died = Math.random() < map.deathChance;

  if (died && !lifeShield) {
    const moraLost = Math.min(
      user.wallet,
      Math.max(25, Math.round(user.wallet * 0.1)),
    );
    user.wallet -= moraLost;
    user.health = Math.max(0, user.health - Math.round(user.maxHealth * 0.35));
    await user.save();

    const failEmbed = new EmbedBuilder()
      .setColor(COLORS.danger)
      .setTitle(`💀 ${map.name} — Ambushed!`)
      .setDescription(
        [
          `You barely escaped with your life!`,
          `💸 Lost **${formatMora(moraLost)}**`,
          `❤️ Health: **${user.health}/${user.maxHealth}**`,
        ].join("\n"),
      )
      .setFooter({ text: `Wallet: ${formatMora(user.wallet)}` })
      .setTimestamp();

    await interaction.editReply({ embeds: [failEmbed], components: [] });
    return;
  }

  const luckBonus = user.isBuffActive("luck") ? 15 : 0;
  const moraEarned = randomInt(map.moraMin, map.moraMax);
  const rawXp = randomInt(map.xpMin, map.xpMax);
  const foundItem = rollMapLoot(map, luckBonus);

  user.wallet += moraEarned;
  if (foundItem) {
    addItemToUser(user, foundItem.id, 1);
  }
  const xpResult = applyExperience(user, rawXp);
  await user.save();

  const lines = [
    `💰 Earned **${formatMora(moraEarned)}**`,
    `✨ Gained **+${xpResult.xpGained} XP**`,
  ];

  if (died && lifeShield) {
    lines.push("🧿 Your **Ward of Life** saved you from an ambush!");
  }

  if (foundItem) {
    lines.push(
      `🎁 Found ${RARITY_BADGE[foundItem.rarity]} ${foundItem.emoji} **${foundItem.name}** *(${capitalize(foundItem.rarity)})*`,
    );
  }

  if (xpResult.leveledUp) {
    lines.push(
      `\n🎉 **Level Up!** You reached **Level ${xpResult.newLevel}**! (+15 Max HP, +2 ATK, +1 DEF & full heal)`,
    );
  }

  const embed = new EmbedBuilder()
    .setColor(xpResult.leveledUp ? COLORS.gold : COLORS.primary)
    .setTitle(`${map.emoji} Explored ${map.name}`)
    .setDescription(lines.join("\n"))
    .setFooter({
      text: `Level ${user.level} • ${user.experience}/${xpResult.expToNext} XP • ${formatMora(user.wallet)}`,
    })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed], components: [] });
}
