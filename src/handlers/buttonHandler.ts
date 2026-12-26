import { type MessageComponentInteraction, MessageFlags } from "discord.js";
import { handleFightInteraction } from "./combatHandlers.js";
import { handleSelectMenuInteraction } from "./dropdownHandler.js";
import { handlePrepareBattle } from "./handleBattleButton.js";
import { handleBefriendButton } from "./handleBefriendButton.js";
import { handleCraftConfirmation } from "./handleCraftConfirmation.js";
import { handleSelectCraft } from "./handleCraftSelect.js";
import handleExploreButton from "./handleExploreButton.js";
import handleVendorButton from "./handleVendorButton.js";
import {
  handleVendorBuy,
  handleVendorCancel,
  handleVendorClose,
  handleVendorRefresh,
  handleVendorSelect,
} from "./vendorHelpers.js";

// The function now accepts the base component interaction type
export default async function handleComponentInteraction(
  interaction: MessageComponentInteraction,
) {
  try {
    // === 1. Vendor/Buy Button (Only buttons) ===
    if (interaction.customId.startsWith("buy_item:")) {
      if (interaction.isButton()) {
        await handleVendorButton(interaction);
      }
      return;
    }

    // === 2. Combat Select Menu (Dropdowns) ===
    // Check for 'select_weapon:' or 'select_shield:' prefixes
    if (
      interaction.customId.startsWith("select_weapon:") ||
      interaction.customId.startsWith("select_shield:")
    ) {
      if (interaction.isStringSelectMenu()) {
        await handleSelectMenuInteraction(interaction);
      } else {
        console.warn("Interaction is not a StringSelectMenu:", interaction);
      }
      return;
    }

    // === 3. Combat Buttons (Battle, Fight, Run, Befriend) ===
    // Route all combat-related actions to their respective handlers
    // === 3. Battle Preparation ===
    if (interaction.customId.startsWith("prepare_battle:")) {
      if (interaction.isButton()) {
        await handlePrepareBattle(interaction);
      }
      return;
    }

    // === 4. Befriend Button ===
    if (interaction.customId.startsWith("befriend:")) {
      if (interaction.isButton()) {
        await handleBefriendButton(interaction);
      }
      return;
    }

    if (
      interaction.customId.startsWith("fight:") ||
      interaction.customId.startsWith("run:") ||
      interaction.customId.startsWith("battle_report:")
    ) {
      if (interaction.isButton()) {
        // Type guard for buttons
        // handleFightInteraction is now used to handle any combat-related button click
        await handleFightInteraction(interaction);
      }
      return;
    }

    if (
      interaction.customId.startsWith("vendor_select:") &&
      interaction.isStringSelectMenu()
    )
      return handleVendorSelect(interaction);

    if (
      interaction.customId.startsWith("vendor_buy:") &&
      interaction.isButton()
    )
      return handleVendorBuy(interaction);

    if (
      interaction.customId.startsWith("vendor_cancel:") &&
      interaction.isButton()
    )
      return handleVendorCancel(interaction);

    if (
      interaction.customId.startsWith("vendor_close:") &&
      interaction.isButton()
    )
      return handleVendorClose(interaction);

    if (
      interaction.customId.startsWith("vendor_refresh:") &&
      interaction.isButton()
    )
      return handleVendorRefresh(interaction);

    // === 3b. Crafting Confirmation Buttons ===
    if (
      interaction.customId.startsWith("confirm_craft_") ||
      interaction.customId === "cancel_craft"
    ) {
      if (interaction.isButton()) {
        await handleCraftConfirmation(interaction);
      }
      return;
    }

    // === Crafting Select Menu (Dropdown) ===
    if (interaction.customId === "select_craft_recipe") {
      if (interaction.isStringSelectMenu()) {
        await handleSelectCraft(interaction); // your crafting dropdown handler
      }
      return;
    }

    // === 4. Default/Explore Buttons ===
    // If it's a button and didn't match the IDs above, treat it as an explore button
    if (interaction.isButton()) {
      await handleExploreButton(interaction);
    }
  } catch (err) {
    console.error("Error handling component interaction:", err);
    if (!interaction.replied && !interaction.deferred) {
      // Changed reply content to reflect component interaction instead of just button
      await interaction.reply({
        content: "❌ Something went wrong while handling this interaction.",
        flags: MessageFlags.Ephemeral,
      });
    }
  }
}
