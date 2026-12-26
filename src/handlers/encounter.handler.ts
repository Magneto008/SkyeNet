import {
  EmbedBuilder,
  type MessageComponentInteraction,
  MessageFlags,
} from "discord.js";
import { getCreatureById } from "../data/creatures.js";
import { getItemById } from "../data/items.js";
import { simulateBattle } from "../services/combat.service.js";
import { getTotalStats } from "../services/equipment.service.js";
import {
  addCreatureToUser,
  applyExperience,
  getOrCreateUser,
  removeItemFromUser,
} from "../services/user.service.js";
import {
  COLORS,
  RARITY_BADGE,
  capitalize,
  errorEmbed,
  formatMora,
  progressBar,
} from "../utils/embeds.js";
import { isOwnerOfComponent } from "./router.js";

export async function handleEncounterComponent(
  interaction: MessageComponentInteraction,
): Promise<void> {
  if (!interaction.isButton()) return;

  const [, action, creatureId, ownerId] = interaction.customId.split(":");
  if (!isOwnerOfComponent(interaction, ownerId)) {
    await interaction.reply({
      embeds: [errorEmbed("This encounter isn't yours.")],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const creature = creatureId ? getCreatureById(creatureId) : undefined;
  if (!creature) return;

  const user = await getOrCreateUser(interaction.user.id);
  await interaction.deferUpdate();

  if (action === "run") {
    const escaped = Math.random() < 0.7;
    if (escaped) {
      const embed = new EmbedBuilder()
        .setColor(COLORS.neutral)
        .setTitle(`🏃 Escaped from ${creature.name}`)
        .setDescription("You slipped away safely without a scratch.");
      await interaction.editReply({ embeds: [embed], components: [] });
      return;
    }

    const chip = Math.min(
      user.health,
      Math.max(5, Math.round(creature.attack * 0.5)),
    );
    user.health = Math.max(0, user.health - chip);
    await user.save();

    const embed = new EmbedBuilder()
      .setColor(COLORS.warning)
      .setTitle(`💨 Narrow Escape!`)
      .setDescription(
        `${creature.emoji} **${creature.name}** clipped you on the way out!\n❤️ Took **${chip} damage** (${user.health}/${user.maxHealth} HP left).`,
      );
    await interaction.editReply({ embeds: [embed], components: [] });
    return;
  }

  if (action === "befriend") {
    // Auto-use the best single charm in inventory, if any
    let charmBonus = 0;
    let usedCharmName: string | null = null;

    const charms = user.items
      .map((entry) => ({ entry, item: getItemById(entry.itemId) }))
      .filter((x) => x.item?.type === "charm")
      .sort((a, b) => {
        const ba = a.item?.type === "charm" ? a.item.befriendBonus : 0;
        const bb = b.item?.type === "charm" ? b.item.befriendBonus : 0;
        return bb - ba;
      });

    const bestCharm = charms[0];
    if (bestCharm?.item && bestCharm.item.type === "charm") {
      charmBonus = bestCharm.item.befriendBonus;
      usedCharmName = `${bestCharm.item.emoji} ${bestCharm.item.name}`;
      removeItemFromUser(user, bestCharm.item.id, 1);
    }

    const luckBonus = user.isBuffActive("luck") ? 0.15 : 0;
    const chance = Math.min(
      0.95,
      creature.befriendBaseChance + charmBonus + luckBonus,
    );
    const success = Math.random() < chance;

    if (success) {
      addCreatureToUser(user, creature.id, 1);
      const xpResult = applyExperience(
        user,
        Math.round(creature.xpReward * 0.75),
      );
      await user.save();

      const lines = [
        `${RARITY_BADGE[creature.rarity]} ${creature.emoji} **${creature.name}** joined your companions! *(${capitalize(creature.rarity)})*`,
        `✨ Gained **+${xpResult.xpGained} XP**`,
        `🎯 Success chance: **${(chance * 100).toFixed(0)}%**`,
      ];
      if (usedCharmName) lines.push(`Used: ${usedCharmName}`);
      if (xpResult.leveledUp) {
        lines.push(`\n🎉 **Level Up!** Now **Level ${xpResult.newLevel}**!`);
      }

      const embed = new EmbedBuilder()
        .setColor(COLORS.success)
        .setTitle(`💖 Befriended ${creature.name}!`)
        .setDescription(lines.join("\n"))
        .setFooter({ text: "Equip it with /companions for passive bonuses!" });

      await interaction.editReply({ embeds: [embed], components: [] });
      return;
    }

    await user.save();
    const embed = new EmbedBuilder()
      .setColor(COLORS.neutral)
      .setTitle(`💔 ${creature.name} Fled`)
      .setDescription(
        [
          `${creature.emoji} **${creature.name}** hesitated and vanished.`,
          `🎯 Success chance was **${(chance * 100).toFixed(0)}%**.`,
          usedCharmName ? `Used: ${usedCharmName}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      );
    await interaction.editReply({ embeds: [embed], components: [] });
    return;
  }

  if (action === "fight") {
    if (user.health <= 0) {
      await interaction.editReply({
        embeds: [
          errorEmbed(
            "You're knocked out at **0 HP**! Use `/rest` or `/use` to heal first.",
          ),
        ],
        components: [],
      });
      return;
    }

    const stats = getTotalStats(user);
    const lifeShield = user.isBuffActive("life_shield");
    const result = simulateBattle(
      user.health,
      user.wallet,
      stats,
      creature,
      lifeShield,
    );

    user.health = result.finalPlayerHp;
    if (result.won) {
      user.wallet += result.moraReward;
    } else {
      user.wallet = Math.max(0, user.wallet - result.moraLost);
    }

    const xpResult = applyExperience(user, result.xpReward);
    await user.save();

    const roundLog = result.rounds
      .slice(-5)
      .map((r) => {
        const critTag = r.isCrit ? " **CRIT!**" : "";
        const blockTag = r.blocked ? " *(blocked)*" : "";
        return `R${r.round}: You dealt **${r.playerDamage}**${critTag} | Took **${r.enemyDamage}**${blockTag}`;
      })
      .join("\n");

    const outcomeLines = result.won
      ? [
          `💰 Reward: **${formatMora(result.moraReward)}**`,
          `✨ XP: **+${xpResult.xpGained}**`,
        ]
      : result.savedByShield
        ? [
            "🧿 **Ward of Life** prevented Mora loss and knocked-out status!",
            `✨ XP: **+${xpResult.xpGained}**`,
          ]
        : [
            `💸 Lost: **${formatMora(result.moraLost)}**`,
            `✨ XP: **+${xpResult.xpGained}**`,
          ];

    if (xpResult.leveledUp) {
      outcomeLines.push(`🎉 **Level Up!** Now **Level ${xpResult.newLevel}**!`);
    }

    const embed = new EmbedBuilder()
      .setColor(
        result.won
          ? COLORS.success
          : result.savedByShield
            ? COLORS.warning
            : COLORS.danger,
      )
      .setTitle(
        result.won
          ? `⚔️ Victory vs ${creature.name}!`
          : result.savedByShield
            ? `🧿 Saved vs ${creature.name}`
            : `💀 Defeated by ${creature.name}`,
      )
      .setDescription(
        [
          `❤️ **HP:** ${progressBar(user.health, user.maxHealth)} \`${user.health}/${user.maxHealth}\``,
          `📊 **Dealt:** ${result.totalDamageDealt} | **Taken:** ${result.totalDamageTaken}`,
          "",
          "**Battle Log**",
          roundLog || "Instant knockout!",
          "",
          ...outcomeLines,
        ].join("\n"),
      )
      .setFooter({ text: `Wallet: ${formatMora(user.wallet)}` });

    await interaction.editReply({ embeds: [embed], components: [] });
  }
}
