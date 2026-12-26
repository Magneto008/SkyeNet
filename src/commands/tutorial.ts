import {
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
} from "discord.js";
import { buildTutorialCard } from "../handlers/tutorial.handler.js";
import { getOrCreateUser } from "../services/user.service.js";
import { v2Flags } from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("tutorial")
  .setDescription(
    "Interactive beginner guide (+ claim a one-time starter gift!).",
  );

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const user = await getOrCreateUser(interaction.user.id);
  await interaction.reply({
    components: [
      buildTutorialCard(0, interaction.user.id, user.tutorialCompleted),
    ],
    flags: v2Flags(),
  });
}
