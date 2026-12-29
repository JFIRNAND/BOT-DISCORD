'use strict';
const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { logToSecurity } = require('../services/security');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('security-audit')
    .setDescription('Audit role dengan permission berbahaya (Administrator, Ban, ManageRoles)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(interaction) {
    await interaction.guild.roles.fetch();
    const admins = interaction.guild.roles.cache.filter((r) => r.permissions.has(PermissionFlagsBits.Administrator)).map((r) => r.name);
    const banRoles = interaction.guild.roles.cache.filter((r) => !r.permissions.has(PermissionFlagsBits.Administrator) && r.permissions.has(PermissionFlagsBits.BanMembers)).map((r) => r.name);

    const desc = `**Administrator:** ${admins.join(', ') || '-'}\n**BanMembers (non-Admin):** ${banRoles.join(', ') || '-'}`;
    await logToSecurity(interaction.guild, 'permission-audit', '🔍 Hasil Permission Audit', desc, 0x3498DB);

    const embed = new EmbedBuilder().setColor(0x3498DB).setTitle('🔍 Permission Audit').setDescription(desc);
    return interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
