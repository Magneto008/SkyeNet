import {
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";

export default {
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Skye explains how this realm works (begrudgingly)."),

  async execute(interaction: ChatInputCommandInteraction) {
    const embed = new EmbedBuilder()
      .setColor(0x7fdbff)
      .setTitle("🧙‍♀️ Skye, Guardian of Pixel Grove")
      .setDescription(
        [
          "Ah. Another wanderer.",
          "",
          "This is **Pixel Grove** — a realm of risk, reward, and poor life choices.",
          "I am **Skye**. I keep the balance. I also keep score.",
        ].join("\n"),
      )
      .setThumbnail(interaction.client.user.displayAvatarURL())
      .addFields(
        {
          name: "🌲 Begin Your Journey",
          value:
            "Use **/explore** to venture into the Grove.\nFind **mora**, rare **items**, and things that *may* try to kill you.",
        },
        {
          name: "🎒 Your Progress",
          value:
            "Use **/user** to view your stats, inventory, creatures, and active buffs.\nIf something looks wrong — it’s probably your fault.",
        },
        {
          name: "⚠️ A Friendly Warning",
          value: "Death is real here.\nLuck is temporary.\nSkye is eternal.",
        },
      )
      .setFooter({
        text: "Type /explore when you’re ready. Or don’t. I’ll wait.",
      })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
