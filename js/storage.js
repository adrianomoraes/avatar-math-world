/* Avatar Math World — persistência, estado e economia de moedas */
window.AMW = window.AMW || {};
window.AMW._screens = window.AMW._screens || {};
window.AMW.registerScreen = function (name, obj) { window.AMW._screens[name] = obj; };
(function (A) {
  'use strict';

  var KEY = 'amw_save_v1';
  var memoryStore = null;
  var storageOk = true;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  // Hash simples (FNV-1a) — suficiente para um cadeado infantil, funciona offline / file://
  function hashPin(pin) {
    var s = 'amw|' + String(pin) + '|pin';
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return 'h' + h.toString(16);
  }

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function voucherCode() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var s = '';
    for (var i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return 'AMW-' + s;
  }

  function defaultRewards() {
    return [
      { id: 'rw_01', title: 'Escolher o filme de sexta', icon: '🎬', cost: 150, active: true },
      { id: 'rw_02', title: '30 min extras de jogo', icon: '🎮', cost: 200, active: true },
      { id: 'rw_03', title: 'Escolher o jantar', icon: '🍕', cost: 300, active: true },
      { id: 'rw_04', title: 'Ida à sorveteria', icon: '🍦', cost: 400, active: true },
      { id: 'rw_05', title: 'Passeio especial', icon: '🎡', cost: 800, active: true },
      { id: 'rw_06', title: 'Brinquedo surpresa', icon: '🧸', cost: 1000, active: true }
    ];
  }

  function opStats() { return { attempts: 0, correct: 0, totalTimeMs: 0 }; }

  function defaultState() {
    return {
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      familyCode: '',
      onboarded: false,
      player: {
        name: '',
        coins: 0,
        xp: 0,
        coinsEarnedToday: 0,
        l1CorrectToday: 0,
        lastDay: todayStr(),
        dailyMission: { school: false, icecream: false, claimed: false },
        pinnedRealRewardId: null,
        avatarConfig: {
          skin: 1, hairStyle: 'hair_pony', hairColor: 'hc_brown',
          top: 'top_tee_blue', bottom: 'bot_jeans', shoes: 'shoe_white',
          acc: null, bag: null, pet: null
        },
        ownedVirtualItems: [],
        level: 1,
        correctStreak: 0,
        fastStreak: 0,
        wrongStreak: 0,
        bestStreak: 0
      },
      realRewards: defaultRewards(),
      vouchers: [],
      mathStats: {
        addition: opStats(), subtraction: opStats(),
        multiplication: opStats(), division: opStats(),
        recentMistakes: [],
        mistakeCounts: {},
        roundsPlayed: { school: 0, icecream: 0 }
      },
      parentConfig: {
        pinHash: hashPin('1234'),
        pinIsDefault: true,
        enabledOperations: ['addition', 'subtraction', 'multiplication', 'division'],
        tables: [2, 3, 4, 5, 10],
        maxLevel: 3,
        dailyCoinCap: 150,
        coinMultiplier: 1,
        timerSeconds: 20,
        questionsPerRound: 8
      },
      settings: { sound: true },
      ledger: []
    };
  }

  function isObj(o) { return o && typeof o === 'object' && !Array.isArray(o); }
  function fill(target, defs) {
    for (var k in defs) {
      if (!Object.prototype.hasOwnProperty.call(defs, k)) continue;
      if (!(k in target) || target[k] === undefined) target[k] = defs[k];
      else if (isObj(defs[k]) && isObj(target[k])) fill(target[k], defs[k]);
    }
    return target;
  }

  function readRaw() {
    try {
      return window.localStorage.getItem(KEY);
    } catch (e) {
      storageOk = false;
      return memoryStore;
    }
  }

  function writeRaw(str) {
    try {
      window.localStorage.setItem(KEY, str);
      storageOk = true;
    } catch (e) {
      storageOk = false;
      memoryStore = str;
    }
  }

  var Store = {
    KEY: KEY,
    todayStr: todayStr,
    hashPin: hashPin,
    uid: uid,
    voucherCode: voucherCode,
    defaultState: defaultState,
    fill: fill,
    isStorageOk: function () { return storageOk; },

    load: function () {
      var raw = readRaw();
      var s = null;
      if (raw) {
        try { s = JSON.parse(raw); } catch (e) { s = null; }
      }
      if (!s || !s.player) s = defaultState();
      fill(s, defaultState());
      A.state = s;
      Store.sanitize();
      Store.dailyCheck();
      return s;
    },

    replace: function (obj, opts) {
      if (!obj || !obj.player || !obj.parentConfig) throw new Error('Backup inválido');
      fill(obj, defaultState());
      A.state = obj;
      Store.sanitize();
      Store.dailyCheck();
      Store.save(opts);
    },

    sanitize: function () {
      var s = A.state, p = s.player, c = s.parentConfig;
      c.maxLevel = Math.min(3, Math.max(1, +c.maxLevel || 3));
      p.level = Math.min(c.maxLevel, Math.max(1, +p.level || 1));
      p.coins = Math.max(0, Math.round(+p.coins || 0));
      c.dailyCoinCap = Math.max(0, Math.round(+c.dailyCoinCap || 0));
      if (!Array.isArray(c.enabledOperations) || !c.enabledOperations.length) c.enabledOperations = ['addition'];
      if (!Array.isArray(c.tables) || !c.tables.length) c.tables = [2, 5, 10];
    },

    save: function (opts) {
      opts = opts || {};
      if (!opts.skipCloudPush) A.state.updatedAt = new Date().toISOString();
      writeRaw(JSON.stringify(A.state));
      if (!opts.skipCloudPush && A.Cloud) A.Cloud.schedulePush();
    },

    reset: function () {
      A.state = defaultState();
      Store.save();
    },

    dailyCheck: function () {
      var p = A.state.player;
      var t = todayStr();
      if (p.lastDay !== t) {
        p.lastDay = t;
        p.coinsEarnedToday = 0;
        p.l1CorrectToday = 0;
        p.dailyMission = { school: false, icecream: false, claimed: false };
        Store.save();
        return true;
      }
      return false;
    }
  };

  function log(amount, source) {
    var l = A.state.ledger;
    l.unshift({ t: new Date().toISOString(), amount: amount, source: source });
    if (l.length > 120) l.length = 120;
  }

  var Eco = {
    // Ganha moedas respeitando o teto diário. Excedente vira só ⭐ (XP).
    earn: function (amount, source, opts) {
      opts = opts || {};
      var p = A.state.player, c = A.state.parentConfig;
      var mult = opts.noMultiplier ? 1 : (+c.coinMultiplier || 1);
      amount = Math.max(0, Math.round(amount * mult));
      var coins = amount, overflow = 0;
      if (!opts.bypassCap) {
        var room = Math.max(0, c.dailyCoinCap - p.coinsEarnedToday);
        coins = Math.min(amount, room);
        overflow = amount - coins;
        p.coinsEarnedToday += coins;
      }
      p.coins += coins;
      p.xp += Math.max(1, amount);
      if (coins) log(coins, source);
      Store.save();
      return { coins: coins, overflow: overflow, xp: Math.max(1, amount) };
    },
    spend: function (amount, source) {
      var p = A.state.player;
      if (p.coins < amount) return false;
      p.coins -= amount;
      log(-amount, source);
      Store.save();
      return true;
    },
    adjust: function (amount, reason) {
      var p = A.state.player;
      var before = p.coins;
      p.coins = Math.max(0, p.coins + amount);
      log(p.coins - before, reason || 'Ajuste dos pais');
      Store.save();
    },
    capReached: function () {
      return A.state.player.coinsEarnedToday >= A.state.parentConfig.dailyCoinCap;
    },
    capLeft: function () {
      return Math.max(0, A.state.parentConfig.dailyCoinCap - A.state.player.coinsEarnedToday);
    }
  };

  A.Store = Store;
  A.Eco = Eco;
  A.save = function () { Store.save(); };
})(window.AMW);
