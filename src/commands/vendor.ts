import {
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
} from "discord.js";
import { buildVendorPayload } from "../handlers/vendor.handler.js";
import { getOrCreateUser } from "../services/user.service.js";
import { getVendor } from "../services/vendor.service.js";

export const data = new SlashCommandBuilder()
  .setName("vendor")
  .setDescription("Browse the wandering vendor's hourly rotating stock.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const [vendor, user] = await Promise.all([
    getVendor(),
    getOrCreateUser(interaction.user.id),
  ]);

  await interaction.reply(
    buildVendorPayload(vendor, interaction.user.id, user.wallet),
  );
}
