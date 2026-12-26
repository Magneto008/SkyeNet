import { describe, expect, it, mock } from "bun:test";
import type { CraftingRecipe } from "../data/craftingRecepies.js";
import type { UserDocument } from "../models/user.js";
import { craftItem } from "../utils/craftUtils.js";

function createMockUser(items: { itemId: string; quantity: number }[]) {
  const save = mock(async () => {});
  const user = {
    items: items.map((i) => ({ ...i })),
    save,
  } as unknown as UserDocument;
  return { user, save };
}

const sampleRecipe: CraftingRecipe = {
  id: "crafted_blade",
  ingredients: [
    { itemId: "iron_ore", quantity: 2 },
    { itemId: "wood", quantity: 1 },
  ],
};

describe("craftItem", () => {
  it("fails without saving when ingredients are missing", async () => {
    const { user, save } = createMockUser([
      { itemId: "iron_ore", quantity: 1 },
    ]);

    const embed = await craftItem(user, sampleRecipe);

    expect(embed.data.title).toContain("Crafting Failed");
    expect(save).not.toHaveBeenCalled();
    expect(user.items).toEqual([{ itemId: "iron_ore", quantity: 1 }]);
  });

  it("deducts ingredients, removes empty stacks, and adds crafted item", async () => {
    const { user, save } = createMockUser([
      { itemId: "iron_ore", quantity: 3 },
      { itemId: "wood", quantity: 1 },
    ]);

    const embed = await craftItem(user, sampleRecipe);

    expect(embed.data.title).toContain("Item Crafted!");
    expect(save).toHaveBeenCalledTimes(1);
    expect(user.items).toEqual([
      { itemId: "iron_ore", quantity: 1 },
      { itemId: "crafted_blade", quantity: 1 },
    ]);
  });

  it("increments quantity when the player already owns the crafted item", async () => {
    const { user, save } = createMockUser([
      { itemId: "iron_ore", quantity: 2 },
      { itemId: "wood", quantity: 1 },
      { itemId: "crafted_blade", quantity: 2 },
    ]);

    await craftItem(user, sampleRecipe);

    expect(save).toHaveBeenCalledTimes(1);
    expect(user.items).toEqual([{ itemId: "crafted_blade", quantity: 3 }]);
  });
});
