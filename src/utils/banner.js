'use strict';
const path = require('path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');

async function createBanner(member, type = 'welcome') {
  const isWelcome = type === 'welcome';
  const width = 1024;
  const height = 400;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // 1. Background image
  const bgPath = path.join(__dirname, '../../assets', isWelcome ? 'welcome-banner.jpg' : 'farewell-banner.jpg');
  const bg = await loadImage(bgPath);
  ctx.drawImage(bg, 0, 0, width, height);

  // Dark overlay agar teks jelas
  ctx.fillStyle = 'rgba(14, 12, 12, 0.50)';
  ctx.fillRect(0, 0, width, height);

  // Border tipis emas/merah
  const accent = isWelcome ? '#C9A227' : '#9E2A2B';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, width - 24, height - 24);

  // 2. Avatar bulat di tengah atas
  const avatarUrl = member.user.displayAvatarURL({ extension: 'png', size: 256 });
  const avatar = await loadImage(avatarUrl);
  const cx = width / 2;
  const cy = 125;
  const r = 72;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.closePath();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(avatar, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  // 3. Teks Koya-style
  ctx.textAlign = 'center';

  ctx.fillStyle = accent;
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(isWelcome ? 'WELCOME TO NINE HEAVENS WULIN' : 'FAREWELL FROM WULIN', cx, 245);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText(member.user.username, cx, 300);

  ctx.fillStyle = '#D8D4C8';
  ctx.font = '24px sans-serif';
  const sub = isWelcome
    ? `Pendekar ke-${member.guild.memberCount}`
    : `Tersisa ${member.guild.memberCount} pendekar`;
  ctx.fillText(sub, cx, 345);

  return canvas.toBuffer('image/png');
}

module.exports = { createBanner };
