'use strict';
const db = require('../db/database');
const cfg = require('../config/game');
const { getCharacter } = require('./cultivation');

const createSectTx = db.transaction((discordId, name) => {
  const char = getCharacter(discordId);
  if (!char) return { ok: false, message: 'Kamu belum memiliki karakter.' };
  if (char.sect_id) return { ok: false, message: 'Kamu sudah tergabung dalam sekte.' };
  if (char.realm < cfg.SECT_CREATE_MIN_REALM) {
    return { ok: false, message: 'Minimal realm Golden Core untuk mendirikan sekte.' };
  }

  const cur = db.prepare('SELECT gold, spirit_stones FROM currency WHERE character_id = ?').get(char.id);
  if (cur.gold < cfg.SECT_CREATE_GOLD || cur.spirit_stones < cfg.SECT_CREATE_SPIRIT_STONES) {
    return { ok: false, message: `Butuh ${cfg.SECT_CREATE_GOLD} Gold Taels & ${cfg.SECT_CREATE_SPIRIT_STONES} Spirit Stones.` };
  }

  const exists = db.prepare('SELECT id FROM sects WHERE name = ?').get(name);
  if (exists) return { ok: false, message: 'Nama sekte sudah digunakan.' };

  const now = Math.floor(Date.now() / 1000);
  db.prepare('UPDATE currency SET gold = gold - ?, spirit_stones = spirit_stones - ? WHERE character_id = ?')
    .run(cfg.SECT_CREATE_GOLD, cfg.SECT_CREATE_SPIRIT_STONES, char.id);

  const info = db.prepare('INSERT INTO sects (name, faction, leader_id, created_at) VALUES (?, ?, ?, ?)')
    .run(name, char.faction, char.id, now);
  const sectId = info.lastInsertRowid;

  db.prepare('INSERT INTO sect_members (sect_id, character_id, role, joined_at) VALUES (?, ?, ?, ?)')
    .run(sectId, char.id, 'Master', now);
  db.prepare('UPDATE characters SET sect_id = ? WHERE id = ?').run(sectId, char.id);

  return { ok: true, sectId, name, faction: char.faction };
});

module.exports = { createSect: createSectTx };
