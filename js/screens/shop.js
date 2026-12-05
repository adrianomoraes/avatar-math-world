/* Shopping virtual — provador e compras com moedas */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';
  var lastCat = 'top';

  function viewBoxFor(cat) {
    switch (cat) {
      case 'top': return '40 118 120 120';
      case 'bottom': return '40 186 120 100';
      case 'shoes': return '55 236 90 52';
      case 'bag': return '20 20 160 230';
      default: return '34 14 132 132';
    }
  }

  A.registerScreen('shop', {
    render: function (el) {
      var s = A.state, p = s.player;
      var Items = A.Items;
      var cat = lastCat;
      var preview = JSON.parse(JSON.stringify(p.avatarConfig));
      var selected = null;

      el.innerHTML =
        '<div class="scene shop">' +
        '<div class="scene-top"><button class="btn btn-back" data-back>🏙️ Cidade</button><h1>🛍️ Shopping</h1><div class="scene-meta"></div></div>' +
        '<div class="shop-body">' +
        '<div class="fitting"><div class="fit-sign">Provador ✨</div><div id="prev"></div><button class="btn btn-small btn-ghost" id="undo">↺ Desfazer</button></div>' +
        '<div class="catalog">' +
        '<div class="tabs" id="tabs">' + Items.CATS.map(function (c) { return '<button class="tab" data-cat="' + c.id + '">' + c.icon + '<span>' + c.name + '</span></button>'; }).join('') + '</div>' +
        '<div class="grid" id="grid"></div>' +
        '</div></div>' +
        '<div class="buybar" id="buybar"></div>' +
        '</div>';
      var $ = function (sel) { return el.querySelector(sel); };

      function drawPreview() {
        if (cat === 'room' && selected && selected.cat === 'room') {
          $('#prev').innerHTML = '<div class="room-preview"><span style="font-size:5rem">' + selected.emoji + '</span><small>Para o seu quarto</small></div>';
        } else {
          $('#prev').innerHTML = A.Avatar.figure(preview);
        }
      }

      function drawTabs() {
        el.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('on', t.getAttribute('data-cat') === cat); });
      }

      function drawGrid() {
        var c = Items.catById(cat);
        var list = Items.inCat(cat).slice().sort(function (a, b) { return a.price - b.price; });
        $('#grid').innerHTML = list.map(function (it) {
          var owned = Items.owned(it.id);
          var wearing = c.slot && p.avatarConfig[c.slot] === it.id;
          var isSel = selected && selected.id === it.id;
          var visual;
          if (it.cat === 'hairColor') visual = '<span class="swatch big" style="background:' + (it.gradient ? 'linear-gradient(135deg,' + it.gradient.join(',') + ')' : it.color) + '"></span>';
          else if (it.emoji) visual = '<span class="item-emoji">' + it.emoji + '</span>';
          else {
            var cfg = JSON.parse(JSON.stringify(preview));
            cfg[c.slot] = it.id;
            visual = A.Avatar.render(cfg, { viewBox: viewBoxFor(cat) });
          }
          var tag = owned ? (wearing ? '<span class="tag on">Usando</span>' : '<span class="tag own">Seu ✓</span>') : '<span class="tag price">' + A.UI.coin() + ' ' + it.price + '</span>';
          if (it.price === 0 && !wearing) tag = '<span class="tag own">Grátis</span>';
          return '<button class="item-card' + (isSel ? ' sel' : '') + (owned ? ' owned' : '') + '" data-id="' + it.id + '">' +
            '<span class="item-visual">' + visual + '</span><span class="item-name">' + A.esc(it.name) + '</span>' + tag + '</button>';
        }).join('');
      }

      function goalNote(cost) {
        var gid = p.pinnedRealRewardId;
        if (!gid) return '';
        var g = s.realRewards.filter(function (r) { return r.id === gid && r.active; })[0];
        if (!g) return '';
        var after = p.coins - cost;
        var left = g.cost - after;
        if (left <= 0) return '';
        return '<div class="goal-note">🎯 Sua meta ' + A.esc(g.icon) + ' ' + A.esc(g.title) + ' ficaria a <b>' + left + '</b> moedas.</div>';
      }

      function drawBuybar() {
        var bb = $('#buybar');
        if (!selected) {
          bb.innerHTML = '<div class="bb-msg">👆 Toque em um item para experimentar!</div>';
          return;
        }
        var it = selected;
        var c = Items.catById(it.cat);
        var owned = Items.owned(it.id);
        var h = '<div class="bb-item"><b>' + A.esc(it.name) + '</b></div>';
        if (owned) {
          if (it.cat === 'room') h += '<div class="bb-msg">✅ Já está no seu quarto!</div>';
          else if (p.avatarConfig[c.slot] === it.id) h += '<div class="bb-msg">✅ Você está usando</div>' + (c.optional ? '<button class="btn btn-ghost" id="takeoff">Tirar</button>' : '');
          else h += '<button class="btn btn-blue" id="wear">Usar agora 👗</button>';
        } else if (p.coins >= it.price) {
          h += '<div class="bb-calc">' + p.coins + ' − ' + it.price + ' = <b>' + (p.coins - it.price) + '</b> ' + A.UI.coin() + ' sobram' + goalNote(it.price) + '</div>' +
            '<button class="btn btn-green" id="buy">Comprar ' + A.UI.coin() + ' ' + it.price + '</button>';
        } else {
          h += '<div class="bb-calc">Faltam <b>' + (it.price - p.coins) + '</b> ' + A.UI.coin() + '<br><small>Resolva desafios na Escola ou na Sorveteria!</small></div>' +
            '<button class="btn" disabled>Comprar ' + A.UI.coin() + ' ' + it.price + '</button>';
        }
        bb.innerHTML = h;
        var buy = $('#buy'), wear = $('#wear'), off = $('#takeoff');
        if (buy) buy.onclick = function () { doBuy(it); };
        if (wear) wear.onclick = function () { equip(it); A.Sound.play('pop'); A.UI.toast('Ficou lindo! 💖'); drawAll(); A.HUD.update(); };
        if (off) off.onclick = function () { p.avatarConfig[c.slot] = null; preview[c.slot] = null; A.save(); drawAll(); A.HUD.update(); };
      }

      function equip(it) {
        var c = Items.catById(it.cat);
        if (!c.slot) return;
        p.avatarConfig[c.slot] = it.id;
        preview[c.slot] = it.id;
        A.save();
      }

      function doBuy(it) {
        A.UI.confirm('Comprar ' + A.esc(it.name) + '?',
          '<p class="big-center">' + (it.emoji ? '<span style="font-size:3rem">' + it.emoji + '</span><br>' : '') +
          'Custa <b>' + it.price + '</b> ' + A.UI.coin() + '<br>Você tem ' + p.coins + ' e vai ficar com <b>' + (p.coins - it.price) + '</b>.</p>',
          'Comprar!', 'Agora não'
        ).then(function (ok) {
          if (!ok) return;
          if (!A.Eco.spend(it.price, 'Shopping: ' + it.name)) { A.UI.toast('Moedas insuficientes'); return; }
          p.ownedVirtualItems.push(it.id);
          if (it.cat !== 'room') equip(it);
          A.save();
          A.Sound.play('buy');
          A.UI.confetti(40);
          A.UI.toast(it.cat === 'room' ? '🏠 Foi para o seu quarto!' : '🛍️ Comprado! Já está usando.');
          A.HUD.update();
          drawAll();
        });
      }

      function drawAll() { drawTabs(); drawGrid(); drawPreview(); drawBuybar(); }

      $('#tabs').addEventListener('click', function (e) {
        var t = e.target.closest('.tab');
        if (!t) return;
        A.Sound.play('click');
        cat = lastCat = t.getAttribute('data-cat');
        selected = null;
        drawAll();
        $('#grid').scrollTop = 0;
      });
      $('#grid').addEventListener('click', function (e) {
        var b = e.target.closest('.item-card');
        if (!b) return;
        var it = Items.byId[b.getAttribute('data-id')];
        var c = Items.catById(it.cat);
        A.Sound.play('pop');
        selected = it;
        if (c.slot) {
          if (c.optional && preview[c.slot] === it.id && !Items.owned(it.id)) preview[c.slot] = p.avatarConfig[c.slot];
          else preview[c.slot] = it.id;
        }
        var sc = $('#grid').scrollTop;
        drawAll();
        $('#grid').scrollTop = sc;
      });
      $('#undo').onclick = function () {
        preview = JSON.parse(JSON.stringify(p.avatarConfig));
        selected = null;
        drawAll();
      };

      drawAll();
    }
  });
})(window.AMW);
