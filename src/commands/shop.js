'use strict';
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const cfg = require('../config/game');

module.exports = {
  data: new SlashCommandBuilder().setName('shop').setDescription('Lihat daftar item di Jade Market'),
  async execute(interaction) {
    const lines = cfg.SHOP_ITEMS.map((i) => {
      const price = i.priceCopper ? `${i.priceCopper} Copper` : `${i.priceGold} Gold`;
      return `• **${i.name}** (\`${i.id}\`) [${i.rarity}] — **${price}**`;
    });
    const embed = new EmbedBuilder()
      .setColor(0xC9A227)
      .setTitle('Jade Market — Toko Item')
      .setDescription(lines.join('\n'))
      .setFooter({ text: 'Gunakan /buy <item_id> untuk membeli' });
    return interaction.reply({ embeds: [embed] });
  },
};
