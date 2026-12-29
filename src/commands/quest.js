'use strict';
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../db/database');
const cfg = require('../config/game');
const { getCharacter } = require('../services/cultivation');
const { getResetKey } = require('../services/quest');

module.exports = {
  data: new SlashCommandBuilder().setName('quest').setDescription('Lihat daftar quest harian dan mingguan'),
  async execute(interaction) {
    const char = getCharacter(interaction.user.id);
    if (!char) return interaction.reply({ content: 'Kamu belum memiliki karakter.', ephemeral: true });

    const lines = cfg.QUESTS.map((q) => {
      const key = getResetKey(q.type);
      const row = db.prepare('SELECT progress, state FROM quest_progress WHERE character_id = ? AND quest_id = ? AND reset_key = ?')
        .get(char.id, q.id, key);
      const prog = row ? row.progress : 0;
      const state = row ? row.state : 'active';
      return `• **${q.title}** (\`${q.id}\`) [${prog}/${q.target}] — *${state}*\n  ${q.desc}`;
    });

    const embed = new EmbedBuilder()
      .setColor(0x5B9BD5)
      .setTitle('Papan Quest Murim')
      .setDescription(lines.join('\n\n'))
      .setFooter({ text: 'Gunakan /quest-claim <quest_id> jika sudah completed' });
    return interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
