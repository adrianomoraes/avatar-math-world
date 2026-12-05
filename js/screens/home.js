/* Minha Casa — quarto decorado e guarda-roupa */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';
  var tab = 'room';

  A.registerScreen('home', {
    render: function (el) {
      var s = A.state, p = s.player, Items = A.Items;

      el.innerHTML =
        '<div class="scene home">' +
        '<div class="scene-top"><button class="btn btn-back" data-back>🏙️ Cidade</button><h1>🏠 Minha Casa</h1>' +
        '<div class="scene-meta seg"><button class="seg-btn" data-tab="room">🛏️ Quarto</button><button class="seg-btn" data-tab="wardrobe">👗 Guarda-roupa</button></div></div>' +
        '<div id="home-body" class="home-body"></div></div>';
      var body = el.querySelector('#home-body');

      function drawRoom() {
        var owned = Items.inCat('room').filter(function (it) { return Items.owned(it.id); });
        body.innerHTML =
          '<div class="room">' +
          '<div class="room-wall"><div class="room-window">🌤️</div></div>' +
          '<div class="room-floor"></div>' +
          owned.map(function (it) {
            return '<span class="room-item" style="left:' + it.pos.left + '%;bottom:' + it.pos.bottom + '%;font-size:' + it.pos.size + 'rem">' + it.emoji + '</span>';
          }).join('') +
          '<div class="room-avatar">' + A.Avatar.figure(p.avatarConfig, { mood: 'happy' }) + '</div>' +
          (owned.length ? '' : '<div class="room-empty">Seu quarto está vazio! 🛋️<br>Compre móveis no <b>Shopping</b>.</div>') +
          '<div class="room-name">Quarto da ' + A.esc(p.name || 'Jogadora') + ' 💖</div>' +
          '</div>';
        body.querySelector('.room-avatar').addEventListener('click', function () {
          A.Sound.play('pop');
          var r = body.querySelector('.room-avatar');
          r.innerHTML = A.Avatar.figure(p.avatarConfig, { mood: 'win' });
          setTimeout(function () { if (r.isConnected) r.innerHTML = A.Avatar.figure(p.avatarConfig); }, 900);
        });
      }

      function drawWardrobe() {
        var cats = Items.CATS.filter(function (c) { return c.slot; });
        body.innerHTML =
          '<div class="wardrobe">' +
          '<div class="fitting"><div class="fit-sign">Espelho 🪞</div>' + A.Avatar.figure(p.avatarConfig) + '</div>' +
          '<div class="wr-list">' +
          '<div class="pick-row"><div class="pick-title">Pele</div><div class="pick-items">' +
          A.Avatar.SKINS.map(function (c, i) { return '<button class="pick' + (p.avatarConfig.skin === i ? ' on' : '') + '" data-skin="' + i + '"><span class="swatch" style="background:' + c + '"></span></button>'; }).join('') +
          '</div></div>' +
          cats.map(function (c) {
            var items = Items.inCat(c.id).filter(function (it) { return Items.owned(it.id); });
            var h = '<div class="pick-row"><div class="pick-title">' + c.icon + ' ' + c.name + '</div><div class="pick-items">';
            if (c.optional) h += '<button class="pick' + (!p.avatarConfig[c.slot] ? ' on' : '') + '" data-slot="' + c.slot + '" data-id="">🚫</button>';
            h += items.map(function (it) {
              var vis;
              if (it.cat === 'hairColor') vis = '<span class="swatch" style="background:' + (it.gradient ? 'linear-gradient(135deg,' + it.gradient.join(',') + ')' : it.color) + '"></span>';
              else if (it.emoji) vis = '<span class="pick-emoji">' + it.emoji + '</span>';
              else {
                var cfg = JSON.parse(JSON.stringify(p.avatarConfig)); cfg[c.slot] = it.id;
                var vb = c.id === 'top' ? '40 118 120 120' : c.id === 'bottom' ? '40 186 120 100' : c.id === 'shoes' ? '55 236 90 52' : c.id === 'bag' ? '20 20 160 230' : '34 14 132 132';
                vis = A.Avatar.render(cfg, { viewBox: vb });
              }
              return '<button class="pick' + (p.avatarConfig[c.slot] === it.id ? ' on' : '') + '" data-slot="' + c.slot + '" data-id="' + it.id + '" title="' + A.esc(it.name) + '">' + vis + '</button>';
            }).join('');
            if (!items.length) h += '<span class="hint-small">Nada ainda — veja no Shopping 🛍️</span>';
            return h + '</div></div>';
          }).join('') +
          '</div></div>';
        body.querySelector('.wr-list').addEventListener('click', function (e) {
          var b = e.target.closest('.pick');
          if (!b) return;
          A.Sound.play('pop');
          if (b.hasAttribute('data-skin')) p.avatarConfig.skin = +b.getAttribute('data-skin');
          else p.avatarConfig[b.getAttribute('data-slot')] = b.getAttribute('data-id') || null;
          A.save();
          var sc = body.querySelector('.wr-list').scrollTop;
          drawWardrobe();
          body.querySelector('.wr-list').scrollTop = sc;
          A.HUD.update();
        });
      }

      function draw() {
        el.querySelectorAll('.seg-btn').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
        if (tab === 'room') drawRoom(); else drawWardrobe();
      }
      el.querySelector('.seg').addEventListener('click', function (e) {
        var b = e.target.closest('.seg-btn');
        if (!b) return;
        A.Sound.play('click');
        tab = b.getAttribute('data-tab');
        draw();
      });
      draw();
    }
  });
})(window.AMW);
