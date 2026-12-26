import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  Client,
  Collection,
  Events,
  GatewayIntentBits,
  type Interaction,
  MessageFlags,
  REST,
  type RESTPostAPIApplicationCommandsJSONBody,
  Routes,
  type SlashCommandBuilder,
} from "discord.js";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { routeComponent } from "./handlers/router.js";
import { errorCard, v2Flags } from "./utils/embeds.js";

export interface SlashCommand {
  data: Omit<SlashCommandBuilder, "addSubcommand" | "addSubcommandGroup">;
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
  autocomplete?: (interaction: AutocompleteInteraction) => Promise<void>;
}

declare module "discord.js" {
  export interface Client {
    commands: Collection<string, SlashCommand>;
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
client.commands = new Collection<string, SlashCommand>();

async function loadCommands(): Promise<
  RESTPostAPIApplicationCommandsJSONBody[]
> {
  const commandsPath = path.join(__dirname, "commands");
  const files = fs
    .readdirSync(commandsPath)
    .filter(
      (f) => (f.endsWith(".ts") || f.endsWith(".js")) && !f.endsWith(".d.ts"),
    );

  const payload: RESTPostAPIApplicationCommandsJSONBody[] = [];

  for (const file of files) {
    const fileUrl = pathToFileURL(path.join(commandsPath, file)).href;
    const mod = await import(fileUrl);
    const command: SlashCommand = mod.default ?? mod;

    if ("data" in command && "execute" in command) {
      client.commands.set(command.data.name, command);
      payload.push(command.data.toJSON());
      console.log(`✅ Loaded /${command.data.name}`);
    } else {
      console.warn(`[WARN] Skipped ${file}: missing data or execute`);
    }
  }

  return payload;
}

async function deployCommands(
  payload: RESTPostAPIApplicationCommandsJSONBody[],
): Promise<void> {
  const rest = new REST({ version: "10" }).setToken(env.BOT_TOKEN);
  console.log(`🚀 Deploying ${payload.length} slash commands...`);
  await rest.put(Routes.applicationGuildCommands(env.CLIENT_ID, env.GUILD_ID), {
    body: payload,
  });
  console.log("✅ Commands deployed.");
}

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`🤖 Logged in as ${readyClient.user.tag}`);
  const payload = await loadCommands();
  await deployCommands(payload);
});

client.on(Events.InteractionCreate, async (interaction: Interaction) => {
  try {
    if (interaction.isButton() || interaction.isStringSelectMenu()) {
      await routeComponent(interaction);
      return;
    }

    if (!interaction.isChatInputCommand() && !interaction.isAutocomplete()) {
      return;
    }

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    if (interaction.isAutocomplete()) {
      await command.autocomplete?.(interaction);
      return;
    }

    await command.execute(interaction);
  } catch (error) {
    console.error("[InteractionError]", error);
    if (interaction.isChatInputCommand()) {
      const payload = {
        components: [
          errorCard("Something went wrong while running this command."),
        ],
        flags: v2Flags(true),
      };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(payload);
      } else {
        await interaction.reply(payload);
      }
    }
  }
});

async function main() {
  await mongoose.connect(env.MONGO_URI);
  console.log("✅ Connected to MongoDB.");
  await client.login(env.BOT_TOKEN);
}

main().catch((error) => {
  console.error("[FATAL]", error);
  process.exit(1);
});
