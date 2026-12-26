import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { creaturesData } from "../data/creatures.js";
import { mapsData } from "../data/maps.js";
import { getOrCreateUser } from "../services/user.service.js";
import { encounterCooldowns } from "../utils/cooldown.js";
import {
  COLORS,
  RARITY_BADGE,
  capitalize,
  errorEmbed,
  progressBar,
} from "../utils/embeds.js";

const COOLDOWN_MS = 6_000;

export const data = new SlashCommandBuilder()
  .setName("encounter")
  .setDescription("Search for a wild creature to fight or befriend.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const remaining = encounterCooldowns.remainingMs(interaction.user.id);
  if (remaining > 0) {
    await interaction.reply({
      embeds: [
        errorEmbed(
          `Wait **${(remaining / 1000).toFixed(1)}s** before another encounter.`,
        ),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const user = await getOrCreateUser(interaction.user.id);
  if (user.health <= 0) {
    await interaction.reply({
      embeds: [
        errorEmbed(
          "You're knocked out at **0 HP**! Use `/rest` or `/use` to heal first.",
        ),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  // Only spawn creatures from maps the player has unlocked
  const unlockedMapIds = new Set(
    mapsData.filter((m) => user.level >= m.minLevel).map((m) => m.id),
  );
  const pool = creaturesData.filter((c) =>
    c.mapIds.some((id) => unlockedMapIds.has(id)),
  );
  const creature = pool[Math.floor(Math.random() * pool.length)];
  if (!creature) {
    await interaction.reply({
      embeds: [errorEmbed("No creatures available right now.")],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  encounterCooldowns.set(interaction.user.id, true, COOLDOWN_MS);

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`encounter:fight:${creature.id}:${interaction.user.id}`)
      .setLabel("Fight")
      .setEmoji("⚔️")
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId(`encounter:befriend:${creature.id}:${interaction.user.id}`)
      .setLabel("Befriend")
      .setEmoji("💖")
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`encounter:run:${creature.id}:${interaction.user.id}`)
      .setLabel("Run")
      .setEmoji("🏃")
      .setStyle(ButtonStyle.Secondary),
  );

  const embed = new EmbedBuilder()
    .setColor(COLORS.warning)
    .setTitle(
      `${RARITY_BADGE[creature.rarity]} A wild ${creature.name} appeared!`,
    )
    .setDescription(
      [
        `${creature.emoji} *${creature.description}*`,
        "",
        `**Tier:** ${capitalize(creature.rarity)}`,
        `**Creature:** ❤️ ${creature.maxHealth} HP • ⚔️ ${creature.attack} ATK • 🛡️ ${creature.defense} DEF`,
        `**Your HP:** ${progressBar(user.health, user.maxHealth)} \`${user.health}/${user.maxHealth}\``,
      ].join("\n"),
    );

  await interaction.reply({ embeds: [embed], components: [row] });
}
