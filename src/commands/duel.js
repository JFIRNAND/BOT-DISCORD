'use strict';
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const db = require('../db/database');
const { getCharacter } = require('../services/cultivation');
const { advanceQuest } = require('../services/quest');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('duel')
    .setDescription('Tantang pendekar lain berduel di Martial Arena')
    .addUserOption((o) => o.setName('lawan').setDescription('Pendekar yang ditantang').setRequired(true)),
  async execute(interaction) {
    const target = interaction.options.getUser('lawan', true);
    if (target.id === interaction.user.id) return interaction.reply({ content: 'Tidak bisa berduel dengan diri sendiri.', ephemeral: true });
    if (target.bot) return interaction.reply({ content: 'Tidak bisa menantang bot.', ephemeral: true });

    const p1 = getCharacter(interaction.user.id);
    const p2 = getCharacter(target.id);
    if (!p1) return interaction.reply({ content: 'Kamu belum memiliki karakter.', ephemeral: true });
    if (!p2) return interaction.reply({ content: `${target.username} belum memiliki karakter.`, ephemeral: true });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`duel_acc_${interaction.user.id}_${target.id}`).setLabel('Terima Duel').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId(`duel_dec_${interaction.user.id}_${target.id}`).setLabel('Tolak').setStyle(ButtonStyle.Secondary),
    );

    const msg = await interaction.reply({
      content: `${target}, **${p1.name}** menantangmu berduel di **Martial Arena**!`,
      components: [row],
      fetchReply: true,
    });

    const collector = msg.createMessageComponentCollector({ time: 60000 });
    collector.on('collect', async (btn) => {
      if (btn.user.id !== target.id) return btn.reply({ content: 'Tantangan ini bukan untukmu.', ephemeral: true });
      collector.stop();
      if (btn.customId.startsWith('duel_dec_')) {
        return btn.update({ content: `**${p2.name}** menolak tantangan duel.`, components: [] });
      }

      // Simulasi duel berbasis realm + keberuntungan
      const score1 = p1.realm * 15 + Math.floor(Math.random() * 40);
      const score2 = p2.realm * 15 + Math.floor(Math.random() * 40);
      const winner = score1 >= score2 ? p1 : p2;
      const loser = winner.id === p1.id ? p2 : p1;

      db.prepare('UPDATE characters SET rep_martial = rep_martial + 10 WHERE id = ?').run(winner.id);
      db.prepare('UPDATE currency SET copper = copper + 50 WHERE id = ?').run(winner.id);
      advanceQuest(p1.id, 'weekly_duel', 1);
      advanceQuest(p2.id, 'weekly_duel', 1);

      const embed = new EmbedBuilder()
        .setColor(0xE74C3C)
        .setTitle('⚔️ Hasil Duel Martial Arena')
        .setDescription(`**${winner.name}** mengalahkan **${loser.name}**!`)
        .addFields(
          { name: 'Skor', value: `${p1.name}: ${score1} | ${p2.name}: ${score2}`, inline: true },
          { name: 'Hadiah Pemenang', value: '+50 Copper & +10 Martial Rep', inline: true },
        );
      return btn.update({ content: '', embeds: [embed], components: [] });
    });
  },
};
