import {
  type ChatInputCommandInteraction,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import User from "../models/user.js";

export default {
  data: new SlashCommandBuilder()
    .setName("addmora")
    .setDescription("Add Mora to a user (Owner only)")
    .addUserOption((option) =>
      option.setName("user").setDescription("Select a user").setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName("amount")
        .setDescription("Amount of Mora to add")
        .setRequired(true)
        .setMinValue(1),
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    if (interaction.user.id !== process.env.DISCORD_OWNER_ID) {
      return interaction.reply({
        content: "❌ Only the bot owner can use this command.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const targetUser = interaction.options.getUser("user", true);
    const amount = interaction.options.getInteger("amount", true);

    let user = await User.findOne({ userId: targetUser.id });
    if (!user)
      user = await User.create({ userId: targetUser.id, wallet: 0, items: [] });

    user.wallet += amount;
    await user.save();

    await interaction.reply(
      `💰 ${targetUser} has received **◇${amount} Mora** from a developer! New balance: ◇${user.wallet}`,
    );
  },
};
