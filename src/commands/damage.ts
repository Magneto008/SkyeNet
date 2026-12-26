import {
  type ChatInputCommandInteraction,
  EmbedBuilder,
  type GuildMember,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";
import User from "../models/user.js";

export const data = new SlashCommandBuilder()
  .setName("damage")
  .setDescription("Reduce a user's health (Developer only)")
  .addUserOption((option) =>
    option
      .setName("target")
      .setDescription("Select the user to damage")
      .setRequired(true),
  )
  .addIntegerOption((option) =>
    option
      .setName("amount")
      .setDescription("Amount of damage to deal")
      .setRequired(true),
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator); // Optional: restrict to admin

export async function execute(interaction: ChatInputCommandInteraction) {
  const devId = process.env.DISCORD_OWNER_ID;
  if (interaction.user.id !== devId) {
    await interaction.reply({
      content: "❌ Only the developer can use this.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const targetMember = interaction.options.getMember("target") as GuildMember;
  const damageAmount = interaction.options.getInteger("amount", true);

  // Fetch user from DB
  let user = await User.findOne({ userId: targetMember.id });
  if (!user) {
    user = await User.create({
      userId: targetMember.id,
      wallet: 0,
      items: [],
      creatures: [],
      level: 1,
      experience: 0,
      health: 100,
      maxHealth: 100,
    });
  }

  // Apply damage
  user.health = Math.max(0, user.health - damageAmount);
  await user.save();

  const embed = new EmbedBuilder()
    .setTitle(`💥 Damage Applied`)
    .setDescription(
      `**${targetMember.user.username}** took **${damageAmount} damage**!\n` +
        `Current Health: **${user.health}/${user.maxHealth}**`,
    )
    .setColor(0xff5555)
    .setThumbnail(targetMember.user.displayAvatarURL())
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
