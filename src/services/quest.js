'use strict';
const db = require('../db/database');
const cfg = require('../config/game');
const { getCharacter, addExp } = require('./cultivation');

function getResetKey(type) {
  const d = new Date();
  if (type === 'daily') return d.toISOString().slice(0, 10);
  const start = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil((((d - start) / 86400000) + start.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
}

function advanceQuest(characterId, questId, inc = 1) {
  const q = cfg.QUESTS.find((x) => x.id === questId);
  if (!q) return;
  const key = getResetKey(q.type);
  const row = db.prepare('SELECT * FROM quest_progress WHERE character_id = ? AND quest_id = ? AND reset_key = ?')
    .get(characterId, questId, key);

  if (!row) {
    const state = inc >= q.target ? 'completed' : 'active';
    db.prepare('INSERT INTO quest_progress (character_id, quest_id, progress, state, reset_key) VALUES (?, ?, ?, ?, ?)')
      .run(characterId, questId, Math.min(inc, q.target), state, key);
  } else if (row.state === 'active') {
    const next = Math.min(row.progress + inc, q.target);
    const state = next >= q.target ? 'completed' : 'active';
    db.prepare('UPDATE quest_progress SET progress = ?, state = ? WHERE character_id = ? AND quest_id = ? AND reset_key = ?')
      .run(next, state, characterId, questId, key);
  }
}

const claimQuestTx = db.transaction((discordId, questId) => {
  const char = getCharacter(discordId);
  if (!char) return { ok: false, message: 'Kamu belum memiliki karakter.' };
  const q = cfg.QUESTS.find((x) => x.id === questId);
  if (!q) return { ok: false, message: 'Quest tidak ditemukan.' };
  const key = getResetKey(q.type);
  const row = db.prepare('SELECT * FROM quest_progress WHERE character_id = ? AND quest_id = ? AND reset_key = ?')
    .get(char.id, questId, key);
  if (!row || row.state !== 'completed') {
    return { ok: false, message: 'Quest belum selesai atau sudah diklaim.' };
  }

  db.prepare('UPDATE quest_progress SET state = ? WHERE character_id = ? AND quest_id = ? AND reset_key = ?')
    .run('claimed', char.id, questId, key);

  if (q.rewardCopper) db.prepare('UPDATE currency SET copper = copper + ? WHERE character_id = ?').run(q.rewardCopper, char.id);
  if (q.rewardSilver) db.prepare('UPDATE currency SET silver = silver + ? WHERE character_id = ?').run(q.rewardSilver, char.id);
  if (q.rewardExp) addExp(discordId, { source: `quest:${questId}`, amount: q.rewardExp });

  return { ok: true, quest: q };
});

module.exports = { getResetKey, advanceQuest, claimQuest: claimQuestTx };
