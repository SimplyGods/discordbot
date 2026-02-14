import { REST, Routes } from "discord.js";
import { commands } from "./commands.js";
import { env } from "../utils/env.js";

const rest = new REST({ version: "10" }).setToken(env.DISCORD_TOKEN);

async function run() {
  if (env.DISCORD_GUILD_ID) {
    await rest.put(Routes.applicationGuildCommands(env.DISCORD_CLIENT_ID, env.DISCORD_GUILD_ID), { body: commands });
    return;
  }

  await rest.put(Routes.applicationCommands(env.DISCORD_CLIENT_ID), { body: commands });
}

run();
