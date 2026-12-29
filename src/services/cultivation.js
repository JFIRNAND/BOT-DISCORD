'use strict';
const db = require('../db/database');
const cfg = require('../config/game');

const todayStr = () => new Date().toISOString().slice(0, 10);

function getCharacter(discordId) {
  return db.prepare('SELECT * FROM characters WHERE discord_id = ?').get(discordId);
}

function getRealmInfo(realmId) {
  return cfg.REALMS.find((r) => r.id === realmId) || cfg.REALMS[0];
}

function calcSubStage(exp, realmId) {
  const cur = getRealmInfo(realmId);
  const next = cfg.REALMS.find((r) => r.id === realmId + 1);
  if (!next) return 'Peak';
  const ratio = Math.max(0, Math.min(1, (exp - cur.exp) / (next.exp - cur.exp)));
  if (ratio < 0.25) return 'Early';
  if (ratio < 0.5) return 'Middle';
  if (ratio < 0.75) return 'Late';
  return 'Peak';
}

function checkCooldown(characterId, key) {
  const row = db.prepare('SELECT available_at FROM cooldowns WHERE character_id = ? AND key = ?').get(characterId, key);
  const now = Math.floor(Date.now() / 1000);
  if (row && row.available_at > now) return row.available_at - now;
  return 0;
}

function setCooldown(characterId, key, seconds) {
  const availableAt = Math.floor(Date.now() / 1000) + seconds;
  db.prepare(`
    INSERT INTO cooldowns (character_id, key, available_at) VALUES (?, ?, ?)
    ON CONFLICT(character_id, key) DO UPDATE SET available_at = excluded.available_at
  `).run(characterId, key, availableAt);
}

const addExpTx = db.transaction((discordId, { source, amount, cooldownKey, cooldownSec }) => {
  const char = getCharacter(discordId);
  if (!char) return { ok: false, message: 'Kamu belum memiliki karakter. Gunakan `/create-character` terlebih dahulu.' };

  if (cooldownKey && cooldownSec) {
    const wait = checkCooldown(char.id, cooldownKey);
    if (wait > 0) {
      const m = Math.ceil(wait / 60);
      return { ok: false, message: `Cooldown aktif. Coba lagi dalam ${m} menit.` };
    }
  }

  const today = todayStr();
  let dailyExp = char.daily_reset_date === today ? char.daily_exp : 0;
  let dailyChatExp = char.daily_reset_date === today ? char.daily_chat_exp : 0;

  if (dailyExp >= cfg.DAILY_EXP_CAP) {
    return { ok: false, message: `Batas EXP harian (${cfg.DAILY_EXP_CAP}) sudah tercapai.` };
  }
  if (source === 'chat' && dailyChatExp >= cfg.CHAT_EXP_CAP) {
    return { ok: false, message: 'Batas EXP chat harian tercapai.' };
  }

  const gained = Math.min(amount, cfg.DAILY_EXP_CAP - dailyExp);
  const newExp = char.exp + gained;
  dailyExp += gained;
  if (source === 'chat') dailyChatExp += gained;

  let newRealm = char.realm;
  let promoted = false;
  const nextRealm = cfg.REALMS.find((r) => r.id === char.realm + 1);
  if (nextRealm && nextRealm.auto && newExp >= nextRealm.exp) {
    newRealm = nextRealm.id;
    promoted = true;
  }

  const newSub = calcSubStage(newExp, newRealm);
  const newLevel = Math.floor(newExp / 100) + 1;

  db.prepare(`
    UPDATE characters
    SET exp = ?, daily_exp = ?, daily_chat_exp = ?, daily_reset_date = ?, realm = ?, sub_stage = ?, level = ?
    WHERE id = ?
  `).run(newExp, dailyExp, dailyChatExp, today, newRealm, newSub, newLevel, char.id);

  db.prepare('INSERT INTO transactions (character_id, type, delta, reason, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(char.id, 'EXP', gained, source, Math.floor(Date.now() / 1000));

  if (cooldownKey && cooldownSec) setCooldown(char.id, cooldownKey, cooldownSec);

  const realmObj = getRealmInfo(newRealm);
  const nextObj = cfg.REALMS.find((r) => r.id === newRealm + 1);
  return {
    ok: true,
    gained,
    exp: newExp,
    next: nextObj ? nextObj.exp : realmObj.exp,
    realmId: newRealm,
    realmName: realmObj.name,
    realmLabel: `${realmObj.name} (${newSub} Stage)`,
    promoted,
    oldRealmName: promoted ? getRealmInfo(char.realm).name : null,
  };
});

const breakthroughTx = db.transaction((discordId) => {
  const char = getCharacter(discordId);
  if (!char) return { ok: false, message: 'Kamu belum memiliki karakter.' };
  const next = cfg.REALMS.find((r) => r.id === char.realm + 1);
  if (!next) return { ok: false, message: 'Kamu sudah mencapai puncak Heavenly Dao!' };
  if (next.auto) return { ok: false, message: `Realm ${next.name} naik otomatis saat EXP mencapai ${next.exp}.` };
  if (char.exp < next.exp) return { ok: false, message: `EXP belum cukup. Butuh ${next.exp} EXP (saat ini ${char.exp}).` };

  const cur = db.prepare('SELECT spirit_stones FROM currency WHERE character_id = ?').get(char.id);
  const cost = next.stoneCost || 0;
  if (!cur || cur.spirit_stones < cost) {
    return { ok: false, message: `Butuh ${cost} Spirit Stones untuk breakthrough ke ${next.name}.` };
  }

  db.prepare('UPDATE currency SET spirit_stones = spirit_stones - ? WHERE character_id = ?').run(cost, char.id);
  db.prepare('UPDATE characters SET realm = ?, sub_stage = ? WHERE id = ?').run(next.id, 'Early', char.id);
  db.prepare('INSERT INTO transactions (character_id, type, delta, reason, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(char.id, 'SPIRIT_STONES', -cost, `breakthrough:${next.name}`, Math.floor(Date.now() / 1000));

  return { ok: true, realmName: next.name, cost };
});

module.exports = {
  getCharacter,
  getRealmInfo,
  checkCooldown,
  setCooldown,
  addExp: (discordId, opts) => addExpTx(discordId, opts),
  breakthrough: (discordId) => breakthroughTx(discordId),
};
