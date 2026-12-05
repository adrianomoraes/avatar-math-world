/* Motor pedagógico — gera contas, opções, dicas e adapta a dificuldade (3º ano) */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';

  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  var SYM = { addition: '+', subtraction: '−', multiplication: '×', division: '÷' };
  var OP_NAMES = { addition: 'Adição', subtraction: 'Subtração', multiplication: 'Multiplicação', division: 'Divisão' };

  function mk(op, a, b, answer, tier, level, text) {
    var t = text || (a + ' ' + SYM[op] + ' ' + b);
    return { op: op, a: a, b: b, answer: answer, tier: tier, level: level, text: t, key: t };
  }

  function genAddition(level) {
    var a, b, g = 0;
    if (level <= 1) {
      do { a = rnd(10, 40); b = rnd(2, Math.max(2, Math.min(25, 50 - a))); }
      while (((a % 10) + (b % 10) >= 10 || a + b > 50) && ++g < 300);
      return mk('addition', a, b, a + b, 1, level);
    }
    if (level === 2 && Math.random() < 0.25) {
      // arredondamento: 19 + 14, 29 + 23...
      a = rnd(1, 5) * 10 + 9;
      b = rnd(11, Math.min(39, 99 - a));
      return mk('addition', a, b, a + b, 2, level);
    }
    if (level === 2) {
      do { a = rnd(12, 68); b = rnd(5, 29); }
      while (((a % 10) + (b % 10) < 10 || a + b > 100) && ++g < 300);
      return mk('addition', a, b, a + b, 2, level);
    }
    do { a = rnd(18, 79); b = rnd(13, 49); }
    while (((a % 10) + (b % 10) < 10 || a + b > 100) && ++g < 300);
    return mk('addition', a, b, a + b, 2, level);
  }

  function genSubtraction(level) {
    var a, b, g = 0;
    if (level <= 1) {
      do { a = rnd(15, 50); b = rnd(2, Math.min(30, a - 3)); }
      while ((a % 10) < (b % 10) && ++g < 300);
      return mk('subtraction', a, b, a - b, 1, level);
    }
    if (level === 2) {
      do { a = rnd(21, 99); b = rnd(6, Math.min(49, a - 4)); }
      while ((a % 10) >= (b % 10) && ++g < 300);
      return mk('subtraction', a, b, a - b, 2, level);
    }
    do { a = rnd(41, 99); b = rnd(15, Math.min(69, a - 5)); }
    while ((a % 10) >= (b % 10) && ++g < 300);
    return mk('subtraction', a, b, a - b, 2, level);
  }

  function tablesFor(level) {
    var t = (A.state && A.state.parentConfig.tables) || [2, 3, 4, 5, 10];
    if (level <= 1) {
      var easy = t.filter(function (x) { return x === 2 || x === 5 || x === 10; });
      if (easy.length) return easy;
    }
    return t.length ? t : [2, 5, 10];
  }

  function genMultiplication(level) {
    var tier = level >= 3 ? 3 : 2;
    if (level >= 2 && Math.random() < 0.2) {
      var n = level >= 3 ? rnd(6, 25) : rnd(3, 12);
      return mk('multiplication', 2, n, 2 * n, tier, level, 'Dobro de ' + n);
    }
    var tab = pick(tablesFor(level));
    var maxF = level <= 1 ? 5 : (level === 2 ? 6 : 10);
    var f = rnd(1, maxF);
    if (Math.random() < 0.5) return mk('multiplication', tab, f, tab * f, tier, level);
    return mk('multiplication', f, tab, tab * f, tier, level);
  }

  function genDivision(level) {
    var tier = level >= 3 ? 3 : 2;
    if (level >= 2 && Math.random() < 0.2) {
      var half = level >= 3 ? rnd(3, 25) : rnd(2, 10);
      return mk('division', half * 2, 2, half, tier, level, 'Metade de ' + (half * 2));
    }
    var d = pick(tablesFor(level));
    var maxQ = level <= 1 ? 5 : (level === 2 ? 6 : 10);
    var q = rnd(1, maxQ);
    return mk('division', d * q, d, q, tier, level);
  }

  var GEN = {
    addition: genAddition, subtraction: genSubtraction,
    multiplication: genMultiplication, division: genDivision
  };

  function levelOps(level) {
    if (level >= 3) return ['addition', 'subtraction', 'multiplication', 'multiplication', 'division'];
    return ['addition', 'subtraction'];
  }

  function generate(prevKey) {
    var s = A.state, level = s.player.level;
    var enabled = s.parentConfig.enabledOperations || ['addition'];
    var cands = levelOps(level).filter(function (o) { return enabled.indexOf(o) >= 0; });
    if (!cands.length) cands = enabled.slice();
    if (!cands.length) cands = ['addition'];
    var q, tries = 0;
    do { q = GEN[pick(cands)](level); } while (q.key === prevKey && ++tries < 6);
    return q;
  }

  function options(q, count) {
    count = count || 3;
    var ans = q.answer, c;
    if (q.op === 'addition' || q.op === 'subtraction') c = [ans + 10, ans - 10, ans + 1, ans - 1, ans + 2, ans - 2];
    else if (q.op === 'multiplication') c = [ans + q.b, ans - q.b, ans + q.a, ans + 1, ans - 1, ans + 2];
    else c = [ans + 1, ans - 1, ans + 2, ans - 2, ans + 3];
    var seen = {}; seen[ans] = 1;
    var d = shuffle(c).filter(function (x) {
      if (x < 0 || seen[x]) return false;
      seen[x] = 1; return true;
    });
    var extra = 3;
    while (d.length < count - 1) { var v = ans + extra++; if (!seen[v]) { seen[v] = 1; d.push(v); } }
    return shuffle([ans].concat(d.slice(0, count - 1)));
  }

  /* ---------- Dicas visuais (scaffolding) ---------- */
  function blocks(n, cls) {
    var tens = Math.floor(n / 10), units = n % 10, h = '';
    for (var i = 0; i < tens; i++) h += '<i class="rod ' + cls + '"></i>';
    for (var j = 0; j < units; j++) h += '<i class="cube ' + cls + '"></i>';
    return '<span class="blocks">' + h + '</span>';
  }
  function dots(groups, per) {
    var h = '';
    for (var g = 0; g < groups; g++) {
      h += '<span class="dot-group">';
      for (var k = 0; k < per; k++) h += '<i></i>';
      h += '</span>';
    }
    return '<div class="dots">' + h + '</div>';
  }

  function hint(q) {
    var a = q.a, b = q.b, h = '';
    if (q.op === 'addition') {
      var ua = a % 10, ub = b % 10;
      if (ua === 9 && b > 9) {
        h = a + ' + ' + b + ' = <b>' + (a + 1) + ' + ' + b + ' − 1</b> = ?';
      } else if (ua + ub >= 10) {
        var need = 10 - ua, rest = b - need;
        h = a + ' + ' + b + ' = ' + a + ' + <b>' + need + '</b> + <b>' + rest + '</b> = ' + (a + need) + ' + ' + rest + ' = ?';
      } else if (b >= 10) {
        var ta = a - ua, tb = b - ub;
        h = a + ' + ' + b + ' = (' + ta + ' + ' + tb + ') + (' + ua + ' + ' + ub + ') = <b>' + (ta + tb) + ' + ' + (ua + ub) + '</b> = ?';
      } else {
        h = a + ' + ' + b + ' → unidades: ' + ua + ' + ' + b + ' = ' + (ua + b) + ' → <b>' + (a - ua) + ' + ' + (ua + b) + '</b> = ?';
      }
      if (a + b <= 60) h += '<div class="blocks-row">' + blocks(a, 'blue') + '<span class="plus">+</span>' + blocks(b, 'red') + '</div>';
      return h;
    }
    if (q.op === 'subtraction') {
      var tb2 = b - (b % 10), ub2 = b % 10;
      if (tb2 > 0 && ub2 > 0) {
        h = a + ' − ' + b + ' = ' + a + ' − <b>' + tb2 + '</b> − <b>' + ub2 + '</b> = ' + (a - tb2) + ' − ' + ub2 + ' = ?';
      } else if (tb2 > 0) {
        h = a + ' − ' + b + ' → tire ' + (tb2 / 10) + ' dezena(s): <b>' + a + ' − ' + tb2 + '</b> = ?';
      } else if (ub2 > a % 10 && a % 10 > 0) {
        var first = a % 10;
        h = a + ' − ' + b + ' = ' + a + ' − <b>' + first + '</b> − <b>' + (ub2 - first) + '</b> = ' + (a - first) + ' − ' + (ub2 - first) + ' = ?';
      } else {
        h = 'Conte para trás ' + b + ' a partir de ' + a + ': ' + a + ', ' + (a - 1) + ', ' + (a - 2) + '… = ?';
      }
      if (a <= 60) h += '<div class="blocks-row">' + blocks(a, 'blue') + '<span class="plus">tire ' + b + '</span></div>';
      return h;
    }
    if (q.op === 'multiplication') {
      if (q.text.indexOf('Dobro') === 0) return 'Dobro de ' + b + ' = <b>' + b + ' + ' + b + '</b> = ?';
      var groups = Math.min(a, b), per = Math.max(a, b);
      if (groups > 6) { groups = a; per = b; }
      var parts = [];
      for (var i = 0; i < groups; i++) parts.push(per);
      h = a + ' × ' + b + ' = <b>' + parts.join(' + ') + '</b> = ?';
      if (a * b <= 50) h += dots(groups, per);
      return h;
    }
    if (q.op === 'division') {
      if (q.text.indexOf('Metade') === 0) return 'Metade de ' + a + ': qual número somado com ele mesmo dá ' + a + '? <b>? + ? = ' + a + '</b>';
      h = a + ' ÷ ' + b + ' → pense: <b>? × ' + b + ' = ' + a + '</b>';
      if (a <= 40) h += '<div class="hint-small">Divida ' + a + ' docinhos entre ' + b + ' amigos 🍬</div>';
      return h;
    }
    return '';
  }

  /* ---------- Estatísticas e adaptação ---------- */
  function record(op, firstTry, ms) {
    var st = A.state.mathStats[op];
    if (!st) return;
    st.attempts++;
    if (firstTry) st.correct++;
    st.totalTimeMs += Math.min(ms || 0, 60000);
  }

  function recordMistake(key) {
    var m = A.state.mathStats;
    m.recentMistakes = [key].concat(m.recentMistakes.filter(function (k) { return k !== key; })).slice(0, 12);
    m.mistakeCounts[key] = (m.mistakeCounts[key] || 0) + 1;
    var keys = Object.keys(m.mistakeCounts);
    if (keys.length > 80) {
      keys.sort(function (x, y) { return m.mistakeCounts[y] - m.mistakeCounts[x]; });
      var keep = {};
      keys.slice(0, 50).forEach(function (k) { keep[k] = m.mistakeCounts[k]; });
      m.mistakeCounts = keep;
    }
  }

  // retorna 'up' quando sobe de nível
  function adaptCorrect(fast) {
    var p = A.state.player, c = A.state.parentConfig;
    p.correctStreak++;
    if (p.correctStreak > p.bestStreak) p.bestStreak = p.correctStreak;
    p.wrongStreak = 0;
    p.fastStreak = fast ? p.fastStreak + 1 : 0;
    if (p.fastStreak >= 5 && p.level < c.maxLevel) {
      p.level++;
      p.fastStreak = 0;
      return 'up';
    }
    return null;
  }

  // retorna 'down' quando desce de nível
  function adaptWrong() {
    var p = A.state.player;
    p.correctStreak = 0;
    p.fastStreak = 0;
    p.wrongStreak++;
    if (p.wrongStreak >= 2) {
      p.wrongStreak = 0;
      if (p.level > 1) { p.level--; return 'down'; }
    }
    return null;
  }

  // Moedas por questão (tabela de balanceamento do GDD)
  function reward(q, firstTry) {
    var p = A.state.player;
    if (!firstTry) return { base: 2, bonus: 0, total: 2 };
    var base = q.tier === 3 ? 15 : (q.tier === 2 ? 10 : 5);
    var bonus = 0;
    var s = p.correctStreak;
    if (s > 0 && s % 3 === 0) {
      if (q.tier === 1) { if (p.l1CorrectToday <= 10) bonus = 2; }
      else bonus = q.tier === 2 ? 5 : 10;
    }
    return { base: base, bonus: bonus, total: base + bonus };
  }

  /* ---------- Sorveteria ---------- */
  var FLAVORS = [
    { e: '🍦', n: 'Baunilha' }, { e: '🍓', n: 'Morango' }, { e: '🍫', n: 'Chocolate' },
    { e: '🍧', n: 'Raspadinha' }, { e: '🍨', n: 'Taça' }, { e: '🍪', n: 'Biscoito' },
    { e: '🍒', n: 'Cereja' }, { e: '🧁', n: 'Cupcake' }, { e: '🥤', n: 'Milkshake' },
    { e: '🍩', n: 'Rosquinha' }
  ];

  function icecreamMenu(level) {
    var ranges = level <= 1 ? [1, 5] : (level === 2 ? [2, 8] : [3, 9]);
    var items = shuffle(FLAVORS.slice()).slice(0, 4);
    var used = {};
    return items.map(function (f) {
      var p, g = 0;
      do { p = rnd(ranges[0], ranges[1]); } while (used[p] && ++g < 20);
      used[p] = 1;
      return { e: f.e, n: f.n, price: p };
    });
  }

  function icecreamOrder(menu, level) {
    var units = level <= 1 ? 2 : (level === 2 ? 3 : rnd(3, 5));
    var maxTotal = level <= 1 ? 15 : (level === 2 ? 30 : 60);
    var lines, total, g = 0;
    do {
      var counts = {};
      var distinct = level >= 3 ? rnd(1, 3) : rnd(1, Math.min(units, 3));
      var chosen = shuffle(menu.slice()).slice(0, distinct);
      for (var u = 0; u < units; u++) {
        var it = u < chosen.length ? chosen[u] : pick(chosen);
        counts[it.n] = counts[it.n] || { item: it, qty: 0 };
        counts[it.n].qty++;
      }
      lines = Object.keys(counts).map(function (k) { return counts[k]; });
      total = lines.reduce(function (s, l) { return s + l.qty * l.item.price; }, 0);
    } while (total > maxTotal && ++g < 50);
    var notes = level <= 1 ? [5, 10, 20] : (level === 2 ? [10, 20, 50] : [20, 50, 100]);
    var bigger = notes.filter(function (n) { return n > total; });
    if (!bigger.length) bigger = [100];
    var pay = bigger[0];
    if (bigger.length > 1 && Math.random() < 0.3) pay = bigger[1];
    return { lines: lines, total: total, pay: pay, change: pay - total };
  }

  function orderExpression(order, level) {
    var parts = [];
    order.lines.forEach(function (l) {
      if (l.qty > 1 && level >= 3) parts.push(l.qty + '×' + l.item.price);
      else for (var i = 0; i < l.qty; i++) parts.push(String(l.item.price));
    });
    return parts.join(' + ');
  }

  A.Engine = {
    SYM: SYM, OP_NAMES: OP_NAMES,
    rnd: rnd, pick: pick, shuffle: shuffle,
    generate: generate, options: options, hint: hint,
    record: record, recordMistake: recordMistake,
    adaptCorrect: adaptCorrect, adaptWrong: adaptWrong, reward: reward,
    icecreamMenu: icecreamMenu, icecreamOrder: icecreamOrder, orderExpression: orderExpression,
    blocks: blocks
  };
})(window.AMW);
