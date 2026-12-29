'use strict';
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const db = require('../db/database');
const { getCharacter } = require('../services/cultivation');
const { getCurrency } = require('../services/economy');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('trade')
    .setDescription('Kirim penawaran transfer Copper Coins ke pendekar lain')
    .addUserOption((o) => o.setName('penerima').setDescription('Pendekar tujuan').setRequired(true))
    .addIntegerOption((o) => o.setName('copper').setDescription('Jumlah Copper Coins').setRequired(true).setMinValue(1)),
  async execute(interaction) {
    const target = interaction.options.getUser('penerima', true);
    const amount = interaction.options.getInteger('copper', true);
    if (target.id === interaction.user.id || target.bot) {
      return interaction.reply({ content: 'Target tidak valid.', ephemeral: true });
    }

    const p1 = getCharacter(interaction.user.id);
    const p2 = getCharacter(target.id);
    if (!p1 || !p2) return interaction.reply({ content: 'Kedua pihak harus memiliki karakter.', ephemeral: true });

    const cur1 = getCurrency(p1.id);
    if (cur1.copper < amount) return interaction.reply({ content: 'Copper Coins tidak cukup.', ephemeral: true });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('trade_ok').setLabel('Terima Trade').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('trade_no').setLabel('Tolak').setStyle(ButtonStyle.Danger),
    );
    const embed = new EmbedBuilder()
      .setColor(0x3E8E7E)
      .setTitle('🔁 Penawaran Trade')
      .setDescription(`**${p1.name}** ingin mengirim **${amount} Copper Coins** kepada **${p2.name}**.`);

    const msg = await interaction.reply({ content: `${target}`, embeds: [embed], components: [row], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60000 });
    col.on('collect', async (btn) => {
      if (btn.user.id !== target.id) return btn.reply({ content: 'Penawaran ini bukan untukmu.', ephemeral: true });
      col.stop();
      if (btn.customId === 'trade_no') return btn.update({ content: 'Trade ditolak.', embeds: [], components: [] });

      db.prepare('UPDATE currency SET copper = copper - ? WHERE character_id = ?').run(amount, p1.id);
      db.prepare('UPDATE currency SET copper = copper + ? WHERE character_id = ?').run(amount, p2.id);
      return btn.update({ content: `Trade selesai! **${p2.name}** menerima **${amount} Copper Coins**.`, embeds: [], components: [] });
    });
  },
};
