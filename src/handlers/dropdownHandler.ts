import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  StringSelectMenuBuilder,
  type StringSelectMenuInteraction,
} from "discord.js";
import { creaturesData } from "../data/creatures.js";
import { type ShieldItem, type WeaponItem, itemsData } from "../data/items.js";
import User from "../models/user.js";

export const userGearSelections = new Map<
  string,
  { weaponId: string; shieldId: string }
>();

// Utility function to get emoji URL by its Discord ID
function getEmojiUrl(emoji: string): string | null {
  const match = emoji.match(/<a?:\w+:(\d+)>/);
  return match ? `https://cdn.discordapp.com/emojis/${match[1]}.png` : null;
}

export async function handleSelectMenuInteraction(
  interaction: StringSelectMenuInteraction,
) {
  try {
    const [action, creatureId, userId] = interaction.customId.split(":");

    if (interaction.user.id !== userId) {
      await interaction.reply({
        content: "❌ This selection isn't for you!",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Restore or initialize selection
    let weaponId = "none";
    let shieldId = "none";

    const previous = userGearSelections.get(userId);
    if (previous) {
      weaponId = previous.weaponId;
      shieldId = previous.shieldId;
    }

    // Update based on current selection
    if (action === "select_weapon") {
      weaponId = interaction.values[0] ?? "none";
    } else if (action === "select_shield") {
      shieldId = interaction.values[0] ?? "none";
    }

    userGearSelections.set(userId, { weaponId, shieldId });

    // Get creature & user data
    const creature = creaturesData.find((c) => c.id === creatureId);
    const user = await User.findOne({ userId });

    if (!creature || !user) {
      await interaction.reply({
        content: "❌ Could not find creature or user data.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Find selected gear
    const selectedWeapon = itemsData.find(
      (i): i is WeaponItem => i.id === weaponId && i.type === "weapon",
    );
    const selectedShield = itemsData.find(
      (i): i is ShieldItem => i.id === shieldId && i.type === "shield",
    );

    // Calculate user stats based on items and base stats
    let userAttack = user.baseAttack ?? 10; // fallback baseAttack if undefined
    let userDefense = user.baseDefense ?? 5; // fallback baseDefense if undefined

    if (selectedWeapon) userAttack += selectedWeapon.stats.damage;
    if (selectedShield) userDefense += selectedShield.stats.defense;

    // Factor in health ratio
    const healthRatio = user.health / user.maxHealth;

    // Include user level for scaling
    const userLevel = user.level ?? 1;

    // Creature stats
    const creatureAttack = creature.attack;
    const creatureMaxHealth = creature.maxHealth;

    // Calculate effective powers
    const playerPower = userAttack + userDefense * 0.5 + userLevel * 2;
    const creaturePower = creatureAttack + creatureMaxHealth * 0.3;

    // Base win chance as ratio of player power to total power * 100%
    let baseWinChance = (playerPower / (playerPower + creaturePower)) * 100;

    // Apply health penalty up to 15%
    const healthPenalty = (1 - healthRatio) * 15;
    baseWinChance -= healthPenalty;

    // Clamp base win chance between 10% and 80%
    baseWinChance = Math.min(Math.max(baseWinChance, 10), 80);

    // Death chance based on attack vs defense difference, health, capped at 15%
    const dieChance = Math.min(
      15,
      Math.max(1, (creatureAttack - userDefense) * (1 - healthRatio) * 1.5),
    );

    // Remaining chance is lose chance
    const loseChance = 100 - baseWinChance - dieChance;

    // Final rounded chances for display
    const winChance = baseWinChance;

    // Build updated embed
    const updatedEmbed = new EmbedBuilder()
      .setTitle(`A wild ${creature.name} appears!`)
      .setDescription(
        `${creature.emoji} **${creature.name}** has appeared!\n\n` +
          `**HP:** ${creature.maxHealth}\n**Attack:** ${creature.attack}\n\n` +
          `**Your Current HP:** ${user.health}/${user.maxHealth} (${Math.round(
            healthRatio * 100,
          )}%)\n\n` +
          `*Select your gear below before you decide! Items are consumed upon fighting.*`,
      )
      .setThumbnail(getEmojiUrl(creature.emoji) ?? null)
      .setColor("Red");

    // Equipped gear fields
    updatedEmbed.addFields(
      {
        name: "Equipped Gear",
        value: `Weapon: ${
          selectedWeapon
            ? `${selectedWeapon.emoji ?? ""} ${selectedWeapon.name}`
            : "None"
        }\nShield: ${
          selectedShield
            ? `${selectedShield.emoji ?? ""} ${selectedShield.name}`
            : "None"
        }`,
      },
      {
        name: "Estimated Outcome Chances",
        value:
          `**Win:** ${winChance.toFixed(1)}%\n` +
          `**Lose:** ${loseChance.toFixed(1)}%\n` +
          `**Die:** ${dieChance.toFixed(1)}%`,
      },
    );

    // Build weapon select menu options with selected default
    const weaponOptions = itemsData
      .filter((i) => i.type === "weapon")
      .map((i) => ({
        label: i.name,
        value: i.id,
        emoji: i.emoji ?? "",
        default: i.id === weaponId,
      }));

    weaponOptions.unshift({
      label: "None",
      value: "none",
      emoji: "❌",
      default: weaponId === "none",
    });

    const weaponSelectMenu = new StringSelectMenuBuilder()
      .setCustomId(`select_weapon:${creatureId}:${userId}`)
      .setPlaceholder("Select a weapon")
      .addOptions(weaponOptions);

    // Shield options
    const shieldOptions = itemsData
      .filter((i) => i.type === "shield")
      .map((i) => ({
        label: i.name,
        value: i.id,
        emoji: i.emoji ?? "",
        default: i.id === shieldId,
      }));

    shieldOptions.unshift({
      label: "None",
      value: "none",
      emoji: "❌",
      default: shieldId === "none",
    });

    const shieldSelectMenu = new StringSelectMenuBuilder()
      .setCustomId(`select_shield:${creatureId}:${userId}`)
      .setPlaceholder("Select a shield")
      .addOptions(shieldOptions);

    // Build action buttons
    const fightButton = new ButtonBuilder()
      .setCustomId(`fight:${creature.id}:${userId}:${weaponId}:${shieldId}`)
      .setLabel("⚔️ Fight")
      .setStyle(ButtonStyle.Danger);

    const runButton = new ButtonBuilder()
      .setCustomId(`run:${creature.id}:${userId}`)
      .setLabel("🏃 Run")
      .setStyle(ButtonStyle.Secondary);

    // Build updated component rows with select menus and buttons
    const weaponRow =
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        weaponSelectMenu,
      );
    const shieldRow =
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        shieldSelectMenu,
      );

    const buttonsRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
      fightButton,
      runButton,
    );

    // Update message with new embed and components
    await interaction.update({
      embeds: [updatedEmbed],
      components: [weaponRow, shieldRow, buttonsRow],
    });
  } catch (error) {
    console.error("Error in handleSelectMenuInteraction:", error);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content: "❌ Something went wrong while selecting gear.",
        flags: MessageFlags.Ephemeral,
      });
    }
  }
}
