'use strict';
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../db/database');
const { getRealmInfo } = require('../services/cultivation');

module.exports = {
  data: new SlashCommandBuilder().setName('leaderboard').setDescription('Lihat peringkat 10 pendekar terkuat'),
  async execute(interaction) {
    const rows = db.prepare('SELECT name, faction, realm, exp FROM characters ORDER BY exp DESC LIMIT 10').all();
    const desc = rows.length
      ? rows.map((r, i) => `**${i + 1}. ${r.name}** (${r.faction}) — ${getRealmInfo(r.realm).name} · ${r.exp} EXP`).join('\n')
      : 'Belum ada pendekar terdaftar.';
    const embed = new EmbedBuilder().setColor(0xC9A227).setTitle('Peringkat Nine Heavens Wulin').setDescription(desc);
    return interaction.reply({ embeds: [embed] });
  },
};
