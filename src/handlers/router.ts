import { type MessageComponentInteraction, MessageFlags } from "discord.js";
import { handleCraftComponent } from "./craft.handler.js";
import { handleEncounterComponent } from "./encounter.handler.js";
import { handleExploreComponent } from "./explore.handler.js";
import { handleVendorComponent } from "./vendor.handler.js";

type ComponentHandler = (
  interaction: MessageComponentInteraction,
) => Promise<void>;

const routes: [string, ComponentHandler][] = [
  ["explore:", handleExploreComponent],
  ["encounter:", handleEncounterComponent],
  ["craft:", handleCraftComponent],
  ["vendor:", handleVendorComponent],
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
        content: "❌ Something went wrong handling that interaction.",
        flags: MessageFlags.Ephemeral,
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
