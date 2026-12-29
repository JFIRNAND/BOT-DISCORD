'use strict';
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const cfg = require('../config/game');
const { getCharacter } = require('../services/cultivation');
const { getCurrency } = require('../services/economy');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('auction')
    .setDescription('Buka lelang item di Auction House')
    .addStringOption((o) => o.setName('item_nama').setDescription('Nama item yang dilelang').setRequired(true))
    .addIntegerOption((o) => o.setName('harga_awal').setDescription('Harga awal (Copper)').setRequired(true).setMinValue(10)),
  async execute(interaction) {
    const seller = getCharacter(interaction.user.id);
    if (!seller) return interaction.reply({ content: 'Kamu belum memiliki karakter.', ephemeral: true });

    const itemName = interaction.options.getString('item_nama', true);
    let currentBid = interaction.options.getInteger('harga_awal', true);
    let highestBidder = 'Belum ada';

    const makeEmbed = () => new EmbedBuilder()
      .setColor(0xC9A227)
      .setTitle(`🔨 Lelang: ${itemName}`)
      .addFields(
        { name: 'Penjual', value: seller.name, inline: true },
        { name: 'Bid Saat Ini', value: `${currentBid} Copper`, inline: true },
        { name: 'Penawar Tertinggi', value: highestBidder, inline: true },
      )
      .setFooter({ text: 'Klik tombol di bawah untuk menawar (+10 Copper)' });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('auction_bid').setLabel('🔨 Bid (+10 Copper)').setStyle(ButtonStyle.Primary),
    );

    const msg = await interaction.reply({ embeds: [makeEmbed()], components: [row], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 300000 });
    col.on('collect', async (btn) => {
      const bidder = getCharacter(btn.user.id);
      if (!bidder) return btn.reply({ content: 'Buat karakter dulu dengan `/create-character`.', ephemeral: true });
      const cur = getCurrency(bidder.id);
      const nextBid = currentBid + 10;
      if (cur.copper < nextBid) return btn.reply({ content: `Copper tidak cukup (butuh ${nextBid}).`, ephemeral: true });

      currentBid = nextBid;
      highestBidder = bidder.name;
      return btn.update({ embeds: [makeEmbed()], components: [row] });
    });
  },
};
