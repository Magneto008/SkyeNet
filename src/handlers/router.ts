import type { MessageComponentInteraction } from "discord.js";
import { errorCard, v2Flags } from "../utils/embeds.js";
import { handleCraftComponent } from "./craft.handler.js";
import { handleEncounterComponent } from "./encounter.handler.js";
import { handleExploreComponent } from "./explore.handler.js";
import { handleTutorialComponent } from "./tutorial.handler.js";
import { handleVendorComponent } from "./vendor.handler.js";

type ComponentHandler = (
  interaction: MessageComponentInteraction,
) => Promise<void>;

const routes: [string, ComponentHandler][] = [
  ["explore:", handleExploreComponent],
  ["encounter:", handleEncounterComponent],
  ["craft:", handleCraftComponent],
  ["vendor:", handleVendorComponent],
  ["tutorial:", handleTutorialComponent],
];

export async function routeComponent(
  interaction: MessageComponentInteraction,
): Promise<void> {
  const match = routes.find(([prefix]) =>
    interaction.customId.startsWith(prefix),
  );
  if (!match) return;

  try {
    await match[1](interaction);
  } catch (error) {
    console.error(`[ComponentError] ${interaction.customId}:`, error);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({
        components: [
          errorCard("Something went wrong handling that interaction."),
        ],
        flags: v2Flags(true),
      });
    }
  }
}

export function isOwnerOfComponent(
  interaction: MessageComponentInteraction,
  ownerId: string | undefined,
): boolean {
  return Boolean(ownerId && interaction.user.id === ownerId);
}
