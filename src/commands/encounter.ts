import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { creaturesData as creatures } from "../data/creatures.js";
import User, { type UserDocument } from "../models/user.js";

// Utility function to get the URL of an emoji by its Discord ID
function getEmojiUrl(emoji: string): string | null {
  const match = emoji.match(/<a?:\w+:(\d+)>/);
  return match ? `https://cdn.discordapp.com/emojis/${match[1]}.png` : null;
}

export default {
  data: new SlashCommandBuilder()
    .setName("encounter")
    .setDescription("Encounter a random creature!"),

  async execute(interaction: ChatInputCommandInteraction) {
    try {
      await interaction.deferReply();

      const userId = interaction.user.id;
      const user: UserDocument | null = await User.findOne({ userId });

      if (!user) {
        await interaction.editReply(
          "❌ You don't have a profile yet. Use `/help` to begin!",
        );
        return;
      }

      if (creatures.length === 0) {
        await interaction.editReply("❌ No creatures available right now.");
        return;
      }

      const creature = creatures[Math.floor(Math.random() * creatures.length)];
      if (!creature) {
        await interaction.editReply(
          "❌ Could not find a creature to encounter.",
        );
        return;
      }

      // --- Create Encounter Embed (without chances) ---
      const encounterEmbed = new EmbedBuilder()
        .setTitle(`A wild ${creature.name} appears!`)
        .setDescription(
          `${creature.emoji} **${creature.name}** emerges!\n\n` +
            `**HP:** ${creature.maxHealth}\n**Attack:** ${creature.attack}\n\n` +
            `**Your HP:** ${user.health}/${user.maxHealth}\n\n` +
            `*Will you face it in battle or try to befriend it?*`,
        )
        .setThumbnail(getEmojiUrl(creature.emoji) ?? null)
        .setColor("Red");

      // --- Stage 1: Action Buttons (Battle and Befriend only) ---
      const actionRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`prepare_battle:${creature.id}:${userId}`)
          .setLabel("⚔️ Battle")
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId(`befriend:${creature.id}:${userId}`)
          .setLabel("💖 Befriend")
          .setStyle(ButtonStyle.Success),
      );

      await interaction.editReply({
        embeds: [encounterEmbed],
        components: [actionRow],
      });
    } catch (err) {
      console.error("Encounter command error:", err);
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply(
          "❌ Something went wrong while starting your encounter.",
        );
      } else {
        await interaction.reply(
          "❌ Something went wrong while starting your encounter.",
        );
      }
    }
  },
};
