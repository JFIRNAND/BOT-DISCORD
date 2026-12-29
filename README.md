# Heavenly System (`IGRIS`) — Living Murim Discord Bot

Bot Discord RPG & Manajemen Komunitas bertema dunia **Murim / Wuxia** menggunakan `discord.js` v14, `node:sqlite` (bawaan Node.js 24), dan `@napi-rs/canvas`.

## Fitur Utama
- **Onboarding & Proteksi**: Auto-role `Wanderer`, Welcome & Farewell banner bergaya Koya (`@napi-rs/canvas`), tombol verifikasi, pemilihan role (Minat, Ping, Gender, Faksi), dan tombol Support Ticket (Private Thread).
- **Sistem RPG Murim**: `/create-character`, `/profile`, `/cultivate`, `/meditate`, `/breakthrough` (16 Realm), `/daily`, `/quest`, `/quest-claim`, `/duel`, `/leaderboard`, `/sect-create`.
- **RPG Market & Real Marketplace**:
  - RPG: `/shop`, `/buy`, `/inventory`, `/trade`, `/auction`.
  - Barang Sungguhan: `/jual`, `/barter`, `/lelang` (mendukung lampiran foto & durasi lelang).
- **Auto Free Games**: `/free-games` & pembaruan otomatis game gratis (Epic Games, Steam, GOG, dll.) setiap 6 jam.
- **Heavenly Defense System**: Anti-Raid (join burst), Anti-Spam (flood), Anti-Scam/Phishing, backup SQLite harian, `/security-status`, `/security-lockdown`, `/security-release`, `/security-audit`.

## Persiapan & Menjalankan Secara Lokal
1. Pastikan **Node.js 24+** terpasang (untuk `node:sqlite` bawaan) dan aktifkan **Server Members Intent** di Discord Developer Portal.
2. Salin `.env.example` menjadi `.env` dan isi `DISCORD_TOKEN` serta `CLIENT_ID` (dan `GUILD_ID` opsional).
3. Jalankan:
   ```bash
   npm install
   node deploy-commands.js --global
   npm start
   ```

## Hosting 24/7
- **Docker / Railway / Fly.io**: Gunakan `Dockerfile` yang tersedia dan atur `DISCORD_TOKEN` serta `CLIENT_ID` di **Environment Variables**. Pasang persistent volume pada folder `data/` agar database SQLite tidak ter-reset.
- **VPS (PM2)**:
  ```bash
  npm install -g pm2
  pm2 start ecosystem.config.js
  pm2 save
  ```
