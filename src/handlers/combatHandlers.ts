import { ButtonInteraction, EmbedBuilder, MessageFlags } from "discord.js";
import User from "../models/user.js";
import { creaturesData } from "../data/creatures.js";
import { itemsData, WeaponItem, ShieldItem } from "../data/items.js";
import { userGearSelections } from "./dropdownHandler.js";

export async function handleFightInteraction(interaction: ButtonInteraction) {
  try {
    const [
      action,
      creatureId,
      allowedUserId,
      selectedWeaponId = "none",
      selectedShieldId = "none",
    ] = interaction.customId.split(":");

    if (action !== "fight" && action !== "run") return;

    if (interaction.user.id !== allowedUserId) {
      await interaction.reply({
        content: "❌ This action button isn't meant for you!",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const user = await User.findOne({ userId: interaction.user.id });
    if (!user) {
      await interaction.update({
        content: "❌ You must register to use this command.",
        components: [],
        embeds: [],
      });
      return;
    }

    const creature = creaturesData.find((c) => c.id === creatureId);
    if (!creature) {
      await interaction.update({
        content: "❌ Creature not found.",
        components: [],
        embeds: [],
      });
      return;
    }

    if (action === "fight") {
      let playerAttack = user.baseAttack ?? 10;
      let playerDefense = user.baseDefense ?? 0;
      const itemsAcquired: { name: string; emoji: string }[] = [];
      const itemsToConsume = new Set<string>();

      // Weapon bonus
      if (selectedWeaponId !== "none") {
        const weapon = itemsData.find(
          (i): i is WeaponItem =>
            i.id === selectedWeaponId && i.type === "weapon"
        );
        const ownedWeapon = user.items.find(
          (i) => i.itemId === selectedWeaponId && i.quantity > 0
        );

        if (weapon && ownedWeapon) {
          playerAttack += weapon.stats.damage;
          itemsToConsume.add(selectedWeaponId);
        }
      }

      // Shield bonus
      if (selectedShieldId !== "none") {
        const shield = itemsData.find(
          (i): i is ShieldItem =>
            i.id === selectedShieldId && i.type === "shield"
        );
        const ownedShield = user.items.find(
          (i) => i.itemId === selectedShieldId && i.quantity > 0
        );

        if (shield && ownedShield) {
          playerDefense += shield.stats.defense;
          itemsToConsume.add(selectedShieldId);
        }
      }

      // Consume used items
      user.items = user.items
        .map((item) => {
          if (itemsToConsume.has(item.itemId)) {
            item.quantity = Math.max(0, item.quantity - 1);
          }
          return item;
        })
        .filter((item) => item.quantity > 0);

      // Combat calculation
      const playerEffective = playerAttack + Math.random() * 10;
      const creatureEffective = creature.attack + Math.random() * 10;

      const damageTaken = Math.max(creature.attack - playerDefense, 0);
      user.health = Math.max(0, (user.health ?? user.maxHealth) - damageTaken);

      const totalPlayerPower = user.maxHealth + playerDefense;
      const totalCreaturePower = creature.attack + creature.maxHealth;

      let deathChance = 10;
      if (playerDefense > creature.attack) {
        deathChance -= Math.min(5, playerDefense / creature.attack);
      } else if (playerDefense < creature.attack) {
        deathChance += Math.min(15, (creature.attack - playerDefense) / 5);
      }
      if (totalPlayerPower < totalCreaturePower) {
        deathChance += Math.min(
          10,
          (totalCreaturePower - totalPlayerPower) / 10
        );
      }
      deathChance += Math.random() * 10;

      const dieRoll = Math.random() * 100;
      const playerWins = playerEffective + playerDefense > creatureEffective;
      let moraPenalty = 0;

      if (!playerWins) {
        if (dieRoll < deathChance) {
          moraPenalty = Math.floor(Math.random() * 501) + 1000;
          user.wallet = Math.max(0, user.wallet - moraPenalty);
          user.health = 0;
        } else {
          moraPenalty = Math.floor(Math.random() * 501) + 500;
          user.wallet = Math.max(0, user.wallet - moraPenalty);
        }
      }

      // Reward for winning
      let rewardMora = 0;
      if (playerWins && user.health > 0) {
        rewardMora = Math.floor(Math.random() * 200) + 50;
        user.wallet += rewardMora;

        const baseLuck = user.baseLuck ?? 10;
        const hasLuckBuff = user.isLuckActive?.() ?? false;

        const LUCK_MULTIPLIER_PER_POINT = 0.05;
        const LUCK_BUFF_MULTIPLIER = 2;

        const luckMultiplier = hasLuckBuff
          ? 1 + baseLuck * LUCK_MULTIPLIER_PER_POINT * LUCK_BUFF_MULTIPLIER
          : 1 + baseLuck * LUCK_MULTIPLIER_PER_POINT;

        // --- Drop up to 2 items ---
        const droppedItems: { name: string; emoji: string; itemId: string }[] =
          [];

        for (const item of itemsData) {
          if (!item.dropChance) continue;

          const effectiveDropChance = item.dropChance * luckMultiplier;

          if (Math.random() * 100 < effectiveDropChance) {
            droppedItems.push({
              itemId: item.id,
              name: item.name,
              emoji: item.emoji ?? "❓",
            });
          }
        }

        const maxDrops = 2;
        const selectedDrops = droppedItems
          .sort(() => Math.random() - 0.5) // Shuffle
          .slice(0, maxDrops);

        for (const drop of selectedDrops) {
          const userItem = user.items.find((i) => i.itemId === drop.itemId);
          if (userItem) {
            userItem.quantity += 1;
          } else {
            user.items.push({ itemId: drop.itemId, quantity: 1 });
          }

          itemsAcquired.push({ name: drop.name, emoji: drop.emoji });
        }
      }

      await user.save();
      userGearSelections.delete(interaction.user.id);

      const descriptionLines = [
        "**--- Battle Report ---**",
        `**Your Total Attack:** ${playerAttack}`,
        `**Your Defense:** ${playerDefense}`,
        `**Enemy Attack:** ${creature.attack}`,
        itemsAcquired.length > 0
          ? `*Acquired Items:* ${itemsAcquired
              .map((i) => `${i.emoji} **${i.name}**`)
              .join(", ")}`
          : "",
        `**Damage Taken:** ${damageTaken} HP`,
        playerWins
          ? `**Reward:** ◇${rewardMora} Mora`
          : user.health === 0
          ? `You died, losing ◇${moraPenalty} Mora!`
          : `You were defeated, losing ◇${moraPenalty} Mora.`,
        `**Your Health:** ${user.health}/${user.maxHealth} HP`,
      ].filter(Boolean);

      const fightEmbed = new EmbedBuilder()
        .setTitle(
          playerWins
            ? `🏆 You defeated ${creature.name}!`
            : user.health === 0
            ? `💀 You died to ${creature.name}!`
            : `💀 ${creature.name} defeated you!`
        )
        .setDescription(descriptionLines.join("\n"))
        .setColor(playerWins ? 0x2ecc71 : 0xe74c3c);

      if (creature.emoji) {
        const emojiUrl = getEmojiUrl(creature.emoji);
        if (emojiUrl) {
          fightEmbed.setThumbnail(emojiUrl);
        }
      }

      await interaction.update({ embeds: [fightEmbed], components: [] });
    } else if (action === "run") {
      // Base run chance (25%)
      let runChance = 25;

      // Check for items influencing run chance (e.g., agility items, speed items)
      const agilityItem = user.items.find((i) => i.itemId === "agility_boots"); // Example item ID
      if (agilityItem && agilityItem.quantity > 0) {
        runChance += 10; // Example: Agility items add 10% to the chance
      }

      // Cap the run chance to a maximum of 100%
      runChance = Math.min(runChance, 70); // Ensure it doesn't exceed 100%

      // Determine the outcome of the run action based on the chance
      const dieRoll = Math.random() * 100;

      if (dieRoll < runChance) {
        // Success: Run away
        await interaction.update({
          content: `🏃‍♂️ You successfully ran away from ${creature.name}. Maybe next time!`,
          components: [],
          embeds: [],
        });
      } else {
        // Failure: Lose 50 HP
        user.health = Math.max(0, user.health - 50); // Reduce health by 50 (min 0)

        await user.save(); // Save the updated user data

        await interaction.update({
          content: `💀 You failed to run away from ${creature.name}, losing 50 HP.`,
          components: [],
          embeds: [],
        });
      }
    }
  } catch (error) {
    console.error("Error in handleFightInteraction:", error);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content: "❌ Something went wrong during the interaction.",
        flags: MessageFlags.Ephemeral,
      });
    } else {
      await interaction.editReply({
        content: "❌ Something went wrong during the interaction.",
      });
    }
  }
}

function getEmojiUrl(emoji: string): string | null {
  const match = emoji.match(/<a?:\w+:(\d+)>/);
  return match ? `https://cdn.discordapp.com/emojis/${match[1]}.png` : null;
}
