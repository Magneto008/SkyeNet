import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { creaturesData, getCreatureById } from "../data/creatures.js";
import { getOrCreateUser } from "../services/user.service.js";
import {
  COLORS,
  RARITY_BADGE,
  errorEmbed,
  successEmbed,
} from "../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("companions")
  .setDescription(
    "View your befriended creatures or set your active companion.",
  )
  .addStringOption((opt) =>
    opt
      .setName("equip")
      .setDescription("Set a companion active for its passive bonus")
      .setAutocomplete(true),
  );

export async function autocomplete(
  interaction: AutocompleteInteraction,
): Promise<void> {
  const query = interaction.options.getFocused().toLowerCase();
  const options = creaturesData
    .filter((c) => c.name.toLowerCase().includes(query))
    .slice(0, 25)
    .map((c) => ({ name: `${c.emoji} ${c.name}`, value: c.id }));
  await interaction.respond(options);
}

function formatBonus(id: string): string {
  const c = getCreatureById(id);
  if (!c) return "";
  const parts: string[] = [];
  if (c.companionBonus.attack) parts.push(`+${c.companionBonus.attack} ATK`);
  if (c.companionBonus.defense) parts.push(`+${c.companionBonus.defense} DEF`);
  if (c.companionBonus.luck) parts.push(`+${c.companionBonus.luck} LCK`);
  if (c.companionBonus.moraPercent)
    parts.push(`+${c.companionBonus.moraPercent}% Mora`);
  return parts.join(", ");
}

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const user = await getOrCreateUser(interaction.user.id);
  const equipId = interaction.options.getString("equip");

  if (equipId) {
    const owned = user.creatures.find((c) => c.creatureId === equipId);
    const creature = getCreatureById(equipId);
    if (!owned || !creature) {
      await interaction.reply({
        embeds: [errorEmbed("You haven't befriended that creature yet!")],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    user.activeCompanion = creature.id;
    await user.save();

    await interaction.reply({
      embeds: [
        successEmbed(
          "🐾 Active Companion Set!",
          `${creature.emoji} **${creature.name}** is now following you!\nBonus: **${formatBonus(creature.id)}**`,
        ),
      ],
    });
    return;
  }

  if (user.creatures.length === 0) {
    await interaction.reply(
      "You don't have any companions yet! Try `/encounter` and click **Befriend**.",
    );
    return;
  }

  const lines = user.creatures.map((entry) => {
    const c = getCreatureById(entry.creatureId);
    if (!c) return `• \`${entry.creatureId}\` x${entry.quantity}`;
    const active = user.activeCompanion === c.id ? " ⭐ *(Active)*" : "";
    return `${RARITY_BADGE[c.rarity]} ${c.emoji} **${c.name}** x${entry.quantity}${active}\n└ Bonus: *${formatBonus(c.id)}*`;
  });

  const embed = new EmbedBuilder()
    .setColor(COLORS.purple)
    .setTitle(`🐾 ${interaction.user.username}'s Companions`)
    .setDescription(lines.join("\n"))
    .setFooter({ text: "Use /companions equip:<name> to activate a bonus" });

  await interaction.reply({ embeds: [embed] });
}
