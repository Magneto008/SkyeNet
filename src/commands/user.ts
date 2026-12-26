import {
  type ChatInputCommandInteraction,
  EmbedBuilder,
  type GuildMember,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { buildBar, clamp } from "../helpers/index.js";
import User from "../models/user.js";

export default {
  data: new SlashCommandBuilder()
    .setName("user")
    .setDescription("Displays your stats, inventory, and creatures!"),

  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.inGuild() || !interaction.member) {
      return interaction.reply({
        content: "⚠️ This command can only be used in a server.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const member = interaction.member as GuildMember;

    // Fetch or create user
    let user = await User.findOne({ userId: member.id });
    if (!user) {
      user = await User.create({ userId: member.id });
    }

    /* ----------------------------- stats ----------------------------- */

    const totalItems = user.items?.reduce((sum, i) => sum + i.quantity, 0) ?? 0;

    const totalCreatures =
      user.creatures?.reduce((sum, c) => sum + c.quantity, 0) ?? 0;

    const safeHealth = clamp(user.health, 0, user.maxHealth);
    const xpToNextLevel = user.level * 100;
    const safeXP = clamp(user.experience, 0, xpToNextLevel);

    const healthBar = buildBar(safeHealth, user.maxHealth, "🟩");

    const xpBar = buildBar(safeXP, xpToNextLevel, "🟦");

    /* ----------------------------- buffs ----------------------------- */

    const buffs: string[] = [];

    if (user.isLifeShieldActive()) buffs.push("🛡️ Life Shield");
    if (user.isDoubleXpActive()) buffs.push("⚡ Double XP");
    if (user.isLuckActive()) buffs.push("🍀 Luck");

    const activeBuffs = buffs.length ? buffs.join("\n") : "None";

    /* ----------------------------- embed ----------------------------- */

    const embed = new EmbedBuilder()
      .setColor(0x00ffff)
      .setTitle(`✨ ${member.displayName || interaction.user.username}'s Stats`)
      .setThumbnail(member.user.displayAvatarURL())
      .addFields(
        {
          name: "Wallet",
          value: `◇${user.wallet.toLocaleString()}`,
          inline: true,
        },
        { name: "Level", value: `${user.level}`, inline: true },
        {
          name: "XP",
          value: `${safeXP} / ${xpToNextLevel}`,
          inline: true,
        },
        {
          name: "Health",
          value: `${safeHealth} / ${user.maxHealth}\n${healthBar}`,
        },
        { name: "XP Progress", value: xpBar },
        { name: "Total Items", value: `${totalItems}`, inline: true },
        {
          name: "Total Creatures",
          value: `${totalCreatures}`,
          inline: true,
        },
        { name: "Active Buffs", value: activeBuffs },
      )
      .setTimestamp()
      .setFooter({
        text: `Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      });

    await interaction.reply({ embeds: [embed] });
  },
};
