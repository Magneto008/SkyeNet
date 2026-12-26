import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
} from "discord.js";
import { creaturesData, getCreatureById } from "../data/creatures.js";
import { getOrCreateUser } from "../services/user.service.js";
import {
  COLORS,
  RARITY_BADGE,
  card,
  divider,
  errorCard,
  successCard,
  text,
  v2Flags,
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
        components: [errorCard("You haven't befriended that creature yet!")],
        flags: v2Flags(true),
      });
      return;
    }

    user.activeCompanion = creature.id;
    await user.save();

    await interaction.reply({
      components: [
        successCard(
          "🐾 Active Companion Set!",
          `${creature.emoji} **${creature.name}** is now following you!\nBonus: **${formatBonus(creature.id)}**`,
        ),
      ],
      flags: v2Flags(),
    });
    return;
  }

  if (user.creatures.length === 0) {
    await interaction.reply({
      components: [
        card(COLORS.neutral).addTextDisplayComponents(
          text(
            "You don't have any companions yet! Try `/encounter` and click **Befriend**.",
          ),
        ),
      ],
      flags: v2Flags(),
    });
    return;
  }

  const lines = user.creatures.map((entry) => {
    const c = getCreatureById(entry.creatureId);
    if (!c) return `• \`${entry.creatureId}\` x${entry.quantity}`;
    const active = user.activeCompanion === c.id ? " ⭐ *(Active)*" : "";
    return `${RARITY_BADGE[c.rarity]} ${c.emoji} **${c.name}** x${entry.quantity}${active}\n└ Bonus: *${formatBonus(c.id)}*`;
  });

  const container = card(COLORS.purple)
    .addTextDisplayComponents(
      text(`## 🐾 ${interaction.user.username}'s Companions`),
    )
    .addSeparatorComponents(divider())
    .addTextDisplayComponents(
      text(
        [...lines, "-# Use /companions equip:<name> to activate a bonus"].join(
          "\n",
        ),
      ),
    );

  await interaction.reply({ components: [container], flags: v2Flags() });
}
