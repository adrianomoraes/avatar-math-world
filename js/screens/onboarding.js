/* Tela de boas-vindas e criação do avatar */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';

  A.registerScreen('onboarding', {
    render: function (el) {
      var p = A.state.player;
      var cfg = JSON.parse(JSON.stringify(p.avatarConfig));
      var step = 1;
      var name = p.name || '';
      var familyCode = A.state.familyCode || '';

      function freeOf(cat) { return A.Items.inCat(cat).filter(function (i) { return i.price === 0; }); }

      function draw() {
        if (step === 1) {
          el.innerHTML =
            '<div class="onb">' +
            '<div class="onb-card">' +
            '<div class="logo">Avatar <span>Math</span> World</div>' +
            '<div class="onb-hero">' + A.Avatar.figure(cfg, { mood: 'win' }) + '</div>' +
            '<p class="onb-text">Olá! Bem-vinda à cidade onde <b>contas viram moedas</b>! 🪄<br>Qual é o seu nome?</p>' +
            '<input id="onb-name" class="input big" maxlength="16" autocomplete="off" autocapitalize="words" placeholder="Seu nome" value="' + A.esc(name) + '">' +
            '<input id="onb-code" class="input" maxlength="16" autocomplete="off" placeholder="Código da família (opcional, p/ sincronizar)" value="' + A.esc(familyCode) + '">' +
            '<button class="btn btn-green btn-xl" id="onb-next">Continuar ➜</button>' +
            '</div></div>';
          var inp = el.querySelector('#onb-name');
          var codeInp = el.querySelector('#onb-code');
          var nextBtn = el.querySelector('#onb-next');
          nextBtn.onclick = function () {
            name = inp.value.trim();
            familyCode = codeInp.value.trim();
            if (!name) { inp.classList.add('shake'); setTimeout(function () { inp.classList.remove('shake'); }, 500); inp.focus(); return; }
            A.Sound.play('click');
            if (A.Cloud) {
              nextBtn.disabled = true;
              nextBtn.textContent = 'Buscando... ☁️';
              var key = A.Cloud.makeKey(name, familyCode);
              A.Cloud.fetchByKey(key).then(function (row) {
                if (row && row.data && row.data.onboarded) {
                  A.UI.confirm('Bem-vinda de volta, ' + A.esc(row.data.player.name) + '! 🎉',
                    '<p class="big-center">Encontramos seu progresso na nuvem:<br><b>' + (row.data.player.coins || 0) + '</b> ' + A.UI.coin() + ' · Nível ' + (row.data.player.level || 1) + '</p><p class="center">Quer continuar de onde parou?</p>',
                    'Sim, continuar!', 'Começar novo'
                  ).then(function (ok) {
                    if (ok) {
                      A.Store.replace(row.data, { skipCloudPush: true });
                      A.Sound.play('levelup');
                      A.go('hub');
                    } else {
                      step = 2; draw();
                    }
                  });
                } else {
                  step = 2; draw();
                }
              }).catch(function () {
                step = 2; draw();
              });
            } else {
              step = 2; draw();
            }
          };
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') nextBtn.click(); });
          codeInp.addEventListener('keydown', function (e) { if (e.key === 'Enter') nextBtn.click(); });
          return;
        }

        var row = function (title, cat, key) {
          return '<div class="pick-row"><div class="pick-title">' + title + '</div><div class="pick-items">' +
            freeOf(cat).map(function (it) {
              var c = JSON.parse(JSON.stringify(cfg)); c[key] = it.id;
              var vb = cat === 'top' ? '40 118 120 110' : '34 18 132 132';
              return '<button class="pick' + (cfg[key] === it.id ? ' on' : '') + '" data-key="' + key + '" data-id="' + it.id + '" title="' + A.esc(it.name) + '">' +
                (cat === 'hairColor' ? '<span class="swatch" style="background:' + it.color + '"></span>' : A.Avatar.render(c, { viewBox: vb })) + '</button>';
            }).join('') + '</div></div>';
        };

        el.innerHTML =
          '<div class="onb">' +
          '<div class="onb-card wide">' +
          '<h2>Crie seu avatar, ' + A.esc(name) + '!</h2>' +
          '<div class="creator">' +
          '<div class="creator-preview">' + A.Avatar.figure(cfg) + '</div>' +
          '<div class="creator-opts">' +
          '<div class="pick-row"><div class="pick-title">Pele</div><div class="pick-items">' +
          A.Avatar.SKINS.map(function (s, i) { return '<button class="pick' + (cfg.skin === i ? ' on' : '') + '" data-skin="' + i + '"><span class="swatch" style="background:' + s + '"></span></button>'; }).join('') +
          '</div></div>' +
          row('Cabelo', 'hairStyle', 'hairStyle') +
          row('Cor do cabelo', 'hairColor', 'hairColor') +
          row('Roupa', 'top', 'top') +
          '<p class="hint-small">✨ Mais roupas, cores e pets no <b>Shopping</b> — compre com as moedas que você ganhar!</p>' +
          '</div></div>' +
          '<div class="onb-actions"><button class="btn btn-ghost" id="onb-back">⬅ Voltar</button><button class="btn btn-green btn-xl" id="onb-done">Pronto! Vamos jogar 🎉</button></div>' +
          '<p class="parent-note">👨‍👩‍👧 Responsável: o PIN da Área dos Pais (⚙️) é <b>1234</b>. Troque-o e cadastre os prêmios reais por lá.</p>' +
          '</div></div>';

        el.querySelector('.creator-opts').addEventListener('click', function (e) {
          var b = e.target.closest('.pick');
          if (!b) return;
          A.Sound.play('pop');
          if (b.hasAttribute('data-skin')) cfg.skin = +b.getAttribute('data-skin');
          else cfg[b.getAttribute('data-key')] = b.getAttribute('data-id');
          var scroll = el.querySelector('.creator-opts').scrollTop;
          draw();
          el.querySelector('.creator-opts').scrollTop = scroll;
        });
        el.querySelector('#onb-back').onclick = function () { step = 1; draw(); };
        el.querySelector('#onb-done').onclick = function () {
          p.name = name;
          A.state.familyCode = familyCode;
          p.avatarConfig = cfg;
          A.state.onboarded = true;
          A.Eco.earn(50, 'Presente de boas-vindas', { bypassCap: true, noMultiplier: true });
          A.save();
          if (A.Cloud) A.Cloud.pushNow();
          A.Sound.play('levelup');
          A.UI.confetti(70);
          A.go('hub');
          setTimeout(function () {
            A.UI.modal({
              title: '🎁 Presente de boas-vindas!',
              html: '<p class="big-center">Você ganhou <b>50</b> ' + A.UI.coin() + '</p><p>Ande pela cidade e toque nos prédios.<br>Resolva contas na <b>Escola</b> e na <b>Sorveteria</b> para ganhar mais moedas e trocar por roupas, pets ou <b>prêmios de verdade</b>!</p>',
              buttons: [{ label: 'Vamos lá!', cls: 'btn-green' }]
            });
          }, 500);
        };
      }
      draw();
    }
  });
})(window.AMW);
