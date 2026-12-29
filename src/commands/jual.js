'use strict';
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('jual')
    .setDescription('Posting iklan jual barang/jasa sungguhan di Jade Market')
    .addStringOption((o) => o.setName('barang').setDescription('Nama barang/jasa').setRequired(true))
    .addStringOption((o) => o.setName('harga').setDescription('Harga (mis. Rp 50.000)').setRequired(true))
    .addStringOption((o) => o.setName('deskripsi').setDescription('Kondisi, lokasi, atau detail').setRequired(true))
    .addAttachmentOption((o) => o.setName('foto').setDescription('Foto barang (opsional)')),
  async execute(interaction) {
    const barang = interaction.options.getString('barang', true);
    const harga = interaction.options.getString('harga', true);
    const deskripsi = interaction.options.getString('deskripsi', true);
    const foto = interaction.options.getAttachment('foto');
    const seller = interaction.user;

    const embed = new EmbedBuilder()
      .setColor(0x2ECC71)
      .setTitle(`🛒 Dijual: ${barang}`)
      .setDescription(deskripsi)
      .setImage(foto ? foto.url : null)
      .addFields(
        { name: 'Harga', value: harga, inline: true },
        { name: 'Penjual', value: `${seller}`, inline: true },
        { name: 'Status', value: '🟢 Tersedia', inline: true },
      )
      .setFooter({ text: 'Klik Minat untuk menghubungi penjual' })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('jual_minat').setLabel('💬 Minat / Hubungi').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('jual_sold').setLabel('✅ Tandai Terjual').setStyle(ButtonStyle.Secondary),
    );

    const msg = await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 7 * 24 * 3600 * 1000 });
    col.on('collect', async (btn) => {
      if (btn.customId === 'jual_minat') {
        await seller.send(`💬 **${btn.user.tag}** berminat dengan barangmu **${barang}** (${harga}) di ${interaction.channel}.`).catch(() => {});
        return btn.reply({ content: `Notifikasi minat sudah dikirim ke ${seller}! Kamu juga bisa langsung DM ${seller}.`, ephemeral: true });
      }
      if (btn.customId === 'jual_sold') {
        if (btn.user.id !== seller.id) return btn.reply({ content: 'Hanya penjual yang bisa menandai terjual.', ephemeral: true });
        col.stop();
        const soldEmbed = EmbedBuilder.from(embed).setColor(0x95A5A6).spliceFields(2, 1, { name: 'Status', value: '🔴 Terjual', inline: true });
        return btn.update({ embeds: [soldEmbed], components: [] });
      }
    });
  },
};
