import {
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  SectionBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { mapsData } from "../data/maps.js";
import { getOrCreateUser } from "../services/user.service.js";
import {
  COLORS,
  card,
  divider,
  formatMora,
  text,
  v2Flags,
} from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("explore")
  .setDescription("Choose a map to explore for Mora, XP, and loot.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const user = await getOrCreateUser(interaction.user.id);

  const container = card(COLORS.primary).addTextDisplayComponents(
    text(
      `## 🗺️ Choose Your Expedition\nLv.${user.level} • HP \`${user.health}/${user.maxHealth}\` • ${formatMora(user.wallet)}`,
    ),
  );

  for (const map of mapsData) {
    const unlocked = user.level >= map.minLevel;
    const lockedTag = unlocked ? "" : ` *(Requires Lv.${map.minLevel})*`;

    container.addSeparatorComponents(divider());
    container.addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          text(
            `**${map.emoji} ${map.name}**${lockedTag}\n${map.description}\n-# ${formatMora(map.moraMin)}–${map.moraMax} • ${map.xpMin}–${map.xpMax} XP`,
          ),
        )
        .setButtonAccessory(
          new ButtonBuilder()
            .setCustomId(`explore:${map.id}:${interaction.user.id}`)
            .setLabel(unlocked ? "Explore" : `Lv.${map.minLevel}`)
            .setEmoji(unlocked ? map.emoji : "🔒")
            .setStyle(unlocked ? ButtonStyle.Primary : ButtonStyle.Secondary)
            .setDisabled(!unlocked),
        ),
    );
  }

  await interaction.reply({
    components: [container],
    flags: v2Flags(),
  });
}
