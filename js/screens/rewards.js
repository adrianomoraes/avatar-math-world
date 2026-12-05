/* Quiosque de Prêmios Reais + Meus Vales */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';

  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  A.fmtDate = fmtDate;

  A.registerScreen('rewards', {
    render: function (el) {
      var s = A.state, p = s.player;
      var tab = A.rewardsTab || 'premios';
      A.rewardsTab = null;

      el.innerHTML =
        '<div class="scene rewards">' +
        '<div class="scene-top"><button class="btn btn-back" data-back>🏙️ Cidade</button><h1>🎁 Prêmios Reais</h1>' +
        '<div class="scene-meta seg"><button class="seg-btn" data-tab="premios">🎁 Prêmios</button><button class="seg-btn" data-tab="vales">🎟️ Meus Vales</button></div></div>' +
        '<div id="rw-body" class="rw-body"></div></div>';
      var body = el.querySelector('#rw-body');

      function drawPrizes() {
        var list = s.realRewards.filter(function (r) { return r.active; }).sort(function (a, b) { return a.cost - b.cost; });
        if (!list.length) {
          body.innerHTML = '<div class="empty">Ainda não há prêmios. Peça para um adulto cadastrar na Área dos Pais ⚙️</div>';
          return;
        }
        body.innerHTML =
          '<p class="rw-intro">Junte moedas e troque por prêmios <b>de verdade</b>! Toque na ⭐ para escolher sua <b>meta</b>.</p>' +
          '<div class="prize-grid">' + list.map(function (r) {
            var pct = Math.min(100, Math.round(p.coins / r.cost * 100));
            var can = p.coins >= r.cost;
            var pinned = p.pinnedRealRewardId === r.id;
            return '<div class="prize-card' + (pinned ? ' pinned' : '') + (can ? ' can' : '') + '">' +
              '<button class="pin-star' + (pinned ? ' on' : '') + '" data-pin="' + r.id + '" aria-label="Marcar como meta">' + (pinned ? '⭐' : '☆') + '</button>' +
              '<div class="prize-icon">' + A.esc(r.icon) + '</div>' +
              '<div class="prize-title">' + A.esc(r.title) + '</div>' +
              '<div class="prize-cost">' + A.UI.coin() + ' ' + r.cost + '</div>' +
              '<div class="goal-bar"><i style="width:' + pct + '%"></i></div>' +
              (can
                ? '<button class="btn btn-green btn-small" data-redeem="' + r.id + '">Resgatar!</button>'
                : '<div class="prize-left">Faltam <b>' + (r.cost - p.coins) + '</b></div>') +
              '</div>';
          }).join('') + '</div>';
      }

      function drawVouchers() {
        var pending = s.vouchers.filter(function (v) { return v.status === 'pending'; });
        var hist = s.vouchers.filter(function (v) { return v.status !== 'pending'; }).slice(0, 30);
        var card = function (v) {
          var r = s.realRewards.filter(function (x) { return x.id === v.rewardId; })[0];
          var icon = v.icon || (r && r.icon) || '🎁';
          var st = v.status === 'pending' ? '<span class="v-status pending">⏳ Aguardando entrega</span>'
            : v.status === 'delivered' ? '<span class="v-status ok">✅ Entregue ' + fmtDate(v.redeemedAt) + '</span>'
              : '<span class="v-status cancel">↩️ Cancelado (moedas devolvidas)</span>';
          return '<div class="voucher ' + v.status + '">' +
            '<div class="v-icon">' + A.esc(icon) + '</div>' +
            '<div class="v-info"><b>' + A.esc(v.title) + '</b><small>Código <code>' + v.code + '</code> · ' + fmtDate(v.createdAt) + '</small>' + st + '</div>' +
            (v.status === 'pending' ? '<button class="btn btn-small btn-blue" data-deliver="' + v.id + '">👨‍👩‍👧 Entregue</button>' : '') +
            '</div>';
        };
        body.innerHTML =
          '<h3 class="rw-h">Vales para receber</h3>' +
          (pending.length ? pending.map(card).join('') : '<div class="empty small">Nenhum vale pendente. Resgate um prêmio! 🎁</div>') +
          (hist.length ? '<h3 class="rw-h">Histórico</h3>' + hist.map(card).join('') : '') +
          '<p class="hint-small">Quando um adulto entregar o prêmio, ele toca em “Entregue” e digita o PIN.</p>';
      }

      function draw() {
        el.querySelectorAll('.seg-btn').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
        if (tab === 'premios') drawPrizes(); else drawVouchers();
      }

      function redeem(id) {
        var r = s.realRewards.filter(function (x) { return x.id === id; })[0];
        if (!r || p.coins < r.cost) return;
        A.UI.confirm('Trocar moedas?',
          '<p class="big-center"><span style="font-size:3.2rem">' + A.esc(r.icon) + '</span><br>Quer trocar <b>' + r.cost + '</b> ' + A.UI.coin() + ' por<br><b>' + A.esc(r.title) + '</b>?</p>' +
          '<p class="center">Você tem ' + p.coins + ' → vai sobrar <b>' + (p.coins - r.cost) + '</b>.</p>',
          'Sim, quero!', 'Ainda não'
        ).then(function (ok) {
          if (!ok) return;
          if (!A.Eco.spend(r.cost, 'Prêmio real: ' + r.title)) return;
          var v = {
            id: A.Store.uid('v'), rewardId: r.id, title: r.title, icon: r.icon, cost: r.cost,
            code: A.Store.voucherCode(), status: 'pending', createdAt: new Date().toISOString(), redeemedAt: null
          };
          s.vouchers.unshift(v);
          if (p.pinnedRealRewardId === r.id) p.pinnedRealRewardId = null;
          A.save();
          A.Sound.play('levelup');
          A.UI.confetti(80);
          A.HUD.update();
          A.UI.modal({
            title: '🎟️ Vale criado!',
            html: '<div class="voucher-big"><div class="v-icon">' + A.esc(r.icon) + '</div><b>' + A.esc(r.title) + '</b><code>' + v.code + '</code><small>Mostre este vale para um adulto!</small></div>',
            buttons: [{ label: 'Ver meus vales', cls: 'btn-green', onClick: function (c) { c(); tab = 'vales'; draw(); } }]
          });
        });
      }

      function deliver(id) {
        A.UI.requireParent('Adulto: confirme a entrega do prêmio').then(function (ok) {
          if (!ok) return;
          var v = s.vouchers.filter(function (x) { return x.id === id; })[0];
          if (!v) return;
          v.status = 'delivered';
          v.redeemedAt = new Date().toISOString();
          A.save();
          A.Sound.play('bell');
          A.UI.toast('✅ Prêmio entregue! Aproveite! 🥳');
          A.HUD.update();
          draw();
        });
      }

      el.querySelector('.seg').addEventListener('click', function (e) {
        var b = e.target.closest('.seg-btn');
        if (!b) return;
        A.Sound.play('click');
        tab = b.getAttribute('data-tab');
        draw();
      });
      body.addEventListener('click', function (e) {
        var pin = e.target.closest('[data-pin]');
        if (pin) {
          var id = pin.getAttribute('data-pin');
          p.pinnedRealRewardId = p.pinnedRealRewardId === id ? null : id;
          A.save();
          A.Sound.play('pop');
          if (p.pinnedRealRewardId) A.UI.toast('⭐ Meta escolhida! Veja o progresso lá em cima.');
          A.HUD.update();
          draw();
          return;
        }
        var rd = e.target.closest('[data-redeem]');
        if (rd) { redeem(rd.getAttribute('data-redeem')); return; }
        var dv = e.target.closest('[data-deliver]');
        if (dv) deliver(dv.getAttribute('data-deliver'));
      });
      draw();
    }
  });
})(window.AMW);
