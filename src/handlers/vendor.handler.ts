import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type MessageComponentInteraction,
  MessageFlags,
  StringSelectMenuBuilder,
} from "discord.js";
import { EmbedBuilder } from "discord.js";
import { getItemById } from "../data/items.js";
import { addItemToUser, getOrCreateUser } from "../services/user.service.js";
import { getVendor, nextRotationMs } from "../services/vendor.service.js";
import {
  COLORS,
  RARITY_BADGE,
  errorEmbed,
  formatDuration,
  formatMora,
  successEmbed,
} from "../utils/embeds.js";
import { isOwnerOfComponent } from "./router.js";

export function buildVendorPayload(
  vendor: Awaited<ReturnType<typeof getVendor>>,
  userId: string,
  wallet: number,
) {
  const lines = vendor.stock.map((entry) => {
    const item = getItemById(entry.itemId);
    const stockText = entry.stock > 0 ? `${entry.stock} left` : "SOLD OUT";
    return `${RARITY_BADGE[item?.rarity ?? "common"]} ${item?.emoji ?? "📦"} **${item?.name ?? entry.itemId}** — ${formatMora(entry.price)} *(${stockText})*`;
  });

  const embed = new EmbedBuilder()
    .setColor(COLORS.gold)
    .setTitle("🛒 Wandering Vendor")
    .setDescription(lines.join("\n"))
    .setFooter({
      text: `Wallet: ${formatMora(wallet)} • Rotates in ${formatDuration(nextRotationMs(vendor.lastRotated))}`,
    });

  const available = vendor.stock.filter((s) => s.stock > 0);
  const components: ActionRowBuilder<
    StringSelectMenuBuilder | ButtonBuilder
  >[] = [];

  if (available.length > 0) {
    const select = new StringSelectMenuBuilder()
      .setCustomId(`vendor:buy:${userId}`)
      .setPlaceholder("Select an item to buy...")
      .addOptions(
        available.map((entry) => {
          const item = getItemById(entry.itemId);
          return {
            label: `${item?.name ?? entry.itemId} (${entry.price} Mora)`,
            description: `${entry.stock} in stock`,
            value: entry.itemId,
            emoji: item?.emoji ?? "📦",
          };
        }),
      );
    components.push(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select),
    );
  }

  const closeRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`vendor:close:${userId}`)
      .setLabel("Close")
      .setStyle(ButtonStyle.Secondary),
  );
  components.push(closeRow);

  return { embeds: [embed], components };
}

export async function handleVendorComponent(
  interaction: MessageComponentInteraction,
): Promise<void> {
  const [, action, ownerId] = interaction.customId.split(":");
  if (!isOwnerOfComponent(interaction, ownerId)) {
    await interaction.reply({
      embeds: [errorEmbed("Open your own vendor menu with `/vendor`.")],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (action === "close") {
    await interaction.update({ components: [] });
    return;
  }

  if (action === "buy" && interaction.isStringSelectMenu()) {
    const itemId = interaction.values[0];
    if (!itemId) return;

    const vendor = await getVendor();
    const stockItem = vendor.stock.find((s) => s.itemId === itemId);
    const item = getItemById(itemId);

    if (!stockItem || !item || stockItem.stock <= 0) {
      await interaction.reply({
        embeds: [errorEmbed("That item is sold out.")],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const user = await getOrCreateUser(interaction.user.id);
    if (user.wallet < stockItem.price) {
      await interaction.reply({
        embeds: [
          errorEmbed(
            `You need **${formatMora(stockItem.price)}**, but you only have **${formatMora(user.wallet)}**.`,
          ),
        ],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    user.wallet -= stockItem.price;
    stockItem.stock -= 1;
    addItemToUser(user, item.id, 1);

    await Promise.all([user.save(), vendor.save()]);

    const payload = buildVendorPayload(
      vendor,
      interaction.user.id,
      user.wallet,
    );
    await interaction.update(payload);
    await interaction.followUp({
      embeds: [
        successEmbed(
          "Purchase Complete!",
          `Bought ${item.emoji} **${item.name}** for **${formatMora(stockItem.price)}**.`,
        ),
      ],
      flags: MessageFlags.Ephemeral,
    });
  }
}
