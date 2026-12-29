'use strict';
const fs = require('fs');
const path = require('path');
const { EmbedBuilder } = require('discord.js');

const state = {
  threatLevel: 'NORMAL', // NORMAL | WARNING | HIGH RISK | CRITICAL
  barrierLevel: 0,       // 0 = Off, 1 = Alert, 2 = Defense, 3 = Emergency
  economyFrozen: false,
  recentJoins: [],
  msgTracker: new Map(), // userId -> [timestamps]
  lastBackup: null,
};

const SCAM_PATTERNS = [
  /free\s*nitro/i,
  /discord-?gift/i,
  /steamcommun[il]ty/i,
  /airdrop.*nitro/i,
  /@everyone.*http/i,
];

async function logToSecurity(guild, channelKeyword, title, desc, color = 0xE67E22) {
  if (!guild) return;
  const ch = guild.channels.cache.find((c) => c.name.includes(channelKeyword));
  if (!ch || !ch.isTextBased()) return;
  const embed = new EmbedBuilder().setColor(color).setTitle(title).setDescription(desc).setTimestamp();
  await ch.send({ embeds: [embed] }).catch(() => {});
}

function backupDatabase() {
  try {
    const dbPath = process.env.DB_PATH || path.join(__dirname, '../../data/heavenly.db');
    if (!fs.existsSync(dbPath)) return null;
    const backupDir = path.join(__dirname, '../../backups');
    fs.mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().slice(0, 10);
    const dest = path.join(backupDir, `heavenly-${stamp}.db`);
    fs.copyFileSync(dbPath, dest);
    state.lastBackup = new Date().toISOString();
    return dest;
  } catch {
    return null;
  }
}

async function handleJoinBurst(member) {
  const now = Date.now();
  state.recentJoins = state.recentJoins.filter((t) => now - t < 30000);
  state.recentJoins.push(now);

  if (state.recentJoins.length >= 5) {
    state.threatLevel = 'HIGH RISK';
    await logToSecurity(
      member.guild,
      'raid-alerts',
      '🚨 Raid Alert: Join Burst Terdeteksi',
      `Terdeteksi **${state.recentJoins.length} member bergabung** dalam 30 detik terakhir. Threat Level dinaikkan ke **HIGH RISK**.`,
      0xE74C3C,
    );
  }
}

async function handleMessageSecurity(message) {
  if (!message.guild || message.author.bot) return false;

  // 1. Anti-Scam / Phishing
  if (SCAM_PATTERNS.some((rx) => rx.test(message.content))) {
    await message.delete().catch(() => {});
    if (message.member && message.member.moderatable) {
      await message.member.timeout(10 * 60 * 1000, 'Heavenly Defense: Suspicious scam/phishing link').catch(() => {});
    }
    await logToSecurity(
      message.guild,
      'anti-scam-logs',
      '🛡️ Scam/Phishing Diblokir',
      `Pelaku: ${message.author.tag} (${message.author.id})\nChannel: ${message.channel}\nTindakan: Pesan dihapus & timeout 10 menit.`,
      0xE74C3C,
    );
    return true;
  }

  // 2. Anti-Spam Flood (5 pesan dalam 5 detik)
  const now = Date.now();
  const times = (state.msgTracker.get(message.author.id) || []).filter((t) => now - t < 5000);
  times.push(now);
  state.msgTracker.set(message.author.id, times);

  if (times.length >= 5) {
    state.msgTracker.set(message.author.id, []);
    await message.delete().catch(() => {});
    if (message.member && message.member.moderatable) {
      await message.member.timeout(60 * 1000, 'Heavenly Defense: Message flood').catch(() => {});
    }
    await logToSecurity(
      message.guild,
      'anti-spam-logs',
      '⚠️ Spam Flood Terdeteksi',
      `Pelaku: ${message.author.tag}\nChannel: ${message.channel}\nTindakan: Timeout 1 menit.`,
      0xF39C12,
    );
    return true;
  }
  return false;
}

module.exports = {
  state,
  logToSecurity,
  backupDatabase,
  handleJoinBurst,
  handleMessageSecurity,
};
