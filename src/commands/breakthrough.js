'use strict';
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { breakthrough } = require('../services/cultivation');

module.exports = {
  data: new SlashCommandBuilder().setName('breakthrough').setDescription('Naik ke realm berikutnya (Realm 5+)'),
  async execute(interaction) {
    const res = breakthrough(interaction.user.id);
    if (!res.ok) return interaction.reply({ content: res.message, ephemeral: true });

    if (interaction.member) {
      const newR = interaction.guild.roles.cache.find((r) => r.name === res.realmName);
      if (newR) await interaction.member.roles.add(newR).catch(() => {});
    }

    const embed = new EmbedBuilder()
      .setColor(0xFFD700)
      .setTitle('Breakthrough Berhasil!')
      .setDescription(`Selamat! Kamu telah menembus batas menuju **${res.realmName}** (-${res.cost} Spirit Stones).`);
    return interaction.reply({ embeds: [embed] });
  },
};
