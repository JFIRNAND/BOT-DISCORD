'use strict';
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('free-games')
    .setDescription('Tampilkan daftar game gratis terbaru (Epic Games, Steam, GOG, dll.)'),
  async execute(interaction) {
    await interaction.deferReply();
    try {
      const res = await fetch('https://www.gamerpower.com/api/giveaways?type=game');
      const data = await res.json();
      const top = Array.isArray(data) ? data.slice(0, 6) : [];
      if (!top.length) return interaction.editReply('Belum ada info game gratis saat ini.');

      const lines = top.map((g) => `• **[${g.title}](${g.open_giveaway_url})**\n  Platform: \`${g.platforms}\` | Nilai: \`${g.worth}\``);
      const embed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setTitle('🎮 Info Game Gratis Terbaru')
        .setDescription(lines.join('\n\n'))
        .setFooter({ text: 'Sumber: GamerPower · Epic, Steam, GOG, dll.' })
        .setTimestamp();
      return interaction.editReply({ embeds: [embed] });
    } catch {
      return interaction.editReply('Gagal mengambil data game gratis. Coba lagi nanti.');
    }
  },
};
