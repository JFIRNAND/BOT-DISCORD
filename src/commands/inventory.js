'use strict';
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../db/database');
const cfg = require('../config/game');
const { getCharacter } = require('../services/cultivation');

module.exports = {
  data: new SlashCommandBuilder().setName('inventory').setDescription('Lihat daftar item di inventorimu'),
  async execute(interaction) {
    const char = getCharacter(interaction.user.id);
    if (!char) return interaction.reply({ content: 'Kamu belum memiliki karakter.', ephemeral: true });
    const rows = db.prepare('SELECT item_id, qty FROM inventory WHERE character_id = ?').all(char.id);
    const desc = rows.length
      ? rows.map((r) => {
          const item = cfg.SHOP_ITEMS.find((i) => i.id === r.item_id);
          return `• **${item ? item.name : r.item_id}** ×${r.qty}`;
        }).join('\n')
      : 'Inventori masih kosong. Kunjungi `/shop`.';
    const embed = new EmbedBuilder().setColor(0xC9A227).setTitle(`🎒 Inventori ${char.name}`).setDescription(desc);
    return interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
