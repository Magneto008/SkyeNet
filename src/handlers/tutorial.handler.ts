import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ContainerBuilder,
  type MessageComponentInteraction,
} from "discord.js";
import { getItemById } from "../data/items.js";
import { addItemToUser, getOrCreateUser } from "../services/user.service.js";
import {
  COLORS,
  card,
  divider,
  errorCard,
  formatMora,
  successCard,
  text,
  v2Flags,
} from "../utils/embeds.js";
import { isOwnerOfComponent } from "./router.js";

const STARTER_MORA = 150;

const STEPS: { title: string; body: string }[] = [
  {
    title: "1️⃣ Welcome to Pixel Grove!",
    body: [
      "SkyeNet is a bite-sized RPG you play right inside Discord.",
      "",
      "**Your core loop:**",
      "• Explore maps for Mora, XP, and rare loot",
      "• Battle or befriend wild creatures",
      "• Craft stronger gear and climb the leaderboard",
      "",
      "Start by checking your stats with `/profile` and grabbing your daily bonus with `/daily`.",
    ].join("\n"),
  },
  {
    title: "2️⃣ Exploring Maps",
    body: [
      "Run `/explore` to choose from **3 level-gated maps**:",
      "• 🌲 **Pixel Forest** *(Lv.1)* — Safe early Mora & starter drops",
      "• 💎 **Crystal Caves** *(Lv.3)* — Better loot, iron & arcane crystals",
      "• 🌋 **Ashen Caldera** *(Lv.5)* — High-tier shards, gear & legends",
      "",
      "Watch out for ambushes! A **Ward of Life** protects your Mora and prevents knock-outs in both `/explore` and `/encounter`.",
    ].join("\n"),
  },
  {
    title: "3️⃣ Encounters & Companions",
    body: [
      "Run `/encounter` to meet a wild creature from your unlocked maps:",
      "• ⚔️ **Fight** — Turn-based combat using your ATK, DEF, crit & block",
      "• 💖 **Befriend** — Auto-uses your best charm for a higher chance",
      "• 🏃 **Run** — Try to escape if a fight looks rough",
      "",
      "Befriended creatures give **passive bonuses**! Activate one with `/companions equip:<name>`.",
    ].join("\n"),
  },
  {
    title: "4️⃣ Gear, Crafting & Economy",
    body: [
      "• `/craft` — Forge swords, shields, ingots & charms from loot",
      "• `/equip` — Equip a weapon or shield for battle stats",
      "• `/use` — Drink healing potions or activate XP/Luck/Ward buffs",
      "• `/vendor` — Buy from the hourly rotating shop",
      "• `/sell` — Turn spare items into Mora",
      "• `/rest` — Restore HP back to full (free if knocked out!)",
    ].join("\n"),
  },
  {
    title: "5️⃣ Ready for Adventure!",
    body: [
      "You've finished the Pixel Grove tutorial!",
      "",
      "Claim your **one-time Starter Gift** below:",
      `• **${formatMora(STARTER_MORA)}**`,
      `• ${getItemById("health_potion")?.emoji ?? "🧪"} **1× Health Potion**`,
      `• ${getItemById("berry_treat")?.emoji ?? "🍓"} **1× Sweet Berry Treat**`,
    ].join("\n"),
  },
];

export function buildTutorialCard(
  stepIndex: number,
  userId: string,
  claimed: boolean,
): ContainerBuilder {
  const safeIndex = Math.max(0, Math.min(STEPS.length - 1, stepIndex));
  const step = STEPS[safeIndex] ?? STEPS[0]!;
  const isFirst = safeIndex === 0;
  const isLast = safeIndex === STEPS.length - 1;

  const buttons = [
    new ButtonBuilder()
      .setCustomId(`tutorial:page:${safeIndex - 1}:${userId}`)
      .setLabel("Back")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(isFirst),
  ];

  if (isLast) {
    buttons.push(
      new ButtonBuilder()
        .setCustomId(`tutorial:claim:${userId}`)
        .setLabel(claimed ? "Starter Gift Claimed" : "Claim Starter Gift")
        .setEmoji("🎁")
        .setStyle(ButtonStyle.Success)
        .setDisabled(claimed),
    );
  } else {
    buttons.push(
      new ButtonBuilder()
        .setCustomId(`tutorial:page:${safeIndex + 1}:${userId}`)
        .setLabel("Next")
        .setStyle(ButtonStyle.Primary),
    );
  }

  return card(isLast ? COLORS.gold : COLORS.primary)
    .addTextDisplayComponents(
      text(`## ${step.title}\n-# Step ${safeIndex + 1} of ${STEPS.length}`),
    )
    .addSeparatorComponents(divider())
    .addTextDisplayComponents(text(step.body))
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(buttons),
    );
}

export async function handleTutorialComponent(
  interaction: MessageComponentInteraction,
): Promise<void> {
  if (!interaction.isButton()) return;

  const parts = interaction.customId.split(":");
  const action = parts[1];
  const ownerId = parts[parts.length - 1];

  if (!isOwnerOfComponent(interaction, ownerId)) {
    await interaction.reply({
      components: [errorCard("Start your own guide with `/tutorial`.")],
      flags: v2Flags(true),
    });
    return;
  }

  const user = await getOrCreateUser(interaction.user.id);

  if (action === "page") {
    const nextIndex = Number.parseInt(parts[2] ?? "0", 10) || 0;
    await interaction.update({
      components: [
        buildTutorialCard(
          nextIndex,
          interaction.user.id,
          user.tutorialCompleted,
        ),
      ],
    });
    return;
  }

  if (action === "claim") {
    if (user.tutorialCompleted) {
      await interaction.reply({
        components: [errorCard("You already claimed your starter gift!")],
        flags: v2Flags(true),
      });
      return;
    }

    user.tutorialCompleted = true;
    user.wallet += STARTER_MORA;
    addItemToUser(user, "health_potion", 1);
    addItemToUser(user, "berry_treat", 1);
    await user.save();

    await interaction.update({
      components: [
        buildTutorialCard(STEPS.length - 1, interaction.user.id, true),
      ],
    });
    await interaction.followUp({
      components: [
        successCard(
          "🎁 Starter Gift Claimed!",
          `You received **${formatMora(STARTER_MORA)}**, **1× Health Potion**, and **1× Sweet Berry Treat**!\nTry \`/explore\` to start your first expedition.`,
        ),
      ],
      flags: v2Flags(true),
    });
  }
}
