import type { MessageComponentInteraction } from "discord.js";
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
  card,
  divider,
  errorCard,
  formatMora,
  text,
  v2Flags,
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
      components: [errorCard("Those explore buttons belong to someone else.")],
      flags: v2Flags(true),
    });
    return;
  }

  const map = mapId ? getMapById(mapId) : undefined;
  if (!map) return;

  const cooldownKey = `${interaction.user.id}:${map.id}`;
  const remaining = exploreCooldowns.remainingMs(cooldownKey);
  if (remaining > 0) {
    await interaction.reply({
      components: [
        errorCard(
          `Catch your breath! Try **${map.name}** again in **${(remaining / 1000).toFixed(1)}s**.`,
        ),
      ],
      flags: v2Flags(true),
    });
    return;
  }

  const user = await getOrCreateUser(interaction.user.id);
  if (user.health <= 0) {
    await interaction.reply({
      components: [
        errorCard(
          "You're knocked out at **0 HP**! Use `/rest` or a healing potion with `/use` first.",
        ),
      ],
      flags: v2Flags(true),
    });
    return;
  }

  if (user.level < map.minLevel) {
    await interaction.reply({
      components: [
        errorCard(
          `**${map.name}** requires **Level ${map.minLevel}** (you are Level ${user.level}).`,
        ),
      ],
      flags: v2Flags(true),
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

    const failCard = card(COLORS.danger)
      .addTextDisplayComponents(text(`### 💀 ${map.name} — Ambushed!`))
      .addSeparatorComponents(divider())
      .addTextDisplayComponents(
        text(
          [
            "You barely escaped with your life!",
            `💸 Lost **${formatMora(moraLost)}**`,
            `❤️ Health: **${user.health}/${user.maxHealth}**`,
            `-# Wallet: ${formatMora(user.wallet)}`,
          ].join("\n"),
        ),
      );

    await interaction.editReply({ components: [failCard] });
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
      `\n🎉 **Level Up!** Reached **Level ${xpResult.newLevel}**! (+15 Max HP, +2 ATK, +1 DEF & full heal)`,
    );
  }

  const resultCard = card(xpResult.leveledUp ? COLORS.gold : COLORS.primary)
    .addTextDisplayComponents(text(`### ${map.emoji} Explored ${map.name}`))
    .addSeparatorComponents(divider())
    .addTextDisplayComponents(
      text(
        [
          ...lines,
          `-# Level ${user.level} • ${user.experience}/${xpResult.expToNext} XP • ${formatMora(user.wallet)}`,
        ].join("\n"),
      ),
    );

  await interaction.editReply({ components: [resultCard] });
}
