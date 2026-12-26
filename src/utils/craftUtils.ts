import { EmbedBuilder } from "discord.js";
import type { CraftingRecipe } from "../data/craftingRecepies.js";
import { itemsData } from "../data/items.js";
import type { UserDocument } from "../models/user.js";

export async function craftItem(
  user: UserDocument,
  recipe: CraftingRecipe,
): Promise<EmbedBuilder> {
  const canCraft = recipe.ingredients.every(({ itemId, quantity }) => {
    const userItem = user.items.find((i) => i.itemId === itemId);
    return userItem && userItem.quantity >= quantity;
  });

  if (!canCraft) {
    return new EmbedBuilder()
      .setTitle("❌ Crafting Failed")
      .setDescription(
        "You don't have the necessary ingredients to craft this item.",
      )
      .setColor(0xe74c3c);
  }

  // Deduct materials
  for (const { itemId, quantity } of recipe.ingredients) {
    const item = user.items.find((i) => i.itemId === itemId)!;
    item.quantity -= quantity;
    if (item.quantity <= 0) {
      user.items = user.items.filter((i) => i.itemId !== itemId);
    }
  }

  // Add crafted item
  const existing = user.items.find((i) => i.itemId === recipe.id);
  if (existing) {
    existing.quantity += 1;
  } else {
    user.items.push({ itemId: recipe.id, quantity: 1 });
  }

  await user.save();

  // Get crafted item info
  const craftedItem = itemsData.find((item) => item.id === recipe.id);
  const craftedName = craftedItem?.name ?? recipe.id;
  const craftedEmoji = craftedItem?.emoji ?? "";

  const embed = new EmbedBuilder()
    .setTitle("✨ Item Crafted!")
    .setDescription(
      `You successfully crafted ${craftedEmoji} **${craftedName}**!`,
    )
    .addFields(
      recipe.ingredients.map(({ itemId, quantity }) => {
        const item = itemsData.find((i) => i.id === itemId);
        return {
          name: `${item?.emoji ?? ""} ${item?.name ?? itemId}`,
          value: `-${quantity}`,
          inline: true,
        };
      }),
    )
    .setColor(0x9b59b6);

  return embed;
}
