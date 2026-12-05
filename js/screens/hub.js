/* Mapa da cidade (Hub) — rua 2D com rolagem horizontal */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';

  var BUILDINGS = [
    { id: 'home', name: 'Minha Casa', emoji: '🏠', color: '#ffb3d9', roof: '#e0559b', sub: 'Guarda-roupa e quarto' },
    { id: 'school', name: 'Escola', emoji: '🏫', color: '#ffe27a', roof: '#f08a24', sub: 'Desafio do Quadro' },
    { id: 'icecream', name: 'Sorveteria', emoji: '🍦', color: '#a8f0d4', roof: '#ff7aa8', sub: 'O Caixa', stripes: true },
    { id: 'shop', name: 'Shopping', emoji: '🛍️', color: '#d4bcff', roof: '#7b4dff', sub: 'Roupas, pets e móveis' },
    { id: 'rewards', name: 'Prêmios Reais', emoji: '🎁', color: '#9fd8ff', roof: '#2f7de1', sub: 'Troque moedas por prêmios' }
  ];
  var BW = 300, PAD = 160;
  var savedX = null;

  function doorX(i) { return PAD + i * BW + BW / 2; }

  A.registerScreen('hub', {
    render: function (el) {
      var s = A.state, p = s.player, m = p.dailyMission;
      var width = PAD * 2 + BUILDINGS.length * BW;
      if (savedX === null) savedX = doorX(1) - 110;
      var x = savedX;

      var trees = '';
      for (var t = 0; t <= BUILDINGS.length; t++) {
        trees += '<div class="tree" style="left:' + (PAD + t * BW - 34) + 'px">' + (t % 2 ? '🌳' : '🌲') + '</div>';
      }
      var clouds = '';
      for (var c = 0; c < 6; c++) clouds += '<div class="cloud" style="left:' + (80 + c * 290) + 'px;top:' + (6 + (c % 3) * 9) + '%">☁️</div>';

      var missionHtml;
      if (m.claimed) missionHtml = '<b>🏆 Missão do dia cumprida!</b> Volte amanhã para outra.';
      else missionHtml = '<b>📋 Missão do dia:</b> <span class="' + (m.school ? 'ok' : '') + '">' + (m.school ? '✅' : '⬜') + ' Escola</span> <span class="' + (m.icecream ? 'ok' : '') + '">' + (m.icecream ? '✅' : '⬜') + ' Sorveteria</span> → +25 ' + A.UI.coin();
      var cap = s.parentConfig.dailyCoinCap;
      var capPct = cap ? Math.min(100, Math.round(p.coinsEarnedToday / cap * 100)) : 100;

      el.innerHTML =
        '<div class="hub">' +
        '<div class="hub-info">' +
        '<div class="mission-card">' + missionHtml + '</div>' +
        '<div class="cap-card" title="Moedas que ainda dá para ganhar hoje">Hoje: ' + p.coinsEarnedToday + '/' + cap + ' ' + A.UI.coin() + '<span class="cap-bar"><i style="width:' + capPct + '%"></i></span></div>' +
        '</div>' +
        '<div class="street-scroll" id="street"><div class="street" style="width:' + width + 'px">' +
        '<div class="sun">☀️</div>' + clouds +
        '<div class="hills"></div>' +
        BUILDINGS.map(function (b, i) {
          return '<button class="building b-' + b.id + (b.stripes ? ' striped' : '') + '" data-b="' + i + '" style="left:' + (PAD + i * BW + 25) + 'px;--c:' + b.color + ';--r:' + b.roof + '">' +
            '<span class="roof"></span>' +
            '<span class="facade">' +
            '<span class="sign"><span class="sign-emoji">' + b.emoji + '</span>' + b.name + '</span>' +
            '<span class="windows"><i></i><i></i></span>' +
            '<span class="door"></span>' +
            '</span>' +
            '<span class="sub">' + b.sub + '</span>' +
            '</button>';
        }).join('') +
        trees +
        '<div class="sidewalk"></div><div class="road"><i></i></div>' +
        '<div class="walker" id="walker" style="left:' + x + 'px">' + A.Avatar.figure(p.avatarConfig) + '</div>' +
        '</div></div>' +
        '<div class="walk-controls">' +
        '<button class="btn btn-round" id="w-left" aria-label="Andar para a esquerda">◀</button>' +
        '<button class="btn btn-green enter-btn hidden" id="w-enter">Entrar</button>' +
        '<span class="walk-tip" id="w-tip">Toque num prédio para entrar</span>' +
        '<button class="btn btn-round" id="w-right" aria-label="Andar para a direita">▶</button>' +
        '</div>' +
        '</div>';

      var street = el.querySelector('#street');
      var walker = el.querySelector('#walker');
      var enterBtn = el.querySelector('#w-enter');
      var tip = el.querySelector('#w-tip');
      var holdTimer = null, walkTimeout = null, dir = 0;
      var minX = 60, maxX = width - 60;

      function nearest() {
        for (var i = 0; i < BUILDINGS.length; i++) if (Math.abs(x - doorX(i)) < 80) return i;
        return -1;
      }
      function updateNear() {
        var i = nearest();
        if (i >= 0) {
          enterBtn.textContent = 'Entrar: ' + BUILDINGS[i].emoji + ' ' + BUILDINGS[i].name;
          enterBtn.classList.remove('hidden'); tip.classList.add('hidden');
          enterBtn.setAttribute('data-b', i);
        } else {
          enterBtn.classList.add('hidden'); tip.classList.remove('hidden');
        }
      }
      function follow(smooth) {
        var target = x - street.clientWidth / 2;
        if (smooth && 'scrollBehavior' in document.documentElement.style) street.scrollTo({ left: target, behavior: 'smooth' });
        else street.scrollLeft = target;
      }
      function setX(nx, animMs) {
        var old = x;
        x = Math.max(minX, Math.min(maxX, nx));
        savedX = x;
        if (x < old) walker.classList.add('flip'); else if (x > old) walker.classList.remove('flip');
        walker.style.transition = animMs ? 'left ' + animMs + 'ms linear' : 'none';
        walker.style.left = x + 'px';
      }
      function enter(i) {
        A.Sound.play('bell');
        A.go(BUILDINGS[i].id);
      }
      function walkTo(i) {
        stopHold();
        clearTimeout(walkTimeout);
        var target = doorX(i);
        var dist = Math.abs(target - x);
        if (dist < 12) { enter(i); return; }
        var ms = Math.min(1600, Math.max(250, dist * 2.2));
        walker.classList.add('walking');
        setX(target, ms);
        follow(true);
        walkTimeout = setTimeout(function () {
          walker.classList.remove('walking');
          updateNear();
          enter(i);
        }, ms + 60);
      }
      function startHold(d) {
        if (dir === d) return;
        stopHold();
        clearTimeout(walkTimeout);
        dir = d;
        walker.classList.add('walking');
        holdTimer = setInterval(function () { setX(x + dir * 7, 0); follow(false); updateNear(); }, 16);
      }
      function stopHold() {
        if (holdTimer) clearInterval(holdTimer);
        holdTimer = null; dir = 0;
        walker.classList.remove('walking');
        updateNear();
      }

      el.querySelectorAll('.building').forEach(function (b) {
        b.addEventListener('click', function () { walkTo(+b.getAttribute('data-b')); });
      });
      enterBtn.addEventListener('click', function () { enter(+enterBtn.getAttribute('data-b')); });

      [['#w-left', -1], ['#w-right', 1]].forEach(function (pair) {
        var btn = el.querySelector(pair[0]);
        btn.addEventListener('pointerdown', function (e) { e.preventDefault(); startHold(pair[1]); });
        btn.addEventListener('touchstart', function (e) { e.preventDefault(); startHold(pair[1]); }, { passive: false });
        ['pointerup', 'pointerleave', 'pointercancel', 'touchend', 'touchcancel'].forEach(function (ev) { btn.addEventListener(ev, stopHold); });
        btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      });

      function onKey(e) {
        if (document.querySelector('.modal-wrap')) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); startHold(-1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); startHold(1); }
        else if (e.key === 'Enter' || e.key === ' ') { var i = nearest(); if (i >= 0) { e.preventDefault(); enter(i); } }
      }
      function onKeyUp(e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') stopHold(); }
      window.addEventListener('keydown', onKey);
      window.addEventListener('keyup', onKeyUp);

      requestAnimationFrame(function () { follow(false); updateNear(); });

      // Dica para quem ainda não tem meta
      if (!p.pinnedRealRewardId && p.coins > 0 && !A._goalTipShown) {
        A._goalTipShown = true;
        setTimeout(function () { A.UI.toast('💡 Dica: escolha uma <b>meta</b> em 🎁 Prêmios Reais!', 3200); }, 1200);
      }

      return function () {
        stopHold();
        clearTimeout(walkTimeout);
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('keyup', onKeyUp);
      };
    }
  });
})(window.AMW);
