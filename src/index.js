'use strict';
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client, Collection, GatewayIntentBits, Events, EmbedBuilder, AttachmentBuilder, ChannelType } = require('discord.js');
const cfg = require('./config/game');
const { addExp, getCharacter } = require('./services/cultivation');
const { buyItem, claimDaily, getCurrency } = require('./services/economy');
const { advanceQuest } = require('./services/quest');
const { createBanner } = require('./utils/banner');
const { backupDatabase, handleJoinBurst, handleMessageSecurity } = require('./services/security');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages],
});

client.commands = new Collection();
const cmdDir = path.join(__dirname, 'commands');
for (const file of fs.readdirSync(cmdDir).filter((f) => f.endsWith('.js'))) {
  const cmd = require(path.join(cmdDir, file));
  client.commands.set(cmd.data.name, cmd);
}

client.once(Events.ClientReady, () => {
  console.log(`Heavenly System online sebagai ${client.user.tag}`);

  const checkFreeGames = async () => {
    try {
      const cacheFile = path.join(__dirname, '../data/posted_games.json');
      let posted = [];
      if (fs.existsSync(cacheFile)) posted = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));

      const res = await fetch('https://www.gamerpower.com/api/giveaways?type=game');
      const data = await res.json();
      if (!Array.isArray(data)) return;

      const fresh = data.filter((g) => !posted.includes(g.id)).slice(0, 3);
      if (!fresh.length) return;

      for (const guild of client.guilds.cache.values()) {
        const ch = guild.channels.cache.find((c) => c.name.includes('free-games'));
        if (!ch || !ch.isTextBased()) continue;
        for (const g of fresh) {
          const emb = new EmbedBuilder()
            .setColor(0x2ECC71)
            .setTitle(`🎁 Game Gratis: ${g.title}`)
            .setURL(g.open_giveaway_url)
            .setThumbnail(g.thumbnail)
            .setDescription(g.description)
            .addFields(
              { name: 'Platform', value: g.platforms, inline: true },
              { name: 'Harga Normal', value: g.worth, inline: true },
            )
            .setFooter({ text: 'Auto-Update · GamerPower' })
            .setTimestamp();
          await ch.send({ embeds: [emb] }).catch(() => {});
        }
      }
      fresh.forEach((g) => posted.push(g.id));
      fs.writeFileSync(cacheFile, JSON.stringify(posted.slice(-200)));
    } catch {}
  };

  checkFreeGames();
  setInterval(checkFreeGames, 6 * 60 * 60 * 1000); // cek otomatis tiap 6 jam

  backupDatabase();
  setInterval(backupDatabase, 24 * 60 * 60 * 1000); // backup SQLite harian
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isStringSelectMenu() && interaction.customId === 'shop_buy_menu') {
    const itemId = interaction.values[0];
    const res = buyItem(interaction.user.id, itemId);
    if (!res.ok) return interaction.reply({ content: res.message, ephemeral: true });
    return interaction.reply({ content: `Berhasil membeli **${res.item.name}**! Cek di \`/inventory\`.`, ephemeral: true });
  }

  if (interaction.isButton()) {
    if (!interaction.member) return;
    if (interaction.customId === 'market_wallet') {
      const char = getCharacter(interaction.user.id);
      if (!char) return interaction.reply({ content: 'Kamu belum memiliki karakter.', ephemeral: true });
      const cur = getCurrency(char.id);
      return interaction.reply({
        content: `💰 **Saldo ${char.name}**: ${cur.copper} Copper | ${cur.silver} Silver | ${cur.gold} Gold | ${cur.spirit_stones} Spirit Stones`,
        ephemeral: true,
      });
    }
    if (interaction.customId === 'market_daily') {
      const res = claimDaily(interaction.user.id);
      if (!res.ok) return interaction.reply({ content: res.message, ephemeral: true });
      return interaction.reply({ content: `🎁 Klaim harian berhasil: **+${res.copper} Copper**!`, ephemeral: true });
    }
    if (interaction.customId === 'verify_member') {
      const verified = interaction.guild.roles.cache.find((r) => r.name === 'Verified Member');
      const newcomer = interaction.guild.roles.cache.find((r) => r.name === 'New Disciple');
      if (verified) await interaction.member.roles.add(verified).catch(() => {});
      if (newcomer) await interaction.member.roles.add(newcomer).catch(() => {});
      return interaction.reply({
        content: 'Verifikasi berhasil! Kamu kini menjadi **Verified Member**. Silakan lanjut ke `#⚔️・create-character` untuk membuat karakter pendekarmu.',
        ephemeral: true,
      });
    }
    if (interaction.customId === 'create_ticket') {
      const thread = await interaction.channel.threads.create({
        name: `tiket-${interaction.user.username}`,
        type: ChannelType.PrivateThread,
        reason: 'Support ticket',
      });
      await thread.members.add(interaction.user.id);
      await thread.send(`Halo ${interaction.user}, silakan jelaskan kendala atau laporanmu di sini. Staff akan segera merespons.`);
      return interaction.reply({ content: `Tiket dibuat: ${thread}`, ephemeral: true });
    }
    if (interaction.customId.startsWith('role_')) {
      const roleName = interaction.customId.slice(5);
      const role = interaction.guild.roles.cache.find((r) => r.name === roleName);
      if (!role) return interaction.reply({ content: `Role ${roleName} tidak ditemukan.`, ephemeral: true });
      const has = interaction.member.roles.cache.has(role.id);
      if (has) {
        await interaction.member.roles.remove(role).catch(() => {});
        return interaction.reply({ content: `Role **${roleName}** dilepas.`, ephemeral: true });
      }
      await interaction.member.roles.add(role).catch(() => {});
      return interaction.reply({ content: `Role **${roleName}** dipasang.`, ephemeral: true });
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;
  const cmd = client.commands.get(interaction.commandName);
  if (!cmd) return;
  try {
    await cmd.execute(interaction);
  } catch (err) {
    console.error(err);
    const msg = { content: 'Terjadi kesalahan pada Heavenly System.', ephemeral: true };
    if (interaction.replied || interaction.deferred) await interaction.followUp(msg).catch(() => {});
    else await interaction.reply(msg).catch(() => {});
  }
});

// Passive chat EXP + Anti-Spam/Anti-Scam
client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot || !message.guild) return;
  const blocked = await handleMessageSecurity(message);
  if (blocked) return;
  if (message.content.length < cfg.CHAT_MIN_LENGTH) return;
  const res = addExp(message.author.id, {
    source: 'chat',
    amount: cfg.CHAT_EXP_AMOUNT,
    cooldownKey: 'chat_exp',
    cooldownSec: cfg.CHAT_COOLDOWN_SEC,
  });
  if (res.ok) {
    const char = getCharacter(message.author.id);
    if (char) advanceQuest(char.id, 'daily_chat', 1);
  }
});

// Auto-role Wanderer + welcome banner + Anti-Raid join burst
client.on(Events.GuildMemberAdd, async (member) => {
  await handleJoinBurst(member);
  const wanderer = member.guild.roles.cache.find((r) => r.name === 'Wanderer');
  if (wanderer) await member.roles.add(wanderer).catch(() => {});
  const ch = member.guild.channels.cache.find((c) => c.name.includes('welcome'));
  if (ch && ch.isTextBased()) {
    const buf = await createBanner(member, 'welcome').catch(() => null);
    const files = buf ? [new AttachmentBuilder(buf, { name: 'welcome.png' })] : [];
    const embed = new EmbedBuilder()
      .setColor(0xC9A227)
      .setDescription(`Selamat datang, ${member}! Mulai dari **#📘・server-rules**, verifikasi di **#✅・verification**, lalu buat karakter di **#⚔️・create-character**.`)
      .setImage(buf ? 'attachment://welcome.png' : null);
    await ch.send({ content: `Selamat datang ${member}!`, embeds: [embed], files }).catch(() => {});
  }
});

// Farewell banner saat member keluar
client.on(Events.GuildMemberRemove, async (member) => {
  const ch = member.guild.channels.cache.find((c) => c.name.includes('farewell'));
  if (ch && ch.isTextBased()) {
    const buf = await createBanner(member, 'farewell').catch(() => null);
    const files = buf ? [new AttachmentBuilder(buf, { name: 'farewell.png' })] : [];
    const embed = new EmbedBuilder()
      .setColor(0x9E2A2B)
      .setDescription(`**${member.user.tag}** telah meninggalkan Nine Heavens Wulin.`)
      .setImage(buf ? 'attachment://farewell.png' : null);
    await ch.send({ embeds: [embed], files }).catch(() => {});
  }
});

const db = require('./db/database');
db.ready.then(() => {
  console.log('Database SQLite (sql.js) siap.');
  client.login(process.env.DISCORD_TOKEN);
});
