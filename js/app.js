/* App: roteador por hash, HUD, missão diária e inicialização */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';
  var screens = A._screens = A._screens || {};
  var cleanup = null;
  var current = null;

  A.registerScreen = function (name, obj) { screens[name] = obj; };
  A.currentScreen = function () { return current; };

  function route() {
    var name = (location.hash || '').replace(/^#\/?/, '') || 'hub';
    if (!A.state.onboarded) name = 'onboarding';
    else if (name === 'onboarding') name = 'hub';
    if (!screens[name]) name = 'hub';
    if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } }
    cleanup = null;
    A.Store.dailyCheck();
    var el = document.getElementById('screen');
    el.className = 'screen screen-' + name;
    el.innerHTML = '';
    current = name;
    HUD.setVisible(name !== 'onboarding');
    HUD.update();
    try { cleanup = screens[name].render(el) || null; } catch (e) { console.error(e); el.innerHTML = '<p style="padding:20px">Ops! Algo deu errado. <a href="#/hub">Voltar</a></p>'; }
    el.scrollTop = 0;
  }

  A.go = function (name) {
    if (location.hash === '#/' + name) route();
    else location.hash = '#/' + name;
  };
  A.refresh = route;

  /* ---------------- HUD ---------------- */
  var shownCoins = null;
  var HUD = {
    setVisible: function (v) { document.getElementById('hud').classList.toggle('hidden', !v); },
    update: function () {
      var s = A.state, p = s.player;
      var hud = document.getElementById('hud');
      var pending = s.vouchers.filter(function (v) { return v.status === 'pending'; }).length;
      var goal = null;
      if (p.pinnedRealRewardId) {
        goal = s.realRewards.filter(function (r) { return r.id === p.pinnedRealRewardId && r.active; })[0] || null;
      }
      var goalHtml = '';
      if (goal) {
        var pct = Math.min(100, Math.round(p.coins / goal.cost * 100));
        var left = goal.cost - p.coins;
        goalHtml = '<button class="hud-goal" data-hud="rewards" title="Minha meta">' +
          '<span class="goal-icon">' + A.esc(goal.icon) + '</span>' +
          '<span class="goal-info"><span class="goal-bar"><i style="width:' + pct + '%"></i></span>' +
          '<small>' + (left > 0 ? p.coins + ' / ' + goal.cost + ' — faltam ' + left + '!' : 'Meta alcançada! 🎉') + '</small></span></button>';
      }
      var from = shownCoins === null ? p.coins : shownCoins;
      hud.innerHTML =
        '<button class="hud-avatar" data-hud="home" aria-label="Minha casa">' + A.Avatar.render(p.avatarConfig, { headOnly: true }) + '</button>' +
        '<div class="hud-name"><b>' + A.esc(p.name || 'Jogadora') + '</b><small>Nível ' + p.level + ' · ⭐ ' + p.xp + '</small></div>' +
        '<div class="hud-coins" id="hud-coins">' + A.UI.coin() + '<b id="hud-coin-val">' + from + '</b></div>' +
        goalHtml +
        '<div class="hud-btns">' +
        '<button class="hud-btn" data-hud="vouchers" aria-label="Meus vales">🎟️' + (pending ? '<span class="badge">' + pending + '</span>' : '') + '</button>' +
        '<button class="hud-btn" data-hud="sound" aria-label="Som">' + (s.settings.sound ? '🔊' : '🔇') + '</button>' +
        '<button class="hud-btn" data-hud="parents" aria-label="Área dos pais">⚙️</button>' +
        '</div>';
      animateCoins(from, p.coins);
    }
  };

  function animateCoins(from, to) {
    var el = document.getElementById('hud-coin-val');
    shownCoins = to;
    if (!el || from === to) return;
    var start = null, dur = 600;
    function step(ts) {
      if (start === null) start = ts;
      var k = Math.min(1, (ts - start) / dur);
      var e = document.getElementById('hud-coin-val');
      if (!e) return;
      e.textContent = Math.round(from + (to - from) * k);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  document.addEventListener('click', function (e) {
    var back = e.target.closest('[data-back]');
    if (back) {
      A.Sound.play('click');
      A.go('hub');
      return;
    }
    var b = e.target.closest('[data-hud]');
    if (!b) return;
    var act = b.getAttribute('data-hud');
    A.Sound.play('click');
    if (act === 'home') A.go('home');
    else if (act === 'rewards') A.go('rewards');
    else if (act === 'vouchers') { A.rewardsTab = 'vales'; A.go('rewards'); }
    else if (act === 'sound') { A.state.settings.sound = !A.state.settings.sound; A.save(); HUD.update(); }
    else if (act === 'parents') A.Parents.open();
  });

  A.HUD = HUD;

  /* ---------------- Missão diária ---------------- */
  A.Missions = {
    mark: function (which) {
      var m = A.state.player.dailyMission;
      m[which] = true;
      A.save();
    },
    // entrega o bônus se as duas atividades foram cumpridas
    check: function () {
      var m = A.state.player.dailyMission;
      if (m.school && m.icecream && !m.claimed) {
        m.claimed = true;
        A.Eco.earn(25, 'Missão diária', { bypassCap: true, noMultiplier: true });
        setTimeout(function () {
          A.Sound.play('levelup');
          A.UI.confetti(60);
          A.UI.modal({
            title: '🏆 Missão do dia cumprida!',
            html: '<p class="big-center">Você ganhou <b>25</b> ' + A.UI.coin() + ' de bônus!</p>',
            buttons: [{ label: 'Oba!', cls: 'btn-green' }]
          });
          HUD.update();
        }, 400);
        return true;
      }
      return false;
    }
  };

  /* ---------------- Init ---------------- */
  function seedDemo() {
    var s = A.state;
    if (s.onboarded) return;
    s.onboarded = true;
    s.player.name = 'Demo';
    s.player.coins = 450;
    s.player.xp = 520;
    s.player.pinnedRealRewardId = 'rw_02';
    s.player.avatarConfig.hairStyle = 'hair_braids';
    s.player.avatarConfig.hairColor = 'hc_rainbow';
    s.player.avatarConfig.top = 'top_galaxy';
    s.player.avatarConfig.pet = 'pet_cat';
    s.player.avatarConfig.acc = 'acc_bow';
    s.player.ownedVirtualItems = ['hair_braids', 'hc_rainbow', 'top_galaxy', 'pet_cat', 'acc_bow', 'room_bed', 'room_teddy', 'room_plant', 'room_rug'];
    A.save();
  }

  function init() {
    A.Store.load();
    if (/[?&]demo\b/.test(location.search)) seedDemo();

    // Bloqueia zoom por gesto de pinça no iOS (o jogo já é responsivo)
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    document.addEventListener('dblclick', function (e) { e.preventDefault(); });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        if (A.Store.dailyCheck()) HUD.update();
        if (A.Cloud) A.Cloud.pullIfNewer();
      }
    });

    window.addEventListener('hashchange', route);
    route();
    if (A.Cloud) A.Cloud.pullIfNewer();

    if (!A.Store.isStorageOk()) {
      A.UI.toast('⚠️ O navegador não está deixando salvar (modo privado?). O progresso pode se perder.', 5000);
    }

    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window.AMW);
