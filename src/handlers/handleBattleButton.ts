import {
  ActionRowBuilder,
  ButtonBuilder,
  type ButtonInteraction,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";
import { creaturesData } from "../data/creatures.js";
import { getItemById } from "../helpers/items.js";
import User from "../models/user.js";

export async function handlePrepareBattle(interaction: ButtonInteraction) {
  try {
    const [action, creatureId, userId] = interaction.customId.split(":");

    if (action !== "prepare_battle") return;

    if (interaction.user.id !== userId) {
      await interaction.reply({
        content: "Nice try. These battle controls answer to someone else.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const user = await User.findOne({ userId });
    const creature = creaturesData.find((c) => c.id === creatureId);
    if (!user || !creature) {
      await interaction.reply({
        content: "I cannot find your profile or that creature. Impressive.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const equippedWeapon = user.equipment?.weapon
      ? getItemById(user.equipment.weapon)
      : undefined;
    const equippedShield = user.equipment?.shield
      ? getItemById(user.equipment.shield)
      : undefined;

    const fightButton = new ButtonBuilder()
      .setCustomId(`fight:${creature.id}:${userId}`)
      .setLabel("Fight")
      .setStyle(ButtonStyle.Danger);

    const runButton = new ButtonBuilder()
      .setCustomId(`run:${creature.id}:${userId}`)
      .setLabel("Run")
      .setStyle(ButtonStyle.Secondary);

    const embed = new EmbedBuilder()
      .setTitle("Battle Briefing")
      .setDescription(
        `${creature.emoji} **${creature.name}** is waiting. Probably impatiently.\n\n` +
          `**HP:** ${creature.maxHealth}\n**Attack:** ${creature.attack}\n\n` +
          `**Your HP:** ${user.health}/${user.maxHealth}\n` +
          `**Equipped Weapon:** ${equippedWeapon?.name ?? "None"}\n` +
          `**Equipped Shield:** ${equippedShield?.name ?? "None"}\n\n` +
          `Want a different loadout? Use \`/equip\` first, then pretend this was the plan.`,
      )
      .setColor("DarkRed");

    const buttonRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
      fightButton,
      runButton,
    );

    await interaction.update({
      embeds: [embed],
      components: [buttonRow],
    });
  } catch (error) {
    console.error("Error in handlePrepareBattle:", error);
    await interaction.reply({
      content: "The battle briefing broke. Give me a second and try again.",
      flags: MessageFlags.Ephemeral,
    });
  }
}
