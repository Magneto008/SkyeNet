import {
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { getItemById } from "../data/items.js";
import { getOrCreateUser } from "../services/user.service.js";
import { COLORS, RARITY_BADGE } from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("inventory")
  .setDescription("View the items in your inventory.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const user = await getOrCreateUser(interaction.user.id);

  if (user.items.length === 0) {
    await interaction.reply("Your inventory is empty! Try `/explore` first.");
    return;
  }

  const lines = user.items.map((entry) => {
    const item = getItemById(entry.itemId);
    if (!item) return `• \`${entry.itemId}\` x${entry.quantity}`;
    const equippedTag =
      user.equipment.weapon === item.id || user.equipment.shield === item.id
        ? " *(Equipped)*"
        : "";
    return `${RARITY_BADGE[item.rarity]} ${item.emoji} **${item.name}** x${entry.quantity}${equippedTag}`;
  });

  const embed = new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(`🎒 ${interaction.user.username}'s Inventory`)
    .setDescription(lines.join("\n"))
    .setFooter({ text: `${user.items.length} unique item(s)` });

  await interaction.reply({ embeds: [embed] });
}
