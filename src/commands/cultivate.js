'use strict';
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const cfg = require('../config/game');
const { addExp, getCharacter } = require('../services/cultivation');
const { advanceQuest } = require('../services/quest');

module.exports = {
  data: new SlashCommandBuilder().setName('cultivate').setDescription('Berkultivasi untuk menambah EXP (cooldown 4 jam)'),
  async execute(interaction) {
    const res = addExp(interaction.user.id, {
      source: 'cultivate',
      amount: cfg.CULTIVATE_EXP,
      cooldownKey: 'cultivate',
      cooldownSec: cfg.CULTIVATE_COOLDOWN_SEC,
    });
    if (!res.ok) return interaction.reply({ content: res.message, ephemeral: true });

    const char = getCharacter(interaction.user.id);
    if (char) advanceQuest(char.id, 'daily_cultivate', 1);

    if (res.promoted && interaction.member) {
      const oldR = interaction.guild.roles.cache.find((r) => r.name === res.oldRealmName);
      const newR = interaction.guild.roles.cache.find((r) => r.name === res.realmName);
      if (oldR) await interaction.member.roles.remove(oldR).catch(() => {});
      if (newR) await interaction.member.roles.add(newR).catch(() => {});
    }

    const embed = new EmbedBuilder()
      .setColor(0xC9A227)
      .setTitle(res.promoted ? `Breakthrough! ${res.realmName}` : 'Kultivasi Selesai')
      .setDescription(`Qi mengalir dalam meridianmu. **+${res.gained} EXP**`)
      .addFields(
        { name: 'Realm', value: res.realmLabel, inline: true },
        { name: 'EXP', value: `${res.exp}/${res.next}`, inline: true },
      );
    return interaction.reply({ embeds: [embed] });
  },
};
