'use strict';
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { claimDaily } = require('../services/economy');

module.exports = {
  data: new SlashCommandBuilder().setName('daily').setDescription('Klaim hadiah harian (EXP + Copper Coins)'),
  async execute(interaction) {
    const res = claimDaily(interaction.user.id);
    if (!res.ok) return interaction.reply({ content: res.message, ephemeral: true });
    const embed = new EmbedBuilder()
      .setColor(0x3E8E7E)
      .setTitle('Hadiah Harian Diklaim')
      .setDescription(`Kamu menerima **+${res.copper} Copper Coins**${res.expRes.ok ? ` dan **+${res.expRes.gained} EXP**` : ''}.`);
    return interaction.reply({ embeds: [embed] });
  },
};
