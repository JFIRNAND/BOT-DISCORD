'use strict';
const { SlashCommandBuilder } = require('discord.js');
const { buyItem } = require('../services/economy');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('buy')
    .setDescription('Beli item dari Jade Market')
    .addStringOption((o) => o.setName('item_id').setDescription('ID item dari /shop').setRequired(true)),
  async execute(interaction) {
    const itemId = interaction.options.getString('item_id', true).trim();
    const res = buyItem(interaction.user.id, itemId);
    if (!res.ok) return interaction.reply({ content: res.message, ephemeral: true });
    return interaction.reply({ content: `Berhasil membeli **${res.item.name}**!`, ephemeral: true });
  },
};
