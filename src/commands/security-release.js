'use strict';
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { state, logToSecurity } = require('../services/security');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('security-release')
    .setDescription('Nonaktifkan Heavenly Barrier Protocol dan kembalikan ke Normal')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(interaction) {
    state.barrierLevel = 0;
    state.threatLevel = 'NORMAL';
    state.economyFrozen = false;
    await logToSecurity(
      interaction.guild,
      'incident-reports',
      '✅ Heavenly Barrier Protocol Dinonaktifkan',
      `Dilepas oleh: ${interaction.user.tag}. Status kembali **NORMAL**.`,
      0x2ECC71,
    );
    return interaction.reply({ content: '✅ Lockdown dilepas. Status server kembali **NORMAL**.', ephemeral: true });
  },
};
