import {
  type ChatInputCommandInteraction,
  SectionBuilder,
  SlashCommandBuilder,
  ThumbnailBuilder,
} from "discord.js";
import { COLORS, card, text, v2Flags } from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("server")
  .setDescription("Display server info.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const guild = interaction.guild;
  if (!guild) {
    await interaction.reply("This command can only be used inside a server.");
    return;
  }

  const container = card(COLORS.primary);
  const icon = guild.iconURL();

  if (icon) {
    container.addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          text(
            `## ${guild.name}\n👥 **Members:** ${guild.memberCount}\n📅 **Created:** <t:${Math.floor(guild.createdTimestamp / 1000)}:R>`,
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder({ media: { url: icon } })),
    );
  } else {
    container.addTextDisplayComponents(
      text(
        `## ${guild.name}\n👥 **Members:** ${guild.memberCount}\n📅 **Created:** <t:${Math.floor(guild.createdTimestamp / 1000)}:R>`,
      ),
    );
  }

  await interaction.reply({ components: [container], flags: v2Flags() });
}
