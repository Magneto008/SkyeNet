export interface RecipeIngredient {
  itemId: string;
  quantity: number;
}

export interface CraftingRecipe {
  id: string;
  outputItemId: string;
  outputQuantity: number;
  moraCost: number;
  ingredients: RecipeIngredient[];
}

export const craftingRecipes: CraftingRecipe[] = [
  {
    id: "iron_ingot",
    outputItemId: "iron_ingot",
    outputQuantity: 1,
    moraCost: 25,
    ingredients: [{ itemId: "iron_ore", quantity: 3 }],
  },
  {
    id: "iron_blade",
    outputItemId: "iron_blade",
    outputQuantity: 1,
    moraCost: 120,
    ingredients: [
      { itemId: "iron_ingot", quantity: 2 },
      { itemId: "timber", quantity: 2 },
    ],
  },
  {
    id: "iron_shield",
    outputItemId: "iron_shield",
    outputQuantity: 1,
    moraCost: 120,
    ingredients: [
      { itemId: "iron_ingot", quantity: 2 },
      { itemId: "timber", quantity: 3 },
    ],
  },
  {
    id: "ember_sword",
    outputItemId: "ember_sword",
    outputQuantity: 1,
    moraCost: 300,
    ingredients: [
      { itemId: "iron_ingot", quantity: 3 },
      { itemId: "ember_shard", quantity: 2 },
    ],
  },
  {
    id: "ember_aegis",
    outputItemId: "ember_aegis",
    outputQuantity: 1,
    moraCost: 300,
    ingredients: [
      { itemId: "iron_ingot", quantity: 3 },
      { itemId: "ember_shard", quantity: 2 },
      { itemId: "timber", quantity: 2 },
    ],
  },
  {
    id: "arcane_greatsword",
    outputItemId: "arcane_greatsword",
    outputQuantity: 1,
    moraCost: 650,
    ingredients: [
      { itemId: "iron_ingot", quantity: 4 },
      { itemId: "arcane_crystal", quantity: 2 },
    ],
  },
  {
    id: "arcane_ward",
    outputItemId: "arcane_ward",
    outputQuantity: 1,
    moraCost: 650,
    ingredients: [
      { itemId: "iron_ingot", quantity: 3 },
      { itemId: "arcane_crystal", quantity: 2 },
    ],
  },
  {
    id: "starlight_katana",
    outputItemId: "starlight_katana",
    outputQuantity: 1,
    moraCost: 1500,
    ingredients: [
      { itemId: "arcane_greatsword", quantity: 1 },
      { itemId: "starlight_core", quantity: 2 },
    ],
  },
  {
    id: "friendship_charm",
    outputItemId: "friendship_charm",
    outputQuantity: 1,
    moraCost: 100,
    ingredients: [
      { itemId: "berry_treat", quantity: 2 },
      { itemId: "ember_shard", quantity: 1 },
    ],
  },
];

export const recipesById = new Map<string, CraftingRecipe>(
  craftingRecipes.map((r) => [r.id, r]),
);

export function getRecipeById(id: string): CraftingRecipe | undefined {
  return recipesById.get(id);
}
