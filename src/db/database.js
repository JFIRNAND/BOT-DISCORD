'use strict';
const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const dbPath = process.env.DB_PATH || path.join(__dirname, '../../data/heavenly.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

let rawDb = null;

function save() {
  if (!rawDb) return;
  fs.writeFileSync(dbPath, Buffer.from(rawDb.export()));
}

const SCHEMA = `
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
    status TEXT NOT NULL DEFAULT 'Active'
  );
  CREATE TABLE IF NOT EXISTS attributes (
    character_id INTEGER PRIMARY KEY,
    strength INTEGER NOT NULL DEFAULT 10,
    agility INTEGER NOT NULL DEFAULT 10,
    vitality INTEGER NOT NULL DEFAULT 10,
    intelligence INTEGER NOT NULL DEFAULT 10,
    martial_power INTEGER NOT NULL DEFAULT 10,
    spiritual_energy INTEGER NOT NULL DEFAULT 10,
    luck INTEGER NOT NULL DEFAULT 5
  );
  CREATE TABLE IF NOT EXISTS currency (
    character_id INTEGER PRIMARY KEY,
    copper INTEGER NOT NULL DEFAULT 100,
    silver INTEGER NOT NULL DEFAULT 0,
    gold INTEGER NOT NULL DEFAULT 0,
    spirit_stones INTEGER NOT NULL DEFAULT 0,
    crystals INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS inventory (
    character_id INTEGER NOT NULL,
    item_id TEXT NOT NULL,
    qty INTEGER NOT NULL DEFAULT 1,
    equipped INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (character_id, item_id)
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
    PRIMARY KEY (sect_id, character_id)
  );
  CREATE TABLE IF NOT EXISTS quest_progress (
    character_id INTEGER NOT NULL,
    quest_id TEXT NOT NULL,
    progress INTEGER NOT NULL DEFAULT 0,
    state TEXT NOT NULL DEFAULT 'active',
    reset_key TEXT NOT NULL,
    PRIMARY KEY (character_id, quest_id, reset_key)
  );
  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    character_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    delta INTEGER NOT NULL,
    reason TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS cooldowns (
    character_id INTEGER NOT NULL,
    key TEXT NOT NULL,
    available_at INTEGER NOT NULL,
    PRIMARY KEY (character_id, key)
  );
`;

const db = {
  ready: initSqlJs().then((SQL) => {
    const fileBuf = fs.existsSync(dbPath) ? fs.readFileSync(dbPath) : null;
    rawDb = fileBuf ? new SQL.Database(fileBuf) : new SQL.Database();
    rawDb.run(SCHEMA);
    save();
    return db;
  }),
  exec(sql) {
    rawDb.run(sql);
    save();
  },
  prepare(sql) {
    return {
      get(...params) {
        const stmt = rawDb.prepare(sql);
        stmt.bind(params);
        const row = stmt.step() ? stmt.getAsObject() : undefined;
        stmt.free();
        return row;
      },
      all(...params) {
        const stmt = rawDb.prepare(sql);
        stmt.bind(params);
        const rows = [];
        while (stmt.step()) rows.push(stmt.getAsObject());
        stmt.free();
        return rows;
      },
      run(...params) {
        rawDb.run(sql, params);
        const lastInsertRowid = rawDb.exec('SELECT last_insert_rowid() AS id')[0]?.values[0][0] || 0;
        save();
        return { lastInsertRowid };
      },
    };
  },
  transaction(fn) {
    return (...args) => {
      rawDb.run('BEGIN');
      try {
        const res = fn(...args);
        rawDb.run('COMMIT');
        save();
        return res;
      } catch (err) {
        rawDb.run('ROLLBACK');
        throw err;
      }
    };
  },
};

module.exports = db;
