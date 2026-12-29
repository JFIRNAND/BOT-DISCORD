'use strict';
const { SlashCommandBuilder } = require('discord.js');
const { createSect } = require('../services/sect');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('sect-create')
    .setDescription('Dirikan sekte baru (butuh Golden Core+, 50 Gold, 5 Spirit Stones)')
    .addStringOption((o) => o.setName('nama').setDescription('Nama sekte').setRequired(true).setMinLength(3).setMaxLength(32)),
  async execute(interaction) {
    const nama = interaction.options.getString('nama', true).trim();
    const res = createSect(interaction.user.id, nama);
    if (!res.ok) return interaction.reply({ content: res.message, ephemeral: true });
    return interaction.reply({ content: `Sekte **${res.name}** (${res.faction}) resmi didirikan!` });
  },
};
