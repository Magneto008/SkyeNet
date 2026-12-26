import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type MessageComponentInteraction,
  StringSelectMenuBuilder,
} from "discord.js";
import { getItemById } from "../data/items.js";
import { addItemToUser, getOrCreateUser } from "../services/user.service.js";
import { getVendor, nextRotationMs } from "../services/vendor.service.js";
import {
  COLORS,
  RARITY_BADGE,
  card,
  divider,
  errorCard,
  formatDuration,
  formatMora,
  successCard,
  text,
  v2Flags,
} from "../utils/embeds.js";
import { isOwnerOfComponent } from "./router.js";

export function buildVendorPayload(
  vendor: Awaited<ReturnType<typeof getVendor>>,
  userId: string,
  wallet: number,
  closed = false,
) {
  const lines = vendor.stock.map((entry) => {
    const item = getItemById(entry.itemId);
    const stockText = entry.stock > 0 ? `${entry.stock} left` : "SOLD OUT";
    return `${RARITY_BADGE[item?.rarity ?? "common"]} ${item?.emoji ?? "📦"} **${item?.name ?? entry.itemId}** — ${formatMora(entry.price)} *(${stockText})*`;
  });

  const container = card(COLORS.gold)
    .addTextDisplayComponents(text("## 🛒 Wandering Vendor"))
    .addSeparatorComponents(divider())
    .addTextDisplayComponents(
      text(
        [
          ...lines,
          `-# Wallet: ${formatMora(wallet)} • Rotates in ${formatDuration(nextRotationMs(vendor.lastRotated))}`,
        ].join("\n"),
      ),
    );

  if (!closed) {
    const available = vendor.stock.filter((s) => s.stock > 0);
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
      container.addSeparatorComponents(divider());
      container.addActionRowComponents(
        new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select),
      );
    }

    container.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`vendor:close:${userId}`)
          .setLabel("Close")
          .setStyle(ButtonStyle.Secondary),
      ),
    );
  }

  return { components: [container], flags: v2Flags() };
}

export async function handleVendorComponent(
  interaction: MessageComponentInteraction,
): Promise<void> {
  const [, action, ownerId] = interaction.customId.split(":");
  if (!isOwnerOfComponent(interaction, ownerId)) {
    await interaction.reply({
      components: [errorCard("Open your own vendor menu with `/vendor`.")],
      flags: v2Flags(true),
    });
    return;
  }

  if (action === "close") {
    const [vendor, user] = await Promise.all([
      getVendor(),
      getOrCreateUser(interaction.user.id),
    ]);
    await interaction.update({
      components: buildVendorPayload(
        vendor,
        interaction.user.id,
        user.wallet,
        true,
      ).components,
    });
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
        components: [errorCard("That item is sold out.")],
        flags: v2Flags(true),
      });
      return;
    }

    const user = await getOrCreateUser(interaction.user.id);
    if (user.wallet < stockItem.price) {
      await interaction.reply({
        components: [
          errorCard(
            `You need **${formatMora(stockItem.price)}**, but you only have **${formatMora(user.wallet)}**.`,
          ),
        ],
        flags: v2Flags(true),
      });
      return;
    }

    user.wallet -= stockItem.price;
    stockItem.stock -= 1;
    addItemToUser(user, item.id, 1);
    await Promise.all([user.save(), vendor.save()]);

    await interaction.update({
      components: buildVendorPayload(vendor, interaction.user.id, user.wallet)
        .components,
    });
    await interaction.followUp({
      components: [
        successCard(
          "Purchase Complete!",
          `Bought ${item.emoji} **${item.name}** for **${formatMora(stockItem.price)}**.`,
        ),
      ],
      flags: v2Flags(true),
    });
  }
}
