/* Sorveteria — "O Caixa": soma do pedido + troco */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';
  var CUSTOMERS = ['🧒🏻', '👧🏽', '👦🏿', '👩🏼', '👨🏾', '👵🏻', '👴🏽', '🧑🏻‍🦰', '👩🏿‍🦱', '🐻', '🐼', '🦊'];
  var NOTES = [1, 2, 5, 10, 20, 50];

  function money(v) { return 'R$ ' + v; }
  function noteHtml(v, extra) {
    return '<span class="note-bill n' + v + (v <= 1 ? ' is-coin' : '') + (extra ? ' ' + extra : '') + '">' + v + '</span>';
  }

  A.registerScreen('icecream', {
    render: function (el) {
      var E = A.Engine;
      var s = A.state, p = s.player;
      var level = p.level;
      var total = 4;
      var menu = E.icecreamMenu(level);
      var round = { i: 0, coins: 0, xp: 0, perfect: 0, overflow: 0 };
      var order, step, attempts, given, startT, nextTimeout = null, customer, firstTotal, locked, openTotal = false, typed = '';

      el.innerHTML =
        '<div class="scene icecream">' +
        '<div class="scene-top"><button class="btn btn-back" data-back>🏙️ Cidade</button><h1>🍦 Sorveteria</h1><div class="scene-meta"><span class="lvl-badge">Nível ' + level + '</span><span class="progress-dots" id="dots"></span></div></div>' +
        '<div class="parlor">' +
        '<div class="awning"></div>' +
        '<div class="menu-board"><div class="menu-title">Cardápio</div>' +
        menu.map(function (m) { return '<div class="menu-item"><span class="mi-e">' + m.e + '</span><span class="mi-n">' + m.n + '</span><b>' + money(m.price) + '</b></div>'; }).join('') +
        '</div>' +
        '<div class="shop-floor">' +
        '<div class="behind-counter"><div id="pav"></div><div class="counter"><span class="register">🧾</span></div></div>' +
        '<div class="customer-zone"><div class="order-bubble" id="bubble"></div><div class="customer" id="cust"></div></div>' +
        '</div>' +
        '<div class="ic-panel" id="panel"></div>' +
        '</div></div>';

      var $ = function (sel) { return el.querySelector(sel); };
      function avatar(mood) { $('#pav').innerHTML = A.Avatar.figure(p.avatarConfig, { mood: mood || 'happy', noPet: true }); }
      function dots() {
        var h = '';
        for (var i = 0; i < total; i++) h += '<i class="' + (i < round.i ? 'done' : (i === round.i ? 'cur' : '')) + '"></i>';
        $('#dots').innerHTML = h;
      }

      function orderLines() {
        return order.lines.map(function (l) {
          return '<div class="ol"><span class="ol-q">' + l.qty + '×</span><span class="ol-e">' + Array(l.qty + 1).join(l.item.e) + '</span><span class="ol-p">' + money(l.item.price) + ' cada</span></div>';
        }).join('');
      }

      function newCustomer() {
        if (round.i >= total) return finish();
        order = E.icecreamOrder(menu, level);
        customer = E.pick(CUSTOMERS);
        step = 1; attempts = 0; given = []; firstTotal = true; locked = false;
        var c = $('#cust');
        c.textContent = customer;
        c.className = 'customer enter';
        $('#bubble').innerHTML = '<div class="ob-title">Eu quero:</div>' + orderLines();
        $('#bubble').className = 'order-bubble show';
        avatar('happy');
        dots();
        stepTotal();
      }

      function stepTotal() {
        openTotal = round.perfect >= 2 || p.correctStreak >= 3;
        typed = '';
        if (openTotal) {
          var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'];
          $('#panel').innerHTML =
            '<div class="ic-q">Quanto deu o pedido? <span class="open-badge inline">⌨️ Digite</span> <button class="btn btn-small btn-ghost" id="hintbtn">💡 Dica</button></div>' +
            '<div class="ic-hint" id="ichint"></div>' +
            '<div class="numpad compact"><div class="numpad-display" id="ic-disp">R$ <span class="np-ph">?</span></div>' +
            '<div class="numpad-grid">' + keys.map(function (k) {
              var cls = k === 'OK' ? 'numpad-key ok' : (k === '⌫' ? 'numpad-key del' : 'numpad-key');
              return '<button class="' + cls + '" data-nk="' + k + '">' + (k === 'OK' ? '✓' : k) + '</button>';
            }).join('') + '</div></div>';
        } else {
          var opts = E.options({ op: 'addition', answer: order.total, a: 0, b: 0 }, 4);
          $('#panel').innerHTML =
            '<div class="ic-q">Quanto deu o pedido? <button class="btn btn-small btn-ghost" id="hintbtn">💡 Dica</button></div>' +
            '<div class="ic-hint" id="ichint"></div>' +
            '<div class="ic-opts">' + opts.map(function (v, i) { return '<button class="bubble c' + (i % 3 + 1) + '" data-v="' + v + '">' + money(v) + '</button>'; }).join('') + '</div>';
        }
        startT = Date.now();
        $('#hintbtn').onclick = showTotalHint;
      }
      function showTotalHint() {
        var h = $('#ichint');
        if (!h) return;
        h.innerHTML = '💡 ' + E.orderExpression(order, level) + ' = ?';
        h.classList.add('show');
      }

      function onTotal(btn, val) {
        if (locked) return;
        var v = val != null ? val : +btn.getAttribute('data-v');
        var expr = E.orderExpression(order, level);
        if (v === order.total) {
          locked = true;
          var first = attempts === 0;
          E.record('addition', first, Date.now() - startT);
          firstTotal = first;
          if (btn) btn.classList.add('right');
          A.Sound.play('correct');
          avatar('win');
          if (first) {
            var res = A.Eco.earn(level <= 1 ? 5 : 10, 'Sorveteria: pedido');
            gain(btn, res);
          } else {
            A.HUD.update();
          }
          setTimeout(stepChange, 1100);
        } else {
          attempts++;
          if (attempts === 1) E.recordMistake('Pedido: ' + expr);
          A.Sound.play('wrong');
          if (btn) {
            btn.classList.add('wrong');
            if (!openTotal) {
              btn.disabled = true;
              setTimeout(function () { btn.classList.add('gone'); }, 350);
            } else {
              setTimeout(function () { btn.classList.remove('wrong'); }, 450);
            }
          }
          avatar('oops');
          showTotalHint();
        }
      }

      function stepChange() {
        step = 2; attempts = 0; given = []; locked = false;
        $('#bubble').innerHTML = '<div class="ob-title">Deu ' + money(order.total) + '. Tome!</div><div class="pay-note">' + noteHtml(order.pay, 'big') + '</div>';
        avatar('think');
        var avail = NOTES.filter(function (n) { return n < order.pay; });
        $('#panel').innerHTML =
          '<div class="ic-q">O cliente pagou com ' + money(order.pay) + '. Monte o <b>troco</b>! <button class="btn btn-small btn-ghost" id="hintbtn">💡 Dica</button></div>' +
          '<div class="ic-hint" id="ichint"></div>' +
          '<div class="tray" id="tray"><span class="tray-empty">Toque nas notas abaixo 👇</span></div>' +
          '<div class="tray-total" id="traytotal">Troco: ' + money(0) + '</div>' +
          '<div class="drawer">' + avail.map(function (n) { return '<button class="note-btn" data-n="' + n + '">' + noteHtml(n) + '</button>'; }).join('') + '</div>' +
          '<div class="ic-actions"><button class="btn btn-ghost" id="clear">Limpar</button><button class="btn btn-green" id="give">Entregar troco ✅</button></div>';
        startT = Date.now();
        $('#hintbtn').onclick = showChangeHint;
        $('#clear').onclick = function () { given = []; paintTray(); A.Sound.play('click'); };
        $('#give').onclick = giveChange;
        $('#tray').addEventListener('click', function (e) {
          var b = e.target.closest('[data-i]');
          if (!b || locked) return;
          given.splice(+b.getAttribute('data-i'), 1);
          A.Sound.play('pop');
          paintTray();
        });
      }
      function showChangeHint() {
        var h = $('#ichint');
        if (!h) return;
        var t = order.total, pay = order.pay;
        var nextTen = Math.ceil(t / 10) * 10;
        var txt = money(pay) + ' − ' + money(t) + ' = ?';
        if (nextTen !== t && nextTen < pay) txt += '<br>Conte: de ' + t + ' até ' + nextTen + ' (+' + (nextTen - t) + '), depois até ' + pay + ' (+' + (pay - nextTen) + ')';
        else txt += '<br>Conte de ' + t + ' até ' + pay;
        h.innerHTML = '💡 ' + txt;
        h.classList.add('show');
      }
      function sumGiven() { return given.reduce(function (a, b) { return a + b; }, 0); }
      function paintTray() {
        var tray = $('#tray');
        if (!given.length) tray.innerHTML = '<span class="tray-empty">Toque nas notas abaixo 👇</span>';
        else tray.innerHTML = given.map(function (n, i) { return '<button class="tray-note" data-i="' + i + '" aria-label="Remover">' + noteHtml(n) + '</button>'; }).join('');
        $('#traytotal').textContent = 'Troco: ' + money(sumGiven());
      }
      function giveChange() {
        if (locked) return;
        var g = sumGiven();
        if (!given.length) { A.UI.toast('Escolha as notas do troco primeiro 😉'); return; }
        if (g === order.change) {
          locked = true;
          var first = attempts === 0;
          E.record('subtraction', first, Date.now() - startT);
          A.Sound.play('correct');
          avatar('win');
          var amount = first ? (level <= 1 ? 5 : 10) : 0;
          var tip = first && firstTotal;
          if (tip) { amount += 5; round.perfect++; }
          if (amount > 0) {
            var res = A.Eco.earn(amount, 'Sorveteria: troco' + (tip ? ' + gorjeta' : ''));
            gain($('#give'), res);
          } else {
            A.HUD.update();
          }
          $('#bubble').innerHTML = '<div class="ob-title">' + (tip ? 'Obrigado! Toma uma gorjeta! 🤩' : 'Obrigado! 😋') + '</div>';
          $('#cust').classList.add('happy');
          if (tip) A.UI.floatText($('#cust'), 'Gorjeta! +5', 'gold');
          setTimeout(function () { var c = $('#cust'); if (c) c.className = 'customer leave'; }, 1000);
          round.i++;
          A.save();
          nextTimeout = setTimeout(newCustomer, 1900);
        } else {
          attempts++;
          if (attempts === 1) E.recordMistake('Troco: ' + order.pay + ' − ' + order.total);
          A.Sound.play('wrong');
          avatar('oops');
          var pan = $('#panel');
          pan.classList.add('shake'); setTimeout(function () { pan.classList.remove('shake'); }, 500);
          $('#bubble').innerHTML = '<div class="ob-title">' + (g > order.change ? 'Hmm, é troco demais! 😅' : 'Acho que falta troco 🤔') + '</div><div class="pay-note">' + noteHtml(order.pay, 'big') + '</div>';
          showChangeHint();
        }
      }

      function gain(fromEl, res) {
        round.coins += res.coins; round.xp += res.xp; round.overflow += res.overflow;
        if (res.coins > 0) {
          A.UI.floatText(fromEl, '+' + res.coins + ' ' + A.UI.coin(), 'gold');
          A.UI.flyCoins(fromEl, res.coins, function () { A.HUD.update(); });
        } else {
          A.UI.floatText(fromEl, '+' + res.xp + ' ⭐', 'gold');
          A.HUD.update();
        }
      }

      function finish() {
        s.mathStats.roundsPlayed.icecream++;
        A.Missions.mark('icecream');
        A.save();
        A.Sound.play('levelup');
        A.UI.confetti(60);
        $('#bubble').className = 'order-bubble';
        A.UI.modal({
          title: 'Fim do expediente! 🍦',
          dismissible: false,
          html: '<div class="summary">' +
            '<div class="sum-row"><span>Clientes atendidos</span><b>' + total + '</b></div>' +
            '<div class="sum-row"><span>Atendimentos perfeitos</span><b>' + round.perfect + ' / ' + total + '</b></div>' +
            '<div class="sum-row"><span>Moedas ganhas</span><b>' + round.coins + ' ' + A.UI.coin() + '</b></div>' +
            '<div class="sum-row"><span>Estrelas (XP)</span><b>+' + round.xp + ' ⭐</b></div>' +
            (round.overflow > 0 ? '<p class="note">Limite de moedas de hoje atingido — as contas continuam valendo ⭐!</p>' : '') +
            '</div>',
          buttons: [
            { label: '🏙️ Cidade', cls: 'btn-ghost', onClick: function (c) { c(); A.go('hub'); A.Missions.check(); } },
            { label: '🔁 Mais clientes', cls: 'btn-green', onClick: function (c) { c(); A.Missions.check(); A.refresh(); } }
          ]
        });
      }

      $('#panel').addEventListener('click', function (e) {
        var nk = e.target.closest('[data-nk]');
        if (nk && step === 1 && openTotal && !locked) {
          var k = nk.getAttribute('data-nk');
          A.Sound.play('click');
          if (k === '⌫') typed = typed.slice(0, -1);
          else if (k === 'OK') {
            if (typed) {
              var disp = $('#ic-disp');
              onTotal(disp, parseInt(typed, 10));
              if (!locked) typed = '';
            }
          } else if (typed.length < 3) typed += k;
          var d = $('#ic-disp');
          if (d) d.innerHTML = 'R$ ' + (typed || '<span class="np-ph">?</span>');
          return;
        }
        var b = e.target.closest('.bubble');
        if (b && !b.disabled && step === 1) { onTotal(b); return; }
        var n = e.target.closest('.note-btn');
        if (n && step === 2 && !locked) {
          if (given.length >= 12) return;
          given.push(+n.getAttribute('data-n'));
          A.Sound.play('pop');
          paintTray();
        }
      });

      newCustomer();
      return function () { clearTimeout(nextTimeout); };
    }
  });
})(window.AMW);
