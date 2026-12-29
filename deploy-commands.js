'use strict';
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');

const commands = [];
const cmdDir = path.join(__dirname, 'src/commands');
for (const file of fs.readdirSync(cmdDir).filter((f) => f.endsWith('.js'))) {
  const cmd = require(path.join(cmdDir, file));
  commands.push(cmd.data.toJSON());
}

const rest = new REST().setToken(process.env.DISCORD_TOKEN);
const isGlobal = process.argv.includes('--global') || !process.env.GUILD_ID;
(async () => {
  console.log(`Mendaftarkan ${commands.length} slash commands (${isGlobal ? 'GLOBAL' : 'GUILD'})...`);
  const route = isGlobal
    ? Routes.applicationCommands(process.env.CLIENT_ID)
    : Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID);
  await rest.put(route, { body: commands });
  console.log('Selesai.');
})();
