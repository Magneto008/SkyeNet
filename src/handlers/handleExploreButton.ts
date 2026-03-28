import {
  ButtonInteraction,
  EmbedBuilder,
  AttachmentBuilder,
  MessageFlags,
} from "discord.js";
import User from "../models/user.js";
import { itemsData, GameItem } from "../data/items.js";
import { mapsData, MapData } from "../data/maps.js";
import { addExperience } from "../utils/levelSystem.js";

const cooldowns = new Map<string, number>();
const COOLDOWN_MS = 5_000;
const DEATH_CHANCE = 0.1;

export default async function handleButton(interaction: ButtonInteraction) {
  // ─────────────────────────────────────────────────────────────
  // Basic validation
  // ─────────────────────────────────────────────────────────────
  if (!interaction.customId) return;

  const parts = interaction.customId.split(":");
  if (parts.length !== 2) return;

  const [mapId, allowedUserId] = parts;

  if (interaction.user.id !== allowedUserId) {
    return interaction.reply({
      content: "❌ These buttons are not for you, adventurer.",
      flags: MessageFlags.Ephemeral,
    });
  }

  const map: MapData | undefined = mapsData.find((m) => m.id === mapId);
  if (!map) return;

  const userId = interaction.user.id;
  const now = Date.now();

  // ─────────────────────────────────────────────────────────────
  // Cooldown
  // ─────────────────────────────────────────────────────────────
  const cooldownKey = `${userId}_${map.id}`;
  const expiresAt = cooldowns.get(cooldownKey) ?? 0;

  if (now < expiresAt) {
    const remaining = ((expiresAt - now) / 1000).toFixed(1);
    return interaction.reply({
      content: `⏳ You're exhausted from **${map.name}**.\nTry again in **${remaining}s**.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  cooldowns.set(cooldownKey, now + COOLDOWN_MS);

  // Remove buttons (best effort)
  try {
    if (interaction.message) {
      await interaction.message.edit({ components: [] });
    }
  } catch (err) {
    console.warn("Failed to remove explore buttons:", err);
  }

  if (!interaction.deferred && !interaction.replied) {
    await interaction.deferReply();
  }

  // ─────────────────────────────────────────────────────────────
  // Load or create user
  // ─────────────────────────────────────────────────────────────
  let user = await User.findOne({ userId });
  if (!user) {
    user = await User.create({
      userId,
      wallet: 0,
      items: [],
      creatures: [],
      level: 1,
      experience: 0,
      health: 100,
      maxHealth: 100,
    });
  }

  const attachment = new AttachmentBuilder(map.banner);
  const description: string[] = [];

  // ─────────────────────────────────────────────────────────────
  // Death check
  // ─────────────────────────────────────────────────────────────
  const hasLifeShield = user.lifeShieldExpires > now;
  const died = Math.random() < DEATH_CHANCE && !hasLifeShield;

  if (died) {
    const moraLost = Math.min(
      user.wallet,
      Math.floor(Math.random() * 901) + 100
    );

    user.wallet -= moraLost;
    await user.save();

    const embed = new EmbedBuilder()
      .setTitle(`💀 ${map.name} — Exploration Failed`)
      .setColor(0xff3b3b)
      .setThumbnail(`attachment://${map.banner.split("/").pop()}`)
      .setDescription(
        [
          `**${interaction.user.username}** met a tragic end while exploring.`,
          `They escaped… barely.`,
          ``,
          `💸 Lost **◇${moraLost} Mora**`,
        ].join("\n")
      )
      .setFooter({
        text: `Wallet: ◇${user.wallet}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp();

    return interaction.editReply({
      embeds: [embed],
      files: [attachment],
    });
  }

  // ─────────────────────────────────────────────────────────────
  // Mora reward
  // ─────────────────────────────────────────────────────────────
  const earnedMora =
    Math.floor(Math.random() * (map.moraMax - map.moraMin + 1)) + map.moraMin;

  user.wallet += earnedMora;

  // ─────────────────────────────────────────────────────────────
  // Item drops
  // ─────────────────────────────────────────────────────────────
  let foundItem: GameItem | null | undefined = null;

  const luckMultiplier = user.luckExpires > now ? 1.5 : 1;

  if (Math.random() * 100 < map.itemDropPercent * luckMultiplier) {
    const pool = (map.possibleItems ?? itemsData).filter((item) => {
      const rarityChance = map.rarityChances?.[item.rarity] ?? 0;

      return (
        item.dropChance > 0 &&
        Math.random() * 100 <= rarityChance &&
        Math.random() * 100 <= item.dropChance
      );
    });

    const fallbackPool = (map.possibleItems ?? itemsData).filter(
      (item) => item.dropChance > 0
    );

    const finalPool = pool.length ? pool : fallbackPool;

    if (finalPool.length) {
      const item = finalPool[Math.floor(Math.random() * finalPool.length)];

      if (!item) return; // safety guard (TS loves this)

      foundItem = item;

      const existing = user.items.find((i) => i.itemId === item.id);

      if (existing) existing.quantity += 1;
      else user.items.push({ itemId: item.id, quantity: 1 });
    }
  }

  // ─────────────────────────────────────────────────────────────
  // XP
  // ─────────────────────────────────────────────────────────────
  let xpGained = Math.floor(Math.random() * 10) + 20;
  if (user.doubleXpExpires > now) xpGained *= 2;

  const { leveledUp, newLevel } = await addExperience(userId, xpGained);

  await user.save();

  // ─────────────────────────────────────────────────────────────
  // Result embed
  // ─────────────────────────────────────────────────────────────
  description.push(
    `🗺️ **${interaction.user.username}** explored **${map.name}**.`,
    `💰 Earned **◇${earnedMora} Mora**`,
    `✨ Gained **+${xpGained} XP**`
  );

  if (foundItem) {
    description.push(`🎁 Found ${foundItem.emoji} **${foundItem.name}**`);
  }

  const embed = new EmbedBuilder()
    .setTitle(`🌲 Exploration Complete`)
    .setColor(0x00e5ff)
    .setThumbnail(`attachment://${map.banner.split("/").pop()}`)
    .setDescription(description.join("\n"))
    .setFooter({
      text: `Wallet: ◇${user.wallet}`,
      iconURL: interaction.user.displayAvatarURL(),
    })
    .setTimestamp();

  await interaction.editReply({
    embeds: [embed],
    files: [attachment],
  });

  // ─────────────────────────────────────────────────────────────
  // Level-up DM
  // ─────────────────────────────────────────────────────────────
  if (leveledUp) {
    try {
      await interaction.user.send({
        embeds: [
          new EmbedBuilder()
            .setTitle("🎉 Level Up!")
            .setColor(0x00ff99)
            .setThumbnail(interaction.user.displayAvatarURL())
            .setDescription(
              `You reached **Level ${newLevel}**!\nKeep pushing your luck in the Grove.`
            )
            .addFields({
              name: "❤️ Max Health",
              value: `${user.maxHealth} HP`,
              inline: true,
            })
            .setTimestamp(),
        ],
      });
    } catch {
      // User has DMs closed – skill issue
    }
  }
}
