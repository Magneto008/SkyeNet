import {
  SlashCommandBuilder,
  CommandInteraction,
  GuildMember,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";
import User from "../models/user.js";

export default {
  data: new SlashCommandBuilder()
    .setName("user")
    .setDescription("Displays your stats, inventory, and creatures!"),

  async execute(interaction: CommandInteraction) {
    if (!interaction.inGuild() || !interaction.member) {
      await interaction.reply({
        content: "⚠️ This command can only be used in a server.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const member = interaction.member as GuildMember;

    // Fetch or create user
    let user = await User.findOne({ userId: member.id });
    if (!user) {
      user = await User.create({ userId: member.id });
    }

    // --- Safe Stats ---
    const totalItems = user.items?.reduce((sum, i) => sum + i.quantity, 0) || 0;
    const totalCreatures =
      user.creatures?.reduce((sum, c) => sum + c.quantity, 0) || 0;

    const safeHealth = Math.min(Math.max(user.health, 0), user.maxHealth);
    const xpToNextLevel = user.level * 100;
    const safeXP = Math.min(Math.max(user.experience, 0), xpToNextLevel);

    // --- Health Bar ---
    const segments = 10;
    const healthRatio = safeHealth / user.maxHealth;
    const filledHealth = Math.round(healthRatio * segments);
    const emptyHealth = Math.max(segments - filledHealth, 0);
    const healthBar = "🟩".repeat(filledHealth) + "⬛".repeat(emptyHealth);

    // --- XP Bar ---
    const xpRatio = safeXP / xpToNextLevel;
    const filledXP = Math.round(xpRatio * segments);
    const emptyXP = Math.max(segments - filledXP, 0);
    const xpBar = "🟦".repeat(filledXP) + "⬛".repeat(emptyXP);

    // --- Buffs Display ---
    const buffs: string[] = [];
    if (user.isLifeShieldActive()) buffs.push("🛡️ Life Shield");
    if (user.isDoubleXpActive()) buffs.push("⚡ Double XP");
    if (user.isLuckActive()) buffs.push("🍀 Luck");
    const activeBuffs = buffs.length > 0 ? buffs.join("\n") : "None";

    // --- Build Embed ---
    const embed = new EmbedBuilder()
      .setColor(0x00ffff)
      .setTitle(`✨ ${member.displayName || interaction.user.username}'s Stats`)
      .setThumbnail(member.user.displayAvatarURL())
      .addFields(
        { name: "Wallet", value: `◇${user.wallet}`, inline: true },
        { name: "Level", value: `${user.level}`, inline: true },
        {
          name: "XP",
          value: `${user.experience} / ${xpToNextLevel}`,
          inline: true,
        },
        {
          name: "Health",
          value: `${safeHealth} / ${user.maxHealth}\n${healthBar}`,
          inline: false,
        },
        { name: "XP Progress", value: xpBar, inline: false },
        { name: "Total Items", value: `${totalItems}`, inline: true },
        { name: "Total Creatures", value: `${totalCreatures}`, inline: true },
        { name: "Active Buffs", value: activeBuffs, inline: false }
      )
      .setTimestamp()
      .setFooter({
        text: `Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      });

    await interaction.reply({ embeds: [embed] });
  },
};
