import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import {
  Client,
  Collection,
  Events,
  GatewayIntentBits,
  Interaction,
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  AutocompleteInteraction,
  REST,
  Routes,
  RESTPostAPIApplicationCommandsJSONBody,
  MessageFlags,
} from "discord.js";
import * as dotenv from "dotenv";
import mongoose from "mongoose";
import handleButton from "./handlers/buttonHandler.js";

dotenv.config();

// ------------------------------
// Type Declarations
// ------------------------------
export interface Command {
  data: Omit<SlashCommandBuilder, "addSubcommand" | "addSubcommandGroup">;
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
  autocomplete?: (interaction: AutocompleteInteraction) => Promise<void>;
}

declare module "discord.js" {
  export interface Client {
    commands: Collection<string, Command>;
  }
}

// ------------------------------
// MongoDB Connection
// ------------------------------
const connectToDatabase = async () => {
  if (!process.env.MONGO_URI) {
    console.error("[ERROR] MONGO_URI not found in .env file!");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB successfully.");
  } catch (error) {
    console.error("[ERROR] Failed to connect to MongoDB:", error);
    process.exit(1);
  }
};

// ------------------------------
// Discord Client Setup
// ------------------------------
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
client.commands = new Collection<string, Command>();

// ------------------------------
// Load Commands Dynamically
// ------------------------------
const commandsPath = path.join(__dirname, "commands");
if (!fs.existsSync(commandsPath)) {
  console.error(`[ERROR] Commands directory not found at ${commandsPath}`);
  process.exit(1);
}

const commandFiles = fs
  .readdirSync(commandsPath)
  .filter(
    (file) =>
      (file.endsWith(".ts") || file.endsWith(".js")) && !file.endsWith(".d.ts")
  );

const commandsData: RESTPostAPIApplicationCommandsJSONBody[] = [];

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  const fileUrl = pathToFileURL(filePath).href;
  const commandModule = await import(fileUrl);
  const command: Command = commandModule.default || commandModule;

  if ("data" in command && "execute" in command) {
    client.commands.set(command.data.name, command);
    commandsData.push(command.data.toJSON());
    console.log(`✅ Loaded command: ${command.data.name}`);
  } else {
    console.log(
      `[⚠️] Command at ${filePath} missing "data" or "execute" property.`
    );
  }
}

// ------------------------------
// Register Commands with Discord
// ------------------------------
const registerCommands = async () => {
  if (
    !process.env.BOT_TOKEN ||
    !process.env.CLIENT_ID ||
    !process.env.GUILD_ID
  ) {
    console.error("[ERROR] BOT_TOKEN, CLIENT_ID or GUILD_ID missing in .env!");
    process.exit(1);
  }

  const rest = new REST({ version: "10" }).setToken(process.env.BOT_TOKEN);

  try {
    console.log(`🚀 Deploying ${commandsData.length} commands...`);
    await rest.put(
      Routes.applicationGuildCommands(
        process.env.CLIENT_ID,
        process.env.GUILD_ID
      ),
      { body: commandsData }
    );
    console.log("✅ Successfully deployed all commands.");
  } catch (error) {
    console.error("❌ Error deploying commands:", error);
  }
};

// ------------------------------
// Event Handling
// ------------------------------
client.once(Events.ClientReady, async (c) => {
  console.log(`🤖 Logged in as ${c.user.tag}`);
  await registerCommands();
});

client.on(Events.InteractionCreate, async (interaction: Interaction) => {
  try {
    // ------------------------
    // Component Handling (Buttons & Select Menus)
    // ------------------------
    if (interaction.isButton() || interaction.isStringSelectMenu()) {
      // Call your generic handler for all component interactions
      // It will internally distinguish button vs select menu by `interaction.isButton()`, etc.
      await handleButton(interaction);
      return;
    }

    // ------------------------
    // Command Handling
    // ------------------------
    if (!interaction.isCommand() && !interaction.isAutocomplete()) return;

    const command = client.commands.get(interaction.commandName);

    if (!command) {
      console.error(
        `No command matching ${interaction.commandName} was found.`
      );
      return;
    }

    // Autocomplete handler
    if (interaction.isAutocomplete() && command.autocomplete) {
      await command.autocomplete(interaction as AutocompleteInteraction);
      return;
    }

    // Chat input command handler
    if (interaction.isChatInputCommand()) {
      await command.execute(interaction as ChatInputCommandInteraction);
      return;
    }
  } catch (error) {
    console.error("Error handling interaction:", error);

    if (interaction.isChatInputCommand()) {
      const errorMessage = "There was an error while executing this command!";
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({
          content: errorMessage,
          flags: MessageFlags.Ephemeral,
        });
      } else {
        await interaction.reply({
          content: errorMessage,
          flags: MessageFlags.Ephemeral,
        });
      }
    }
  }
});

// ------------------------------
// Start Bot
// ------------------------------
(async () => {
  await connectToDatabase();
  if (!process.env.BOT_TOKEN) {
    console.error("[ERROR] BOT_TOKEN not found in .env file!");
    process.exit(1);
  }
  await client.login(process.env.BOT_TOKEN);
})();
