'use strict';
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../db/database');
const cfg = require('../config/game');
const { getCharacter, getRealmInfo } = require('../services/cultivation');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('profile')
    .setDescription('Tampilkan kartu karakter pendekar')
    .addUserOption((o) => o.setName('target').setDescription('Pendekar lain (opsional)')),
  async execute(interaction) {
    const user = interaction.options.getUser('target') || interaction.user;
    const char = getCharacter(user.id);
    if (!char) return interaction.reply({ content: 'Karakter tidak ditemukan.', ephemeral: true });

    const cur = db.prepare('SELECT * FROM currency WHERE character_id = ?').get(char.id);
    const sect = char.sect_id ? db.prepare('SELECT name FROM sects WHERE id = ?').get(char.sect_id) : null;
    const realm = getRealmInfo(char.realm);
    const next = cfg.REALMS.find((r) => r.id === char.realm + 1);
    const fInfo = cfg.FACTIONS[char.faction];

    const embed = new EmbedBuilder()
      .setColor(fInfo ? fInfo.color : 0xC9A227)
      .setTitle(`${char.name} · ${fInfo ? fInfo.name : char.faction}`)
      .addFields(
        { name: 'Realm', value: `${realm.name} (${char.sub_stage} Stage)`, inline: true },
        { name: 'Level / EXP', value: `Lv.${char.level} (${char.exp}/${next ? next.exp : realm.exp})`, inline: true },
        { name: 'Gelar', value: char.title, inline: true },
        { name: 'Reputasi', value: `Martial: ${char.rep_martial} | Faksi: ${char.rep_faction}`, inline: true },
        { name: 'Sekte', value: sect ? sect.name : 'Tidak ada', inline: true },
        { name: 'Mata Uang', value: `${cur.copper} Copper | ${cur.silver} Silver | ${cur.gold} Gold | ${cur.spirit_stones} Spirit Stones`, inline: false },
      )
      .setFooter({ text: `Season ${cfg.SEASON} · Nine Heavens Wulin` });
    return interaction.reply({ embeds: [embed] });
  },
};
