import {
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import User from "../models/user.js";

export default {
  data: new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("See the top users with the highest Mora balance!"),

  async execute(interaction: ChatInputCommandInteraction) {
    // Fetch top 10 users by wallet
    const topUsers = await User.find().sort({ wallet: -1 }).limit(10).lean();

    if (!topUsers || topUsers.length === 0) {
      return interaction.reply("No users found in the database yet!");
    }

    const moraEmoji = "<:Mora:1425096649671180359>"; // Replace with your emoji

    const description = await Promise.all(
      topUsers.map(async (user, index) => {
        try {
          const discordUser = await interaction.client.users.fetch(user.userId);
          return `**#${index + 1}** - ${discordUser.username}: ◇${user.wallet}`;
        } catch {
          return `**#${index + 1}** - Unknown User: ◇${user.wallet}`;
        }
      }),
    );

    const embed = new EmbedBuilder()
      .setTitle(`${moraEmoji} Mora Leaderboard`)
      .setColor(0xffd700)
      .setDescription(description.join("\n"))
      .setFooter({ text: "Top Mora holders in the server!" })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
