'use strict';
const db = require('../db/database');
const cfg = require('../config/game');
const { getCharacter, checkCooldown, setCooldown, addExp } = require('./cultivation');

function getCurrency(characterId) {
  return db.prepare('SELECT * FROM currency WHERE character_id = ?').get(characterId);
}

const claimDailyTx = db.transaction((discordId) => {
  const char = getCharacter(discordId);
  if (!char) return { ok: false, message: 'Kamu belum memiliki karakter.' };
  const wait = checkCooldown(char.id, 'daily');
  if (wait > 0) {
    const h = Math.ceil(wait / 3600);
    return { ok: false, message: `Daily sudah diklaim. Coba lagi dalam ~${h} jam.` };
  }

  db.prepare('UPDATE currency SET copper = copper + ? WHERE character_id = ?').run(cfg.DAILY_COPPER, char.id);
  db.prepare('INSERT INTO transactions (character_id, type, delta, reason, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(char.id, 'COPPER', cfg.DAILY_COPPER, 'daily_reward', Math.floor(Date.now() / 1000));
  setCooldown(char.id, 'daily', cfg.DAILY_COOLDOWN_SEC);

  const expRes = addExp(discordId, { source: 'daily', amount: cfg.DAILY_EXP });
  return { ok: true, copper: cfg.DAILY_COPPER, expRes };
});

const buyItemTx = db.transaction((discordId, itemId) => {
  const char = getCharacter(discordId);
  if (!char) return { ok: false, message: 'Kamu belum memiliki karakter.' };
  const item = cfg.SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, message: 'Item tidak ditemukan di shop.' };

  const cur = getCurrency(char.id);
  if (item.priceCopper) {
    if (cur.copper < item.priceCopper) return { ok: false, message: `Copper Coins tidak cukup (butuh ${item.priceCopper}).` };
    db.prepare('UPDATE currency SET copper = copper - ? WHERE character_id = ?').run(item.priceCopper, char.id);
  } else if (item.priceGold) {
    if (cur.gold < item.priceGold) return { ok: false, message: `Gold Taels tidak cukup (butuh ${item.priceGold}).` };
    db.prepare('UPDATE currency SET gold = gold - ? WHERE character_id = ?').run(item.priceGold, char.id);
  }

  db.prepare(`
    INSERT INTO inventory (character_id, item_id, qty, equipped) VALUES (?, ?, 1, 0)
    ON CONFLICT(character_id, item_id) DO UPDATE SET qty = qty + 1
  `).run(char.id, item.id);

  return { ok: true, item };
});

module.exports = { getCurrency, claimDaily: claimDailyTx, buyItem: buyItemTx };
