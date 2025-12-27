import {
  ButtonInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} from "discord.js";
import User from "../models/user.js";
import { itemsData } from "../data/items.js";
import { creaturesData } from "../data/creatures.js";

export async function handlePrepareBattle(interaction: ButtonInteraction) {
  try {
    const [action, creatureId, userId] = interaction.customId.split(":");

    if (action !== "prepare_battle") return;

    if (interaction.user.id !== userId) {
      await interaction.reply({
        content: "❌ This button isn't for you!",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const user = await User.findOne({ userId });
    const creature = creaturesData.find((c) => c.id === creatureId);
    if (!user || !creature) {
      await interaction.reply({
        content: "❌ Could not find creature or user data.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // --- Build Dropdowns ---
    const weaponOptions = [
      {
        label: "None",
        value: "none",
        emoji: "❌",
        default: true,
      },
      ...itemsData
        .filter((i) => i.type === "weapon")
        .map((i) => ({
          label: `${i.name} (+${i.stats.damage} DMG)`,
          value: i.id,
          emoji: i.emoji ?? "",
        })),
    ];

    const shieldOptions = [
      {
        label: "None",
        value: "none",
        emoji: "❌",
        default: true,
      },
      ...itemsData
        .filter((i) => i.type === "shield")
        .map((i) => ({
          label: `${i.name} (+${i.stats.defense} DEF)`,
          value: i.id,
          emoji: i.emoji ?? "",
        })),
    ];

    const weaponSelect = new StringSelectMenuBuilder()
      .setCustomId(`select_weapon:${creatureId}:${userId}`)
      .setPlaceholder("⚔️ Select a weapon")
      .addOptions(weaponOptions);

    const shieldSelect = new StringSelectMenuBuilder()
      .setCustomId(`select_shield:${creatureId}:${userId}`)
      .setPlaceholder("🛡️ Select a shield")
      .addOptions(shieldOptions);

    // --- Build Buttons ---
    const fightButton = new ButtonBuilder()
      .setCustomId(`fight:${creature.id}:${userId}:none:none`)
      .setLabel("⚔️ Fight")
      .setStyle(ButtonStyle.Danger);

    const runButton = new ButtonBuilder()
      .setCustomId(`run:${creature.id}:${userId}`)
      .setLabel("🏃 Run")
      .setStyle(ButtonStyle.Secondary);

    // --- Embed ---
    const embed = new EmbedBuilder()
      .setTitle(`Prepare for Battle!`)
      .setDescription(
        `${creature.emoji} **${creature.name}** awaits your challenge!\n\n` +
          `**HP:** ${creature.maxHealth}\n**Attack:** ${creature.attack}\n\n` +
          `**Your HP:** ${user.health}/${user.maxHealth}\n\n` +
          `*Choose your gear carefully. Items are consumed after the fight!*`
      )
      .setColor("DarkRed");

    const weaponRow =
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        weaponSelect
      );
    const shieldRow =
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        shieldSelect
      );
    const buttonRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
      fightButton,
      runButton
    );

    await interaction.update({
      embeds: [embed],
      components: [weaponRow, shieldRow, buttonRow],
    });
  } catch (error) {
    console.error("Error in handlePrepareBattle:", error);
    await interaction.reply({
      content: "❌ Something went wrong while preparing for battle.",
      flags: MessageFlags.Ephemeral,
    });
  }
}
