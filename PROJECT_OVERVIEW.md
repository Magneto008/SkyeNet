# SkyeNet Project Overview

SkyeNet is a TypeScript Discord RPG bot for a server-based adventure game called Pixel Grove.  
Players earn Mora, collect/use/craft items, encounter creatures, fight or befriend them, and progress with levels and buffs.  
Data is persisted in MongoDB via Mongoose.

## Core Features

- Player profiles stored per Discord user (`wallet`, `inventory`, `creatures`, `level`, `XP`, `health`, buffs).
- Economy system:
  - Mora wallet and balance tracking.
  - Daily reward claim with 24-hour cooldown.
  - Leaderboard for top Mora holders.
- Exploration system:
  - Multi-map exploration with map-specific Mora ranges and drop pools.
  - Item drop chances by rarity and per-item drop chance.
  - Luck buff support for better drop odds.
  - Risk system (exploration death chance can cause Mora loss).
  - XP gain from exploration with level-up handling.
- Item system:
  - Material, consumable, weapon, shield, and misc item types.
  - Consumable buffs (`life_shield`, `double_xp`, `luck`) and healing.
  - Inventory tracking and item usage.
- Crafting system:
  - Recipe-based crafting with ingredient checks.
  - Confirmation/cancel flow via message components.
- Creature system:
  - Random encounters.
  - Battle flow with optional gear selection (weapon/shield).
  - Befriend flow with success chance influenced by specific items and luck buff.
  - Companion collection display by rarity.
- Vendor system:
  - Rotating stock with randomized prices and quantities.
  - Interactive buy/cancel/refresh flow.
- Dynamic command loading and registration at startup.

## Tech Stack

- Node.js + TypeScript
- `discord.js` v14
- MongoDB + Mongoose
- ESLint

## Environment Variables

Required in `.env`:

- `BOT_TOKEN`: Discord bot token
- `CLIENT_ID`: Discord application client ID
- `GUILD_ID`: Target guild ID for slash command registration
- `MONGO_URI`: MongoDB connection string
- `DISCORD_OWNER_ID`: Owner/developer Discord user ID (for restricted commands)

## NPM Scripts

- `npm run dev`: Watch source, build, and run bot
- `npm run build`: Compile TypeScript to `dist/`
- `npm run start`: Start compiled bot from `dist/index.js`
- `npm run typecheck`: Type-check without emitting output
- `npm run lint`: Lint `src/**/*.ts`
- `npm run lint:fix`: Auto-fix lint issues where possible
- `npm run test`: Alias to typecheck

## Slash Commands

### General

- `/help` - Intro/help message for new players.
- `/ping` - Health check command (`Pong!`).
- `/server` - Displays server name and member count.

### Economy

- `/balance` - Shows your Mora balance.
- `/daily` - Claims daily Mora (24h cooldown).
- `/leaderboard` - Shows top users by Mora.

### Profile and Progress

- `/user` - Displays your stats, XP, health, totals, and active buffs.
- `/inventory` - Shows your item inventory.
- `/companions` - Shows your owned creatures grouped by rarity.

### Exploration and Encounters

- `/explore` - Opens map buttons to explore for Mora/XP/items (with risk).
- `/encounter` - Spawns a random creature encounter with battle/befriend options.
- `/creature name:<autocomplete>` - Detailed creature info.

### Items and Crafting

- `/item name:<autocomplete>` - Detailed item info.
- `/use item:<autocomplete>` - Uses a consumable from your inventory.
- `/craft` - Opens crafting menu and confirmation workflow.
- `/vendor` - Opens rotating vendor stock UI.

### Owner/Developer Commands

These commands are restricted to `DISCORD_OWNER_ID`:

- `/addmora user:<user> amount:<int>` - Add Mora to a user.
- `/additem user:<user> itemid:<autocomplete> quantity:<int>` - Add item(s) to a user.
- `/removeitem user:<user> itemid:<autocomplete> quantity:<int>` - Remove item(s) from a user.
- `/damage target:<user> amount:<int>` - Apply direct HP damage.

## Notes

- Command registration is guild-scoped at startup using Discord REST API.
- Interactive gameplay relies heavily on buttons and select menus routed through component handlers.
- Some UI text and flavor are intentionally sarcastic in-theme with the bot persona.
