'use strict';
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const cfg = require('../config/game');
const { addExp } = require('../services/cultivation');

module.exports = {
  data: new SlashCommandBuilder().setName('meditate').setDescription('Bermeditasi untuk menenangkan Qi (+30 EXP, cooldown 24 jam)'),
  async execute(interaction) {
    const res = addExp(interaction.user.id, {
      source: 'meditate',
      amount: cfg.MEDITATE_EXP,
      cooldownKey: 'meditate',
      cooldownSec: cfg.MEDITATE_COOLDOWN_SEC,
    });
    if (!res.ok) return interaction.reply({ content: res.message, ephemeral: true });

    const embed = new EmbedBuilder()
      .setColor(0x3E8E7E)
      .setTitle('🧘 Meditasi Selesai')
      .setDescription(`Pikiranmu tenang, Qi mengalir lancar. **+${res.gained} EXP**`)
      .addFields({ name: 'Realm', value: res.realmLabel, inline: true });
    return interaction.reply({ embeds: [embed] });
  },
};
