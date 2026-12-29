'use strict';
const { SlashCommandBuilder } = require('discord.js');
const { claimQuest } = require('../services/quest');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('quest-claim')
    .setDescription('Klaim hadiah quest yang sudah selesai')
    .addStringOption((o) => o.setName('quest_id').setDescription('ID quest dari /quest').setRequired(true)),
  async execute(interaction) {
    const questId = interaction.options.getString('quest_id', true).trim();
    const res = claimQuest(interaction.user.id, questId);
    if (!res.ok) return interaction.reply({ content: res.message, ephemeral: true });
    return interaction.reply({ content: `Quest **${res.quest.title}** diklaim! (+${res.quest.rewardExp} EXP)`, ephemeral: true });
  },
};
