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

export default async function handleButton(interaction: ButtonInteraction) {
  const [mapId, allowedUserId] = interaction.customId.split(":");

  if (interaction.user.id !== allowedUserId) {
    await interaction.reply({
      content: "❌ You cannot click someone else's explore buttons!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const map: MapData | undefined = mapsData.find((m) => m.id === mapId);
  if (!map) return;

  const userId = interaction.user.id;
  const now = Date.now();
  const cooldownAmount = 5000;
  const expirationTime = cooldowns.get(`${userId}_${map.id}`) || 0;

  if (now < expirationTime) {
    const remaining = ((expirationTime - now) / 1000).toFixed(1);
    await interaction.reply({
      content: `⏳ You are tired from exploring ${map.name}! Try again in ${remaining}s.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  cooldowns.set(`${userId}_${map.id}`, now + cooldownAmount);

  try {
    if (interaction.message) await interaction.message.edit({ components: [] });
  } catch (err) {
    console.error("Could not remove buttons:", err);
  }

  if (!interaction.deferred) await interaction.deferReply();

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
  const descriptionLines: string[] = [];

  // --- Death chance (consider life shield from DB) ---
  const lifeShieldActive = user.lifeShieldExpires > now;
  const died = Math.random() < 0.1 && !lifeShieldActive;

  if (died) {
    const moraLost = Math.min(
      user.wallet,
      Math.floor(Math.random() * (1000 - 500 + 1) + 100)
    );
    user.wallet -= moraLost;
    await user.save();

    descriptionLines.push(
      `💀 **${interaction.user.username}** ventured into **${map.name}** but met a tragic fate!`,
      `They lost **◇${moraLost} Mora** escaping danger...`
    );

    const embed = new EmbedBuilder()
      .setTitle(`💀 ${map.name} - Exploration Failed`)
      .setColor(0xff0000)
      .setThumbnail(`attachment://${map.banner.split("/").pop()}`)
      .setDescription(descriptionLines.join("\n"))
      .setFooter({
        text: `Wallet: ◇${user.wallet}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp();

    await interaction.editReply({ embeds: [embed], files: [attachment] });
    return;
  }

  // --- Rewards ---
  const earnedMora =
    Math.floor(Math.random() * (map.moraMax - map.moraMin + 1)) + map.moraMin;
  user.wallet += earnedMora;

  // --- Item drops (books count as consumables) ---
  let foundItem: GameItem | null = null;
  const luckMultiplier = user.luckExpires > now ? 1.5 : 1;

  if (Math.random() * 100 < map.itemDropPercent * luckMultiplier) {
    // Filter possible items by rarity chance and dropChance > 0
    let possibleItems: GameItem[] = (map.possibleItems || itemsData).filter(
      (item) => {
        const rarityChance =
          map.rarityChances[item.rarity as keyof typeof map.rarityChances] || 0;
        return (
          rarityChance >= Math.random() * 100 &&
          item.dropChance > 0 &&
          item.dropChance >= Math.random() * 100
        );
      }
    );

    // Fallback: If no items passed the filter, pick from all with dropChance > 0
    if (!possibleItems.length)
      possibleItems = (map.possibleItems || itemsData).filter(
        (item) => item.dropChance > 0
      );

    if (possibleItems.length) {
      const item =
        possibleItems[Math.floor(Math.random() * possibleItems.length)];
      if (item) {
        foundItem = item;
        const existing = user.items.find((i) => i.itemId === item.id);
        if (existing) existing.quantity += 1;
        else user.items.push({ itemId: item.id, quantity: 1 });
      }
    }
  }

  // --- XP reward ---
  let xpGained = Math.floor(Math.random() * 10) + 20;
  if (user.doubleXpExpires > now) xpGained *= 2;

  const { leveledUp, newLevel } = await addExperience(userId, xpGained);
  await user.save();

  descriptionLines.push(
    `🗺️ **${interaction.user.username}** explored **${map.name}** successfully!`,
    `They earned **◇${earnedMora} Mora** and **+${xpGained} XP**.`
  );
  if (foundItem)
    descriptionLines.push(
      `They also found: ${foundItem.emoji} **${foundItem.name}**!`
    );

  const embed = new EmbedBuilder()
    .setTitle(`🌲 Exploration Complete: ${map.name}`)
    .setColor(0x00ffff)
    .setThumbnail(`attachment://${map.banner.split("/").pop()}`)
    .setDescription(descriptionLines.join("\n"))
    .setFooter({
      text: `Wallet: ◇${user.wallet}`,
      iconURL: interaction.user.displayAvatarURL(),
    })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed], files: [attachment] });

  // --- Level-up DM ---
  if (leveledUp) {
    try {
      await interaction.user.send({
        embeds: [
          new EmbedBuilder()
            .setTitle("🎉 Level Up!")
            .setDescription(
              `Congratulations, **${interaction.user.username}**!`
            )
            .addFields(
              { name: "New Level", value: `**${newLevel}**`, inline: true },
              {
                name: "Max Health",
                value: `**${user.maxHealth} HP**`,
                inline: true,
              }
            )
            .setColor(0x00ff99)
            .setThumbnail(interaction.user.displayAvatarURL())
            .setTimestamp()
            .setFooter({ text: "Keep exploring to grow stronger!" }),
        ],
      });
    } catch (err) {
      console.warn(
        `Could not send level-up DM to user ${interaction.user.id}:`,
        err
      );
    }
  }
}
