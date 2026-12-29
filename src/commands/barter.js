'use strict';
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('barter')
    .setDescription('Posting penawaran barter/trade barang sungguhan')
    .addStringOption((o) => o.setName('tawaran').setDescription('Barang yang kamu tawarkan').setRequired(true))
    .addStringOption((o) => o.setName('dicari').setDescription('Barang yang kamu cari').setRequired(true))
    .addStringOption((o) => o.setName('catatan').setDescription('Kondisi / syarat tambahan'))
    .addAttachmentOption((o) => o.setName('foto').setDescription('Foto barang (opsional)')),
  async execute(interaction) {
    const tawaran = interaction.options.getString('tawaran', true);
    const dicari = interaction.options.getString('dicari', true);
    const catatan = interaction.options.getString('catatan') || '-';
    const foto = interaction.options.getAttachment('foto');
    const owner = interaction.user;

    const embed = new EmbedBuilder()
      .setColor(0x3498DB)
      .setTitle(`🔁 Penawaran Barter: ${tawaran}`)
      .setImage(foto ? foto.url : null)
      .addFields(
        { name: 'Ditawarkan', value: tawaran, inline: true },
        { name: 'Dicari', value: dicari, inline: true },
        { name: 'Pemilik', value: `${owner}`, inline: true },
        { name: 'Catatan', value: catatan, inline: false },
      )
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('barter_ajukan').setLabel('🤝 Ajukan Barter').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('barter_done').setLabel('✅ Selesai').setStyle(ButtonStyle.Secondary),
    );

    const msg = await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 7 * 24 * 3600 * 1000 });
    col.on('collect', async (btn) => {
      if (btn.customId === 'barter_ajukan') {
        await owner.send(`🤝 **${btn.user.tag}** ingin mengajukan barter untuk **${tawaran}** di ${interaction.channel}.`).catch(() => {});
        return btn.reply({ content: `Permintaan barter dikirim ke ${owner}! Silakan lanjutkan via DM.`, ephemeral: true });
      }
      if (btn.customId === 'barter_done') {
        if (btn.user.id !== owner.id) return btn.reply({ content: 'Hanya pemilik penawaran yang bisa menutup.', ephemeral: true });
        col.stop();
        return btn.update({ content: '✅ Barter selesai.', components: [] });
      }
    });
  },
};
