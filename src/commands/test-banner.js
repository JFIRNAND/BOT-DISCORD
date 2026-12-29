'use strict';
const { SlashCommandBuilder, PermissionFlagsBits, Events } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('test-banner')
    .setDescription('Simulasi banner Welcome & Farewell (khusus Admin)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(interaction) {
    interaction.client.emit(Events.GuildMemberAdd, interaction.member);
    interaction.client.emit(Events.GuildMemberRemove, interaction.member);
    return interaction.reply({ content: 'Simulasi banner **Welcome** (`#📜・welcome`) dan **Farewell** (`#🚪・farewell`) telah dikirim!', ephemeral: true });
  },
};
