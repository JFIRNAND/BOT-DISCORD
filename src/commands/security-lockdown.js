'use strict';
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { state, logToSecurity } = require('../services/security');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('security-lockdown')
    .setDescription('Aktifkan Heavenly Barrier Protocol (Lockdown Darurat)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addIntegerOption((o) =>
      o.setName('level').setDescription('Level 1 (Alert), 2 (Defense), 3 (Emergency)').setRequired(true)
        .addChoices(
          { name: 'Level 1 — Alert', value: 1 },
          { name: 'Level 2 — Defense', value: 2 },
          { name: 'Level 3 — Emergency', value: 3 },
        )),
  async execute(interaction) {
    const level = interaction.options.getInteger('level', true);
    state.barrierLevel = level;
    state.threatLevel = level === 1 ? 'WARNING' : level === 2 ? 'HIGH RISK' : 'CRITICAL';
    state.economyFrozen = level === 3;

    await logToSecurity(
      interaction.guild,
      'incident-reports',
      `🚨 Heavenly Barrier Protocol LEVEL ${level} Diaktifkan`,
      `Diaktifkan oleh: ${interaction.user.tag}\nThreat Level: **${state.threatLevel}**\nEkonomi RPG: ${state.economyFrozen ? 'Dibekukan' : 'Aktif'}`,
      0xE74C3C,
    );
    return interaction.reply({ content: `🛡️ **Heavenly Barrier Protocol LEVEL ${level}** aktif (${state.threatLevel}).`, ephemeral: true });
  },
};
