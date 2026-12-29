'use strict';
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dbPath = process.env.DB_PATH || path.join(__dirname, '../../data/heavenly.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

// Helper kompatibilitas transaksi seperti better-sqlite3
db.transaction = (fn) => (...args) => {
  db.exec('BEGIN');
  try {
    const res = fn(...args);
    db.exec('COMMIT');
    return res;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
};

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    discord_id TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL,
    banned_flag INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS characters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    discord_id TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL UNIQUE,
    faction TEXT NOT NULL,
    sect_id INTEGER,
    realm INTEGER NOT NULL DEFAULT 1,
    sub_stage TEXT NOT NULL DEFAULT 'Early',
    level INTEGER NOT NULL DEFAULT 1,
    exp INTEGER NOT NULL DEFAULT 0,
    daily_exp INTEGER NOT NULL DEFAULT 0,
    daily_chat_exp INTEGER NOT NULL DEFAULT 0,
    daily_reset_date TEXT NOT NULL DEFAULT '',
    rep_martial INTEGER NOT NULL DEFAULT 0,
    rep_faction INTEGER NOT NULL DEFAULT 0,
    title TEXT NOT NULL DEFAULT 'Rising Disciple',
    status TEXT NOT NULL DEFAULT 'Active',
    FOREIGN KEY (discord_id) REFERENCES users(discord_id)
  );

  CREATE TABLE IF NOT EXISTS attributes (
    character_id INTEGER PRIMARY KEY,
    strength INTEGER NOT NULL DEFAULT 10,
    agility INTEGER NOT NULL DEFAULT 10,
    vitality INTEGER NOT NULL DEFAULT 10,
    intelligence INTEGER NOT NULL DEFAULT 10,
    martial_power INTEGER NOT NULL DEFAULT 10,
    spiritual_energy INTEGER NOT NULL DEFAULT 10,
    luck INTEGER NOT NULL DEFAULT 5,
    FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS currency (
    character_id INTEGER PRIMARY KEY,
    copper INTEGER NOT NULL DEFAULT 100,
    silver INTEGER NOT NULL DEFAULT 0,
    gold INTEGER NOT NULL DEFAULT 0,
    spirit_stones INTEGER NOT NULL DEFAULT 0,
    crystals INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS inventory (
    character_id INTEGER NOT NULL,
    item_id TEXT NOT NULL,
    qty INTEGER NOT NULL DEFAULT 1,
    equipped INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (character_id, item_id),
    FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS sects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    faction TEXT NOT NULL,
    leader_id INTEGER NOT NULL,
    level INTEGER NOT NULL DEFAULT 1,
    treasury_gold INTEGER NOT NULL DEFAULT 0,
    reputation INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sect_members (
    sect_id INTEGER NOT NULL,
    character_id INTEGER NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'Member',
    joined_at INTEGER NOT NULL,
    PRIMARY KEY (sect_id, character_id),
    FOREIGN KEY (sect_id) REFERENCES sects(id) ON DELETE CASCADE,
    FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS quest_progress (
    character_id INTEGER NOT NULL,
    quest_id TEXT NOT NULL,
    progress INTEGER NOT NULL DEFAULT 0,
    state TEXT NOT NULL DEFAULT 'active',
    reset_key TEXT NOT NULL,
    PRIMARY KEY (character_id, quest_id, reset_key),
    FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    character_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    delta INTEGER NOT NULL,
    reason TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS cooldowns (
    character_id INTEGER NOT NULL,
    key TEXT NOT NULL,
    available_at INTEGER NOT NULL,
    PRIMARY KEY (character_id, key),
    FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
  );
`);

module.exports = db;
