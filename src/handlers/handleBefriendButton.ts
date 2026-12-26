import { type ButtonInteraction, EmbedBuilder, MessageFlags } from "discord.js";
import { creaturesData } from "../data/creatures.js";
import { itemsData } from "../data/items.js";
import User from "../models/user.js";

export async function handleBefriendButton(interaction: ButtonInteraction) {
  try {
    const [action, creatureId, userId] = interaction.customId.split(":");
    if (action !== "befriend") return;

    if (interaction.user.id !== userId) {
      await interaction.reply({
        content: "❌ This button isn't for you!",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // ✅ Acknowledge immediately to prevent timeout
    await interaction.deferUpdate();

    // --- Load user and creature ---
    const user = await User.findOne({ userId });
    const creature = creaturesData.find((c) => c.id === creatureId);

    if (!user || !creature) {
      await interaction.editReply({
        content: "❌ Could not find creature or user data.",
      });
      return;
    }

    // ===============================
    // 📊 Base chance and item effects
    // ===============================

    const baseChance = 0.25; // 25% default base chance
    let itemBonus = 0;

    // Example: items that improve befriending chance
    const charmItems = ["friendship_charm", "golden_apple", "soft_toy"];

    for (const invItem of user.items) {
      const itemDef = itemsData.find((i) => i.id === invItem.itemId);
      if (!itemDef) continue;

      // Give a flat +10% per charm-type item owned
      if (charmItems.includes(itemDef.id)) {
        itemBonus += 0.1 * invItem.quantity;
      }
    }

    // Buff effect: active luck buff increases success chance
    const buffBonus = user.isLuckActive() ? 0.15 : 0;

    const totalChance = Math.min(baseChance + itemBonus + buffBonus, 0.95);
    const success = Math.random() < totalChance;

    // =================================
    // 💖 Success: Add creature to user
    // =================================
    if (success) {
      const existing = user.creatures.find((c) => c.creatureId === creature.id);

      if (existing) {
        existing.quantity += 1;
      } else {
        user.creatures.push({ creatureId: creature.id, quantity: 1 });
      }

      await user.save();

      const embed = new EmbedBuilder()
        .setTitle(`💖 ${creature.name} has befriended you!`)
        .setDescription(
          `${creature.emoji} **${creature.name}** is now part of your collection!\n\n` +
            `You can view your creatures with \`/companions\`.\n` +
            `**Success Chance:** ${(totalChance * 100).toFixed(1)}%`,
        )
        .setColor("Green");

      await interaction.editReply({
        embeds: [embed],
        components: [],
      });
    } else {
      // ================================
      // 💔 Failure: Creature runs away
      // ================================
      const failTexts = [
        `${creature.emoji} seems unsure and slowly walks away...`,
        `${creature.emoji} looks frightened and flees into the forest!`,
        `${creature.emoji} tilts its head, uninterested, and vanishes.`,
      ];
      const failText = failTexts[Math.floor(Math.random() * failTexts.length)];

      const embed = new EmbedBuilder()
        .setTitle(`💔 ${creature.name} refused your friendship`)
        .setDescription(
          `${failText}\n\n` +
            `**Chance to succeed was:** ${(totalChance * 100).toFixed(1)}%`,
        )
        .setColor("DarkGrey");

      await interaction.editReply({
        embeds: [embed],
        components: [],
      });
    }
  } catch (error) {
    console.error("Error in handleBefriendButton:", error);
    try {
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply({
          content:
            "❌ Something went wrong while trying to befriend the creature.",
        });
      } else {
        await interaction.reply({
          content:
            "❌ Something went wrong while trying to befriend the creature.",
          flags: MessageFlags.Ephemeral,
        });
      }
    } catch (err) {
      console.error("Secondary error while replying:", err);
    }
  }
}
