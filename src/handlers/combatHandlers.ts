import {
  ActionRowBuilder,
  ButtonBuilder,
  type ButtonInteraction,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";
import { creaturesData } from "../data/creatures.js";
import { itemsData } from "../data/items.js";
import User from "../models/user.js";
import { getEquippedStats } from "../services/equipment.service.js";
import { userGearSelections } from "./dropdownHandler.js";

interface StoredBattleReport {
  userId: string;
  title: string;
  color: number;
  details: string[];
  thumbnailUrl?: string;
}

const battleReports = new Map<string, StoredBattleReport>();

function pickRandom(lines: string[]): string {
  return lines[Math.floor(Math.random() * lines.length)]!;
}

function getWinTitle(creatureName: string): string {
  return pickRandom([
    `You won. ${creatureName} did not.`,
    `${creatureName} picked a fight and regretted it.`,
    `Another victory. ${creatureName} can file a complaint later.`,
    `You survived and ${creatureName} did not enjoy the experience.`,
  ]);
}

function getDefeatTitle(creatureName: string): string {
  return pickRandom([
    `${creatureName} beat you this round.`,
    `${creatureName} humbled you in record time.`,
    `Defeat. ${creatureName} looked very pleased about it.`,
    `${creatureName} won this one. Try less chaos next time.`,
  ]);
}

function getDeathTitle(creatureName: string): string {
  return pickRandom([
    `${creatureName} ended your run.`,
    `You met ${creatureName}. Then you met the floor.`,
    `That fight with ${creatureName} had a short and tragic ending.`,
    `${creatureName} sent you back to the respawn philosophy lecture.`,
  ]);
}

function getRunSuccessLine(creatureName: string): string {
  return pickRandom([
    `You escaped ${creatureName}. Tactical retreat, I am sure.`,
    `You ran from ${creatureName}. Survival counts as strategy.`,
    `You slipped past ${creatureName}. Barely elegant, still effective.`,
    `You escaped ${creatureName} with your health and your excuses.`,
  ]);
}

function getRunFailLine(creatureName: string): string {
  return pickRandom([
    `You failed to escape ${creatureName} and lost 50 HP. Bold choice.`,
    `${creatureName} caught you mid-escape. You lost 50 HP.`,
    `Your retreat failed. ${creatureName} took 50 HP as a tax.`,
    `You tried to run. ${creatureName} disagreed. You lost 50 HP.`,
  ]);
}

export async function handleFightInteraction(interaction: ButtonInteraction) {
  try {
    const [action, value1, value2] = interaction.customId.split(":");

    if (action === "battle_report") {
      const allowedUserId = value1;
      const reportKey = value2;
      if (!allowedUserId || !reportKey) return;

      if (interaction.user.id !== allowedUserId) {
        await interaction.reply({
          content: "That report is not yours.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const report = battleReports.get(reportKey);
      if (!report) {
        await interaction.reply({
          content:
            "I lost that report. Win another fight and make a fresh one.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const embed = new EmbedBuilder()
        .setTitle(report.title)
        .setDescription(report.details.join("\n"))
        .setColor(report.color);

      if (report.thumbnailUrl) {
        embed.setThumbnail(report.thumbnailUrl);
      }

      battleReports.delete(reportKey);
      await interaction.update({ embeds: [embed], components: [] });
      return;
    }

    if (action !== "fight" && action !== "run") return;

    const creatureId = value1;
    const allowedUserId = value2;
    if (!creatureId || !allowedUserId) return;

    if (interaction.user.id !== allowedUserId) {
      await interaction.reply({
        content: "Those controls are not yours. Touch your own chaos.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const user = await User.findOne({ userId: interaction.user.id });
    if (!user) {
      await interaction.update({
        content:
          "You have no profile yet. Hard to fight with paperwork missing.",
        components: [],
        embeds: [],
      });
      return;
    }

    const creature = creaturesData.find((c) => c.id === creatureId);
    if (!creature) {
      await interaction.update({
        content: "That creature is gone. Either stealthy or imaginary.",
        components: [],
        embeds: [],
      });
      return;
    }

    if (action === "fight") {
      const baseAttack = user.baseAttack ?? 10;
      const baseDefense = user.baseDefense ?? 0;
      const equipmentStats = getEquippedStats(user);

      const finalAttack = baseAttack + equipmentStats.attack;
      const finalDefense = baseDefense + equipmentStats.defense;

      // Crit hook: 5% + (luck * 2%)
      const totalLuck = (user.baseLuck ?? 0) + equipmentStats.luck;
      const critChance = Math.min(100, 5 + totalLuck * 2);
      const isCrit = Math.random() * 100 < critChance;

      // Creature defense hook (0 for now until creatures get a defense stat)
      const enemyDefense = 0;
      let damage = Math.max(finalAttack - enemyDefense, 0);
      if (isCrit) {
        damage = Math.round(damage * 1.5);
      }

      // Block hook: use equipped shield blockChance to reduce incoming damage
      const blockChance = equipmentStats.blockChance;
      const blocked = Math.random() * 100 < blockChance;

      let damageTaken = Math.max(creature.attack - finalDefense, 0);
      if (blocked) {
        damageTaken = Math.floor(damageTaken * 0.5);
      }

      user.health = Math.max(0, (user.health ?? user.maxHealth) - damageTaken);

      const playerEffective = damage + Math.random() * 10;
      const creatureEffective = creature.attack + Math.random() * 10;

      const totalPlayerPower = user.maxHealth + finalDefense;
      const totalCreaturePower = creature.attack + creature.maxHealth;

      let deathChance = 10;
      if (finalDefense > creature.attack) {
        deathChance -= Math.min(5, finalDefense / creature.attack);
      } else if (finalDefense < creature.attack) {
        deathChance += Math.min(15, (creature.attack - finalDefense) / 5);
      }
      if (totalPlayerPower < totalCreaturePower) {
        deathChance += Math.min(
          10,
          (totalCreaturePower - totalPlayerPower) / 10,
        );
      }
      deathChance += Math.random() * 10;

      const dieRoll = Math.random() * 100;
      const playerWins = playerEffective + finalDefense > creatureEffective;
      let moraPenalty = 0;

      if (!playerWins) {
        if (dieRoll < deathChance) {
          moraPenalty = Math.floor(Math.random() * 501) + 1000;
          user.wallet = Math.max(0, user.wallet - moraPenalty);
          user.health = 0;
        } else {
          moraPenalty = Math.floor(Math.random() * 501) + 500;
          user.wallet = Math.max(0, user.wallet - moraPenalty);
        }
      }

      const itemsAcquired: { name: string; emoji: string }[] = [];

      // Reward for winning
      let rewardMora = 0;
      if (playerWins && user.health > 0) {
        rewardMora = Math.floor(Math.random() * 200) + 50;
        user.wallet += rewardMora;

        const baseLuck = user.baseLuck ?? 10;
        const hasLuckBuff = user.isLuckActive?.() ?? false;

        const LUCK_MULTIPLIER_PER_POINT = 0.05;
        const LUCK_BUFF_MULTIPLIER = 2;

        const luckMultiplier = hasLuckBuff
          ? 1 + baseLuck * LUCK_MULTIPLIER_PER_POINT * LUCK_BUFF_MULTIPLIER
          : 1 + baseLuck * LUCK_MULTIPLIER_PER_POINT;

        const droppedItems: { name: string; emoji: string; itemId: string }[] =
          [];

        for (const item of itemsData) {
          if (!item.dropChance) continue;

          const effectiveDropChance = item.dropChance * luckMultiplier;

          if (Math.random() * 100 < effectiveDropChance) {
            droppedItems.push({
              itemId: item.id,
              name: item.name,
              emoji: item.emoji ?? "Item",
            });
          }
        }

        const maxDrops = 2;
        const selectedDrops = droppedItems
          .sort(() => Math.random() - 0.5)
          .slice(0, maxDrops);

        for (const drop of selectedDrops) {
          const userItem = user.items.find((i) => i.itemId === drop.itemId);
          if (userItem) {
            userItem.quantity += 1;
          } else {
            user.items.push({ itemId: drop.itemId, quantity: 1 });
          }

          itemsAcquired.push({ name: drop.name, emoji: drop.emoji });
        }
      }

      await user.save();
      userGearSelections.delete(interaction.user.id);

      const descriptionLines = [
        "--- Battle Report ---",
        `Base Attack: ${baseAttack}`,
        `Base Defense: ${baseDefense}`,
        `Equipment Attack Bonus: ${equipmentStats.attack}`,
        `Equipment Defense Bonus: ${equipmentStats.defense}`,
        `Final Attack: ${finalAttack}`,
        `Final Defense: ${finalDefense}`,
        `Damage Dealt: ${damage}`,
        `Enemy Attack: ${creature.attack}`,
        itemsAcquired.length > 0
          ? `Acquired Items: ${itemsAcquired
              .map((i) => `${i.emoji} ${i.name}`)
              .join(", ")}`
          : "Acquired Items: None",
        `Damage Taken: ${damageTaken} HP`,
        isCrit ? `Critical Hit: Yes (${critChance.toFixed(1)}% chance)` : "",
        blocked ? `Blocked: Yes (${blockChance}% chance)` : "",
        playerWins
          ? `Reward: ${rewardMora} Mora`
          : user.health === 0
            ? `You died and dropped ${moraPenalty} Mora on the way down.`
            : `You lost and paid ${moraPenalty} Mora for the lesson.`,
        `Your Health: ${user.health}/${user.maxHealth} HP`,
      ].filter(Boolean);

      const fightTitle = playerWins
        ? getWinTitle(creature.name)
        : user.health === 0
          ? getDeathTitle(creature.name)
          : getDefeatTitle(creature.name);

      const fightColor = playerWins ? 0x2ecc71 : 0xe74c3c;

      const summaryLines = [
        "**Battle Summary**",
        `Damage Dealt: ${damage}`,
        `Damage Taken: ${damageTaken} HP`,
        playerWins
          ? `Reward: ${rewardMora} Mora`
          : user.health === 0
            ? `Penalty: ${moraPenalty} Mora`
            : `Loss: ${moraPenalty} Mora`,
        itemsAcquired.length > 0
          ? `Acquired Items: ${itemsAcquired
              .map((i) => `${i.emoji} ${i.name}`)
              .join(", ")}`
          : "Acquired Items: None",
        `Health: ${user.health}/${user.maxHealth} HP`,
      ];

      const fightEmbed = new EmbedBuilder()
        .setTitle(fightTitle)
        .setDescription(summaryLines.join("\n"))
        .setColor(fightColor);

      let emojiUrl: string | undefined;
      if (creature.emoji) {
        emojiUrl = getEmojiUrl(creature.emoji) ?? undefined;
        if (emojiUrl) {
          fightEmbed.setThumbnail(emojiUrl);
        }
      }

      const reportKey = `${interaction.user.id}-${Date.now().toString(36)}`;
      battleReports.set(reportKey, {
        userId: interaction.user.id,
        title: fightTitle,
        color: fightColor,
        details: descriptionLines,
        ...(emojiUrl ? { thumbnailUrl: emojiUrl } : {}),
      });

      const detailsButton = new ButtonBuilder()
        .setCustomId(`battle_report:${interaction.user.id}:${reportKey}`)
        .setLabel("Full Battle Report")
        .setStyle(ButtonStyle.Secondary);

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        detailsButton,
      );

      await interaction.update({ embeds: [fightEmbed], components: [row] });
    } else if (action === "run") {
      let runChance = 25;

      const agilityItem = user.items.find((i) => i.itemId === "agility_boots");
      if (agilityItem && agilityItem.quantity > 0) {
        runChance += 10;
      }

      runChance = Math.min(runChance, 70);

      const dieRoll = Math.random() * 100;

      if (dieRoll < runChance) {
        await interaction.update({
          content: getRunSuccessLine(creature.name),
          components: [],
          embeds: [],
        });
      } else {
        user.health = Math.max(0, user.health - 50);

        await user.save();

        await interaction.update({
          content: getRunFailLine(creature.name),
          components: [],
          embeds: [],
        });
      }
    }
  } catch (error) {
    console.error("Error in handleFightInteraction:", error);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content:
          "Something broke during combat. Try again when the universe cooperates.",
        flags: MessageFlags.Ephemeral,
      });
    } else {
      await interaction.editReply({
        content:
          "Something broke during combat. Try again when the universe cooperates.",
      });
    }
  }
}

function getEmojiUrl(emoji: string): string | null {
  const match = emoji.match(/<a?:\w+:(\d+)>/);
  return match ? `https://cdn.discordapp.com/emojis/${match[1]}.png` : null;
}
