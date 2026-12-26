// src/commands/creature.ts
import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { type Creature, creaturesData } from "../data/creatures.js";
import User from "../models/user.js";

// Map rarity to embed color
const rarityColors: Record<Creature["rarity"], number> = {
  common: 0xaaaaaa,
  rare: 0x1e90ff,
  epic: 0xa020f0,
  legendary: 0xffd700,
};

// Helper to get emoji URL if it is a custom Discord emoji
function getEmojiUrl(emoji: string): string | null {
  const match = emoji.match(/<a?:\w+:(\d+)>/);
  if (match) return `https://cdn.discordapp.com/emojis/${match[1]}.png`;
  return null;
}

export default {
  data: new SlashCommandBuilder()
    .setName("creature")
    .setDescription("Get detailed info about a creature!")
    .addStringOption((option) =>
      option
        .setName("name")
        .setDescription("The name or ID of the creature")
        .setRequired(true)
        .setAutocomplete(true),
    ),

  async autocomplete(interaction: AutocompleteInteraction) {
    const focusedValue = interaction.options.getFocused().toLowerCase();
    const filtered = creaturesData
      .filter(
        (creature) =>
          creature.name.toLowerCase().includes(focusedValue) ||
          creature.id.toLowerCase().includes(focusedValue),
      )
      .slice(0, 25)
      .map((creature) => ({ name: creature.name, value: creature.id }));

    await interaction.respond(filtered);
  },

  async execute(interaction: ChatInputCommandInteraction) {
    const creatureId = interaction.options.getString("name", true);
    const creature = creaturesData.find((c) => c.id === creatureId);

    if (!creature) {
      await interaction.reply({
        content: `❌ Creature not found: \`${creatureId}\``,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Fetch user to get owned creatures
    const userId = interaction.user.id;
    const user = await User.findOne({ userId });
    const ownedCreature = user?.creatures.find(
      (c) => c.creatureId === creature.id,
    );
    const quantity = ownedCreature?.quantity ?? 0;

    const embed = new EmbedBuilder()
      .setTitle(`${creature.emoji} ${creature.name}`)
      .setDescription(creature.description)
      .setColor(rarityColors[creature.rarity] || 0x00ffff)
      .setFooter({
        text: `Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp()
      .addFields(
        {
          name: "Max Health",
          value: creature.maxHealth.toString(),
          inline: true,
        },
        { name: "Attack", value: creature.attack.toString(), inline: true },
        { name: "Rarity", value: creature.rarity, inline: true },
        { name: "Owned", value: quantity.toString(), inline: true },
      );

    // Set custom emoji as thumbnail
    const emojiUrl = getEmojiUrl(creature.emoji);
    if (emojiUrl) embed.setThumbnail(emojiUrl);

    await interaction.reply({ embeds: [embed] });
  },
};
