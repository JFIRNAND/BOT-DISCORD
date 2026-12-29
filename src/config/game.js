'use strict';

module.exports = {
  SEASON: 1,
  DAILY_EXP_CAP: 600,
  CHAT_EXP_CAP: 150,
  CHAT_EXP_AMOUNT: 5,
  CHAT_COOLDOWN_SEC: 60,
  CHAT_MIN_LENGTH: 5,
  VOICE_EXP_CAP: 100,

  CULTIVATE_EXP: 40,
  CULTIVATE_COOLDOWN_SEC: 4 * 3600,
  MEDITATE_EXP: 30,
  MEDITATE_COOLDOWN_SEC: 24 * 3600,
  DAILY_EXP: 50,
  DAILY_COPPER: 100,
  DAILY_COOLDOWN_SEC: 24 * 3600,

  SECT_CREATE_MIN_REALM: 8, // Golden Core
  SECT_CREATE_GOLD: 50,
  SECT_CREATE_SPIRIT_STONES: 5,

  FACTIONS: {
    Orthodox: {
      name: 'Orthodox Alliance',
      color: 0x5B9BD5,
      bonus: '+10% reward quest kerja sama & bantu pendatang baru',
      weakness: 'Cooldown diplomasi lebih panjang',
    },
    Unorthodox: {
      name: 'Unorthodox Alliance',
      color: 0x7B4FA3,
      bonus: '+10% hasil perdagangan dan pasar',
      weakness: 'Pajak antar-sekte sedikit lebih tinggi',
    },
    Demonic: {
      name: 'Demonic Cult',
      color: 0x9E2A2B,
      bonus: '+10% reward duel/arena dan breakthrough trial',
      weakness: 'Biaya pengobatan setelah duel lebih mahal',
    },
  },

  REALMS: [
    { id: 1, name: 'Mortal Realm', exp: 0, auto: true },
    { id: 2, name: 'Body Tempering', exp: 500, auto: true },
    { id: 3, name: 'Qi Condensation', exp: 2000, auto: true },
    { id: 4, name: 'Qi Gathering', exp: 5000, auto: true },
    { id: 5, name: 'Meridian Opening', exp: 10000, auto: false, stoneCost: 2 },
    { id: 6, name: 'Foundation Establishment', exp: 20000, auto: false, stoneCost: 5 },
    { id: 7, name: 'Core Formation', exp: 35000, auto: false, stoneCost: 10 },
    { id: 8, name: 'Golden Core', exp: 55000, auto: false, stoneCost: 15 },
    { id: 9, name: 'Nascent Soul', exp: 85000, auto: false, stoneCost: 25 },
    { id: 10, name: 'Martial Lord', exp: 130000, auto: false, stoneCost: 40 },
    { id: 11, name: 'Martial King', exp: 190000, auto: false, stoneCost: 60 },
    { id: 12, name: 'Martial Emperor', exp: 270000, auto: false, stoneCost: 85 },
    { id: 13, name: 'Martial Ancestor', exp: 380000, auto: false, stoneCost: 120 },
    { id: 14, name: 'Martial Saint', exp: 520000, auto: false, stoneCost: 160 },
    { id: 15, name: 'Martial God', exp: 700000, auto: false, stoneCost: 220 },
    { id: 16, name: 'Heavenly Dao', exp: 1000000, auto: false, stoneCost: 300 },
  ],

  SHOP_ITEMS: [
    { id: 'iron_sword', name: 'Iron Sword', rarity: 'Common', type: 'Weapon', priceCopper: 150, stats: { attack: 5 } },
    { id: 'jade_pendant', name: 'Jade Pendant', rarity: 'Uncommon', type: 'Artifact', priceCopper: 400, stats: { spiritual_energy: 5 } },
    { id: 'spirit_pill', name: 'Spirit Gathering Pill', rarity: 'Rare', type: 'Pill', priceCopper: 300, stats: { exp: 25 } },
    { id: 'blood_pill', name: 'Blood Replenishment Pill', rarity: 'Common', type: 'Pill', priceCopper: 80, stats: { hp: 30 } },
    { id: 'azure_sword', name: 'Azure Dragon Sword', rarity: 'Epic', type: 'Weapon', priceGold: 20, stats: { attack: 20, agility: 5 } },
  ],

  QUESTS: [
    { id: 'daily_cultivate', title: 'Latihan Harian', type: 'daily', target: 1, rewardExp: 30, rewardCopper: 50, desc: 'Lakukan /cultivate 1 kali hari ini.' },
    { id: 'daily_chat', title: 'Diskusi Wulin', type: 'daily', target: 5, rewardExp: 40, rewardCopper: 60, desc: 'Kirim 5 pesan bermakna di area komunitas.' },
    { id: 'weekly_duel', title: 'Uji Coba Arena', type: 'weekly', target: 1, rewardExp: 150, rewardSilver: 3, desc: 'Ikuti 1 duel di Martial Arena.' },
  ],
};
