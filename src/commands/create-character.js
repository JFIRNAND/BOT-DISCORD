'use strict';
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../db/database');
const cfg = require('../config/game');

const createChar = db.transaction((discordId, name, faction) => {
  const existing = db.prepare('SELECT id FROM characters WHERE discord_id = ?').get(discordId);
  if (existing) return { ok: false, message: 'Kamu sudah memiliki karakter.' };

  const nameTaken = db.prepare('SELECT id FROM characters WHERE name = ?').get(name);
  if (nameTaken) return { ok: false, message: 'Nama karakter sudah digunakan pendekar lain.' };

  const now = Math.floor(Date.now() / 1000);
  db.prepare('INSERT OR IGNORE INTO users (discord_id, created_at) VALUES (?, ?)').run(discordId, now);
  const info = db.prepare('INSERT INTO characters (discord_id, name, faction) VALUES (?, ?, ?)').run(discordId, name, faction);
  const charId = info.lastInsertRowid;

  db.prepare('INSERT INTO attributes (character_id) VALUES (?)').run(charId);
  db.prepare('INSERT INTO currency (character_id) VALUES (?)').run(charId);
  return { ok: true, charId };
});

module.exports = {
  data: new SlashCommandBuilder()
    .setName('create-character')
    .setDescription('Buat karakter pendekar Murim dan pilih faksimu')
    .addStringOption((o) => o.setName('nama').setDescription('Nama pendekar (3-24 karakter)').setRequired(true).setMinLength(3).setMaxLength(24))
    .addStringOption((o) =>
      o.setName('faksi').setDescription('Pilih faksi utama').setRequired(true)
        .addChoices(
          { name: 'Orthodox Alliance (正道)', value: 'Orthodox' },
          { name: 'Unorthodox Alliance (邪道)', value: 'Unorthodox' },
          { name: 'Demonic Cult (魔教)', value: 'Demonic' },
        )),
  async execute(interaction) {
    const nama = interaction.options.getString('nama', true).trim();
    const faksi = interaction.options.getString('faksi', true);
    const res = createChar(interaction.user.id, nama, faksi);
    if (!res.ok) return interaction.reply({ content: res.message, ephemeral: true });

    // Pasang role faksi & Mortal Realm jika ada di server
    if (interaction.member) {
      const roleNames = [faksi, 'Mortal Realm'];
      for (const rn of roleNames) {
        const r = interaction.guild.roles.cache.find((x) => x.name === rn);
        if (r) await interaction.member.roles.add(r).catch(() => {});
      }
      const wanderer = interaction.guild.roles.cache.find((x) => x.name === 'Wanderer');
      if (wanderer) await interaction.member.roles.remove(wanderer).catch(() => {});
    }

    const fInfo = cfg.FACTIONS[faksi];
    const embed = new EmbedBuilder()
      .setColor(fInfo.color)
      .setTitle(`Pendekar Baru: ${nama}`)
      .setDescription(`Selamat datang di **Nine Heavens Wulin**! Kamu telah bergabung dengan **${fInfo.name}**.`)
      .addFields(
        { name: 'Realm Awal', value: 'Mortal Realm (Early Stage)', inline: true },
        { name: 'Bonus Faksi', value: fInfo.bonus, inline: true },
      )
      .setFooter({ text: `Season ${cfg.SEASON} · Nine Heavens Wulin` });
    return interaction.reply({ embeds: [embed] });
  },
};
