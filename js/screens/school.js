/* Escola — "Desafio do Quadro" */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';
  var E;

  var CHEERS = ['Muito bem! 🎉', 'Isso aí! ⭐', 'Arrasou! 💜', 'Que rapidez! ⚡', 'Show de bola! 🌟', 'Perfeito! 🥳', 'Você é demais! 🚀'];
  var RETRY = ['Quase lá! Tente de novo 💪', 'Hmm, não foi essa. Olha a dica! 👀', 'Errar faz parte! Mais uma vez 😊'];
  var STUDENTS = ['🧒🏽', '👦🏻', '👧🏿', '🧑🏼', '👧🏻', '👦🏾'];

  A.registerScreen('school', {
    render: function (el) {
      E = A.Engine;
      var s = A.state, p = s.player, cfg = s.parentConfig;
      var total = cfg.questionsPerRound || 8;
      var round = { i: 0, firstTry: 0, coins: 0, xp: 0, overflow: 0 };
      var q = null, opts = [], attempts = 0, startT = 0, timerInt = null, nextTimeout = null, locked = false, hintShown = false;

      el.innerHTML =
        '<div class="scene school">' +
        '<div class="scene-top"><button class="btn btn-back" data-back>🏙️ Cidade</button><h1>🏫 Escola</h1><div class="scene-meta"><span class="lvl-badge" id="lvl">Nível ' + p.level + '</span><span class="progress-dots" id="dots"></span></div></div>' +
        '<div class="classroom">' +
        '<div class="wall-deco"><span class="poster">1 2 3</span><span class="poster abc">A B C</span><span class="window-deco">🌤️</span></div>' +
        '<div class="board"><div class="board-title">Desafio de Matemática!</div><div class="board-q" id="q"></div><div class="board-hint" id="hint"></div></div>' +
        '<div class="actors">' +
        '<div class="actor player"><div id="pav"></div><div class="tablet"><div class="tablet-bar"><i id="timer"></i></div><span id="ttext">⏱️</span></div></div>' +
        '<div class="options" id="opts"></div>' +
        '<div class="actor teacher"><div class="speech" id="speech">Vamos lá!</div><div class="teacher-emoji" id="teacher">👩🏽‍🏫</div></div>' +
        '</div>' +
        '<div class="students">' + STUDENTS.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
        '</div></div>';

      var $ = function (sel) { return el.querySelector(sel); };

      function avatar(mood) { $('#pav').innerHTML = A.Avatar.figure(p.avatarConfig, { mood: mood || 'happy' }); }
      function speech(t) { var sp = $('#speech'); sp.innerHTML = t; sp.classList.remove('pop'); void sp.offsetWidth; sp.classList.add('pop'); }
      function dots() {
        var h = '';
        for (var i = 0; i < total; i++) h += '<i class="' + (i < round.i ? 'done' : (i === round.i ? 'cur' : '')) + '"></i>';
        $('#dots').innerHTML = h;
      }

      function startTimer() {
        stopTimer();
        var secs = +cfg.timerSeconds || 0;
        var bar = $('#timer'), txt = $('#ttext');
        if (!secs) { bar.style.width = '100%'; txt.textContent = '∞'; return; }
        var end = Date.now() + secs * 1000;
        timerInt = setInterval(function () {
          var left = Math.max(0, end - Date.now());
          bar.style.width = (left / (secs * 1000) * 100) + '%';
          txt.textContent = Math.ceil(left / 1000) + 's';
          bar.classList.toggle('low', left < secs * 300);
          if (left <= 0) {
            stopTimer();
            txt.textContent = '😌';
            if (!hintShown) showHint();
            speech('Sem pressa! Olha essa dica 👀');
          }
        }, 200);
      }
      function stopTimer() { if (timerInt) clearInterval(timerInt); timerInt = null; }

      function showHint() {
        hintShown = true;
        var h = $('#hint');
        h.innerHTML = '💡 ' + E.hint(q);
        h.classList.add('show');
      }

      function next() {
        if (round.i >= total) return finish();
        q = E.generate(q && q.key);
        opts = E.options(q, 3);
        attempts = 0; locked = false; hintShown = false;
        $('#q').innerHTML = q.text + ' = <span class="qmark">?</span>';
        $('#q').classList.remove('solved');
        $('#hint').innerHTML = ''; $('#hint').classList.remove('show');
        $('#lvl').textContent = 'Nível ' + p.level;
        var colors = ['c1', 'c2', 'c3'];
        $('#opts').innerHTML = opts.map(function (v, i) {
          return '<button class="bubble ' + colors[i] + '" data-v="' + v + '" style="animation-delay:' + (i * 0.12) + 's">' + v + '</button>';
        }).join('');
        avatar('think');
        speech(A.Engine.pick(['Quanto é?', 'Pense rapidinho!', 'Você consegue!', 'Calcule de cabeça 🧠']));
        dots();
        startT = Date.now();
        startTimer();
      }

      function onPick(btn) {
        if (locked) return;
        var v = +btn.getAttribute('data-v');
        if (v === q.answer) correct(btn);
        else wrong(btn);
      }

      function correct(btn) {
        locked = true;
        stopTimer();
        var ms = Date.now() - startT;
        var firstTry = attempts === 0;
        E.record(q.op, firstTry, ms);
        var lvlChange = null;
        if (firstTry) {
          round.firstTry++;
          lvlChange = E.adaptCorrect(ms < (q.tier === 3 ? 9000 : 8000));
          if (q.tier === 1) p.l1CorrectToday++;
        }
        var rw = E.reward(q, firstTry);
        var res = A.Eco.earn(rw.total, 'Escola: ' + q.text);
        round.coins += res.coins; round.xp += res.xp; round.overflow += res.overflow;
        btn.classList.add('right');
        el.querySelectorAll('.bubble').forEach(function (b) { if (b !== btn) b.classList.add('fade'); });
        $('#q').innerHTML = q.text + ' = <span class="ans">' + q.answer + '</span>';
        $('#q').classList.add('solved');
        A.Sound.play('correct');
        avatar('win');
        $('#teacher').classList.add('cheer');
        setTimeout(function () { var t = $('#teacher'); if (t) t.classList.remove('cheer'); }, 900);
        var msg = E.pick(CHEERS);
        if (firstTry && rw.bonus) msg = '🔥 Sequência de ' + p.correctStreak + '! +' + rw.bonus + ' bônus';
        if (!firstTry) msg = 'Isso! Acertando de primeira vale mais moedas ' + A.UI.coin();
        speech(msg);
        if (res.coins > 0) {
          A.UI.floatText(btn, '+' + res.coins + ' ' + A.UI.coin(), 'gold');
          A.UI.flyCoins(btn, res.coins, function () { A.HUD.update(); });
        } else {
          A.UI.floatText(btn, '+' + res.xp + ' ⭐', 'gold');
          A.HUD.update();
        }
        if (firstTry && round.firstTry % 3 === 0) A.UI.confetti(18);
        var delay = 1500;
        if (lvlChange === 'up') {
          delay = 2300;
          setTimeout(function () {
            A.Sound.play('levelup');
            A.UI.confetti(50);
            A.UI.toast('🚀 Você subiu para o <b>Nível ' + p.level + '</b>! Contas mais desafiadoras valem mais moedas!', 2600);
          }, 700);
        }
        A.save();
        round.i++;
        nextTimeout = setTimeout(next, delay);
      }

      function wrong(btn) {
        attempts++;
        A.Sound.play('wrong');
        btn.classList.add('wrong');
        btn.disabled = true;
        setTimeout(function () { btn.classList.add('gone'); }, 350);
        if (attempts === 1) E.recordMistake(q.key);
        var change = E.adaptWrong();
        avatar('oops');
        speech(E.pick(RETRY));
        if (!hintShown) showHint();
        if (change === 'down') {
          A.UI.toast('Vamos treinar um pouquinho no <b>Nível ' + p.level + '</b> 💪', 2400);
          $('#lvl').textContent = 'Nível ' + p.level;
        }
        A.save();
      }

      function finish() {
        stopTimer();
        s.mathStats.roundsPlayed.school++;
        A.Missions.mark('school');
        A.save();
        var stars = round.firstTry >= total ? 3 : (round.firstTry >= total * 0.6 ? 2 : 1);
        A.Sound.play('levelup');
        A.UI.confetti(60);
        A.UI.modal({
          title: 'Rodada completa! ' + '⭐'.repeat(stars),
          dismissible: false,
          html: '<div class="summary">' +
            '<div class="sum-row"><span>Acertos de primeira</span><b>' + round.firstTry + ' / ' + total + '</b></div>' +
            '<div class="sum-row"><span>Moedas ganhas</span><b>' + round.coins + ' ' + A.UI.coin() + '</b></div>' +
            '<div class="sum-row"><span>Estrelas (XP)</span><b>+' + round.xp + ' ⭐</b></div>' +
            (round.overflow > 0 ? '<p class="note">Você chegou no limite de moedas de hoje. As contas continuam valendo ⭐! Amanhã tem mais moedas.</p>' : '') +
            '</div>',
          buttons: [
            { label: '🏙️ Cidade', cls: 'btn-ghost', onClick: function (c) { c(); A.go('hub'); A.Missions.check(); } },
            { label: '🔁 Jogar de novo', cls: 'btn-green', onClick: function (c) { c(); A.Missions.check(); A.refresh(); } }
          ]
        });
      }

      $('#opts').addEventListener('click', function (e) {
        var b = e.target.closest('.bubble');
        if (b && !b.disabled) onPick(b);
      });
      function onKey(e) {
        if (document.querySelector('.modal-wrap') || locked) return;
        var n = parseInt(e.key, 10);
        if (n >= 1 && n <= 3) {
          var bs = el.querySelectorAll('.bubble');
          if (bs[n - 1] && !bs[n - 1].disabled) onPick(bs[n - 1]);
        }
      }
      window.addEventListener('keydown', onKey);

      next();

      return function () {
        stopTimer();
        clearTimeout(nextTimeout);
        window.removeEventListener('keydown', onKey);
      };
    }
  });
})(window.AMW);
