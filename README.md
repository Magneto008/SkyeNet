# ✨ SkyeNet — Pixel Grove RPG

A modern Discord RPG bot built with **Bun**, **TypeScript**, **discord.js v14 (Components V2)**, and **MongoDB**.

Explore level-gated maps, battle or befriend creatures, equip gear and companions, craft items, trade with the hourly rotating vendor, and climb the server leaderboard—styled with sleek **Components V2** cards and **33 custom pixel-art Application Emojis**.

## Features

- **Discord Components V2 UI** — Card containers, inline section buttons, thumbnails, dividers, and progress bars across every command.
- **33 Custom Pixel-Art Emojis** — Uploaded directly as Discord Application Emojis (works in every server without an emoji server), with automatic Unicode fallbacks.
- **3 Tiered Maps** — *Pixel Forest* (Lv.1), *Crystal Caves* (Lv.3), and *Ashen Caldera* (Lv.5) with normalized weighted loot tables.
- **Turn-by-Turn Combat & Befriending** — 11 creatures from Common to Legendary with defense, crits, shield blocks, companion passive buffs, XP rewards, and *Ward of Life* protection.
- **Crafting & Persistent Economy** — 22 items, 9 crafting recipes, `/sell`, hourly rotating MongoDB-backed `/vendor`, and daily streak bonuses.
- **Safe & Tested** — Zod environment validation, TTL-pruned cooldown maps, Biome linting/formatting, and Bun unit tests covering combat, loot, progression, and data integrity.

## Tech Stack

- **Runtime:** [Bun](https://bun.sh/) (with Node.js fallback via `bun run start:node`)
- **Language:** TypeScript (strict)
- **Discord:** `discord.js` v14 (Components V2 + Application Emojis)
- **Database:** MongoDB + Mongoose
- **Validation:** Zod
- **Lint & Format:** Biome
- **Tests:** `bun test`

## Slash Commands

| Category | Commands |
| :--- | :--- |
| **Adventure** | `/explore`, `/encounter`, `/craft`, `/rest` |
| **Profile & Gear** | `/profile`, `/inventory`, `/equip`, `/use`, `/companions` |
| **Economy** | `/balance`, `/daily`, `/vendor`, `/sell`, `/leaderboard` |
| **General** | `/tutorial`, `/help`, `/ping`, `/server` |
| **Owner Only** | `/admin` (`addmora`, `additem`, `removeitem`, `heal`) |

## Setup

1. Install dependencies:
   ```bash
   bun install
   ```
2. Create a `.env` file in the project root:
   ```env
   BOT_TOKEN=your_discord_bot_token
   CLIENT_ID=your_discord_application_id
   GUILD_ID=your_target_guild_id
   MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/skyenet?retryWrites=true&w=majority
   DISCORD_OWNER_ID=your_discord_user_id
   ```
3. Start the bot:
   ```bash
   bun run dev    # watch mode
   bun run start  # production
   ```

## Scripts

| Command | Description |
| :--- | :--- |
| `bun run dev` | Run bot in watch mode |
| `bun run start` | Start bot with Bun |
| `bun run build` | Compile TypeScript to `dist/` |
| `bun run start:node` | Run compiled build with Node (`--env-file=.env`) |
| `bun run typecheck` | Type-check without emitting |
| `bun run lint` | Check formatting and lint rules with Biome |
| `bun run lint:fix` | Auto-fix safe lint and formatting issues |
| `bun run test` | Run unit tests (`bun test src`) |
| `bun scripts/upload-emojis.ts` | Upload PNGs from `assets/emojis/` as Discord Application Emojis and regenerate `src/data/emojis.ts` |

## Legal

- [Terms of Service](https://magneto008.github.io/SkyeNet/terms.html)
- [Privacy Policy](https://magneto008.github.io/SkyeNet/privacy.html)
