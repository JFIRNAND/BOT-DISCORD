'use strict';
const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { state } = require('../services/security');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('security-status')
    .setDescription('Lihat status Heavenly Defense System & Barrier Protocol')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(state.barrierLevel > 0 ? 0xE74C3C : 0x2ECC71)
      .setTitle('🛡️ Heavenly Defense System — Status')
      .addFields(
        { name: 'Threat Level', value: state.threatLevel, inline: true },
        { name: 'Barrier Protocol', value: state.barrierLevel === 0 ? 'OFF (Normal)' : `LEVEL ${state.barrierLevel}`, inline: true },
        { name: 'Ekonomi RPG', value: state.economyFrozen ? '🔒 Dibekukan' : '🟢 Aktif', inline: true },
        { name: 'Backup Terakhir', value: state.lastBackup || 'Belum ada di sesi ini', inline: false },
      )
      .setTimestamp();
    return interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
