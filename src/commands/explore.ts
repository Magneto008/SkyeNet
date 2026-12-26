import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { mapsData } from "../data/maps.js";
import { getOrCreateUser } from "../services/user.service.js";
import { COLORS, formatMora } from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("explore")
  .setDescription("Choose a map to explore for Mora, XP, and loot.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const user = await getOrCreateUser(interaction.user.id);

  const lines = mapsData.map((map) => {
    const locked =
      user.level < map.minLevel ? ` *(Requires Lv.${map.minLevel})*` : "";
    return `${map.emoji} **${map.name}**${locked}\n${map.description}\n└ ${formatMora(map.moraMin)}–${map.moraMax} • ${map.xpMin}–${map.xpMax} XP`;
  });

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    mapsData.map((map) =>
      new ButtonBuilder()
        .setCustomId(`explore:${map.id}:${interaction.user.id}`)
        .setLabel(map.name)
        .setEmoji(map.emoji)
        .setStyle(
          user.level >= map.minLevel
            ? ButtonStyle.Primary
            : ButtonStyle.Secondary,
        )
        .setDisabled(user.level < map.minLevel),
    ),
  );

  const embed = new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle("🗺️ Choose Your Expedition")
    .setDescription(lines.join("\n\n"))
    .setFooter({
      text: `Your Level: ${user.level} • HP: ${user.health}/${user.maxHealth}`,
    });

  await interaction.reply({ embeds: [embed], components: [row] });
}
