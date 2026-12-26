import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import {
  type ConsumableItem,
  type GameItem,
  type WeaponItem,
  itemsData,
} from "../data/items.js";

// Map rarity to embed color
const rarityColors: Record<GameItem["rarity"], number> = {
  uncommon: 0xaaaaaa,
  common: 0xaaaaaa,
  rare: 0x1e90ff,
  epic: 0xa020f0,
  legendary: 0xffd700,
};

// Helper to get emoji URL if it is a custom Discord emoji
function getEmojiUrl(emoji: string): string | null {
  const match = emoji.match(/<a?:\w+:(\d+)>/);
  if (match) return `https://cdn.discordapp.com/emojis/${match[1]}.png`;
  return null; // Returns null for unicode emojis
}

export default {
  data: new SlashCommandBuilder()
    .setName("item")
    .setDescription("Get detailed info about an item!")
    .addStringOption((option) =>
      option
        .setName("name")
        .setDescription("The name or ID of the item")
        .setRequired(true)
        .setAutocomplete(true),
    ),

  async autocomplete(interaction: AutocompleteInteraction) {
    const focusedValue = interaction.options.getFocused().toLowerCase();
    const filtered = itemsData
      .filter(
        (item: GameItem) =>
          item.name.toLowerCase().includes(focusedValue) ||
          item.id.toLowerCase().includes(focusedValue),
      )
      .slice(0, 25)
      .map((item: GameItem) => ({ name: item.name, value: item.name }));

    await interaction.respond(filtered);
  },

  async execute(interaction: ChatInputCommandInteraction) {
    const itemName = interaction.options.getString("name", true).toLowerCase();

    const item = itemsData.find(
      (i: GameItem) =>
        i.name.toLowerCase() === itemName || i.id.toLowerCase() === itemName,
    );

    if (!item) {
      await interaction.reply({
        content: `❌ Item not found: \`${itemName}\``,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle(`${item.emoji} ${item.name}`)
      .setDescription(item.description)
      .setColor(rarityColors[item.rarity] || 0x00ffff)
      .setFooter({
        text: `Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp();

    // Set thumbnail to item emoji (if custom)
    const emojiUrl = getEmojiUrl(item.emoji);
    if (emojiUrl) embed.setThumbnail(emojiUrl);

    // Add main fields
    embed.addFields(
      { name: "Type", value: item.type, inline: true },
      { name: "Rarity", value: item.rarity, inline: true },
      { name: "Value", value: item.value.toString(), inline: true },
    );

    // Add weapon stats
    if (item.type === "weapon") {
      const weapon = item as WeaponItem;
      const statsFields = Object.entries(weapon.stats).map(([key, value]) => ({
        name: key.charAt(0).toUpperCase() + key.slice(1),
        value: value?.toString() || "0",
        inline: true,
      }));
      embed.addFields(statsFields);
    }

    // Add consumable effect
    if (item.type === "consumable") {
      const consumable = item as ConsumableItem;

      let effectDescription = "";
      switch (consumable.effect.stat) {
        case "health":
          effectDescription = `Restores **${consumable.effect.amount} HP**`;
          break;
        case "life_shield":
          effectDescription = `Grants a temporary protective shield that prevents death during exploration for 10 minutes`;
          break;
        case "double_xp":
          effectDescription = `Doubles experience gained for 10 minutes`;
          break;
        case "luck":
          effectDescription = `Increases chance of finding rare items for 10 minutes`;
          break;
        default:
          effectDescription = `${consumable.effect.amount} ${consumable.effect.stat}`;
      }

      embed.addFields({
        name: "Effect",
        value: effectDescription,
        inline: true,
      });
    }

    await interaction.reply({ embeds: [embed] });
  },
};
