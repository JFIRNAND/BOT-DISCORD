'use strict';
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('lelang')
    .setDescription('Buka lelang barang sungguhan di Auction House')
    .addStringOption((o) => o.setName('barang').setDescription('Nama barang yang dilelang').setRequired(true))
    .addIntegerOption((o) => o.setName('harga_awal').setDescription('Harga awal (Rupiah, mis. 50000)').setRequired(true).setMinValue(1000))
    .addIntegerOption((o) => o.setName('kelipatan').setDescription('Kelipatan bid (mis. 5000)').setRequired(true).setMinValue(1000))
    .addIntegerOption((o) => o.setName('durasi_menit').setDescription('Durasi lelang dalam menit (mis. 60)').setRequired(true).setMinValue(1).setMaxValue(10080))
    .addAttachmentOption((o) => o.setName('foto').setDescription('Foto barang (opsional)')),
  async execute(interaction) {
    const barang = interaction.options.getString('barang', true);
    let currentBid = interaction.options.getInteger('harga_awal', true);
    const step = interaction.options.getInteger('kelipatan', true);
    const durasiMenit = interaction.options.getInteger('durasi_menit', true);
    const endUnix = Math.floor(Date.now() / 1000) + durasiMenit * 60;
    const foto = interaction.options.getAttachment('foto');
    const seller = interaction.user;
    let highestUser = null;

    const fmt = (n) => `Rp ${n.toLocaleString('id-ID')}`;
    const makeEmbed = () => new EmbedBuilder()
      .setColor(0xC9A227)
      .setTitle(`🔨 Lelang: ${barang}`)
      .setImage(foto ? foto.url : null)
      .addFields(
        { name: 'Penjual', value: `${seller}`, inline: true },
        { name: 'Bid Tertinggi', value: fmt(currentBid), inline: true },
        { name: 'Penawar', value: highestUser ? `${highestUser}` : 'Belum ada', inline: true },
        { name: 'Berakhir', value: `<t:${endUnix}:R>`, inline: true },
      )
      .setFooter({ text: `Kelipatan bid: ${fmt(step)} · Durasi: ${durasiMenit} menit` })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('lelang_bid').setLabel(`🔨 Bid (+${fmt(step)})`).setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('lelang_close').setLabel('🔒 Tutup Lelang').setStyle(ButtonStyle.Danger),
    );

    const msg = await interaction.reply({ embeds: [makeEmbed()], components: [row], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: durasiMenit * 60 * 1000 });
    col.on('collect', async (btn) => {
      if (btn.customId === 'lelang_bid') {
        if (btn.user.id === seller.id) return btn.reply({ content: 'Penjual tidak bisa menawar barang sendiri.', ephemeral: true });
        if (highestUser) currentBid += step;
        highestUser = btn.user;
        return btn.update({ embeds: [makeEmbed()], components: [row] });
      }
      if (btn.customId === 'lelang_close') {
        if (btn.user.id !== seller.id) return btn.reply({ content: 'Hanya penjual yang bisa menutup lelang.', ephemeral: true });
        col.stop('manual');
      }
    });

    col.on('end', async () => {
      const winText = highestUser ? `Pemenang: ${highestUser} dengan **${fmt(currentBid)}**!` : 'Lelang berakhir tanpa penawar.';
      await msg.edit({ content: `🔒 **Lelang Berakhir.** ${winText}`, embeds: [makeEmbed()], components: [] }).catch(() => {});
    });
  },
};
