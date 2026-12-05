/* Painel dos Pais (protegido por PIN) */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';
  var EMOJIS = ['🎬', '🎮', '🍕', '🍦', '🎡', '🧸', '📱', '🛝', '🏊', '🎨', '📚', '🍫', '🎂', '🛍️', '⚽', '🎤', '🛌', '🌙', '🐶', '🎁'];
  var TABS = [
    ['premios', '🎁 Prêmios'], ['vales', '🎟️ Vales'], ['economia', '💰 Moedas'],
    ['matematica', '🧮 Matemática'], ['relatorio', '📊 Relatório'], ['conta', '🔧 Ajustes']
  ];
  var OPS = ['addition', 'subtraction', 'multiplication', 'division'];

  function open() {
    A.UI.requireParent().then(function (ok) { if (ok) panel(); });
  }

  function panel() {
    var s = A.state, p = s.player, c = s.parentConfig;
    var tab = 'premios';
    var wrap = document.createElement('div');
    wrap.className = 'parents-wrap';
    wrap.innerHTML =
      '<div class="parents">' +
      '<div class="pp-top"><h2>👨‍👩‍👧 Área dos Pais</h2><button class="btn btn-small btn-ghost" data-pp="close">Fechar ✕</button></div>' +
      '<div class="pp-tabs">' + TABS.map(function (t) { return '<button class="pp-tab" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="pp-body" id="pp-body"></div></div>';
    document.getElementById('overlay-root').appendChild(wrap);
    requestAnimationFrame(function () { wrap.classList.add('show'); });
    var body = wrap.querySelector('#pp-body');

    function close() {
      wrap.classList.remove('show');
      setTimeout(function () { wrap.remove(); }, 250);
      A.refresh();
    }

    if (c.pinIsDefault) {
      setTimeout(function () { A.UI.toast('🔐 Recomendado: troque o PIN padrão (1234) em “Ajustes”.', 4000); }, 400);
    }

    function draw() {
      wrap.querySelectorAll('.pp-tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
      var fn = { premios: tPrizes, vales: tVouchers, economia: tEconomy, matematica: tMath, relatorio: tReport, conta: tAccount }[tab];
      body.innerHTML = fn();
      body.scrollTop = 0;
    }

    /* ---------- Prêmios ---------- */
    function prizeForm(r) {
      r = r || { icon: '🎁', title: '', cost: 100 };
      return '<div class="pp-form">' +
        '<div class="emoji-pick">' + EMOJIS.map(function (e) { return '<button class="emo' + (e === r.icon ? ' on' : '') + '" data-emo="' + e + '">' + e + '</button>'; }).join('') + '</div>' +
        '<label>Ícone <input class="input" id="f-icon" maxlength="8" value="' + A.esc(r.icon) + '"></label>' +
        '<label>Prêmio <input class="input" id="f-title" maxlength="40" placeholder="Ex.: Escolher o filme de sexta" value="' + A.esc(r.title) + '"></label>' +
        '<label>Custo em moedas <input class="input" id="f-cost" type="number" inputmode="numeric" min="1" step="1" value="' + r.cost + '"></label>' +
        '</div>';
    }
    function bindEmoji(root) {
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-emo]');
        if (!b) return;
        root.querySelector('#f-icon').value = b.getAttribute('data-emo');
        root.querySelectorAll('.emo').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    }
    function readForm(root) {
      var icon = root.querySelector('#f-icon').value.trim() || '🎁';
      var title = root.querySelector('#f-title').value.trim();
      var cost = Math.round(+root.querySelector('#f-cost').value);
      if (!title) { A.UI.toast('Escreva o nome do prêmio'); return null; }
      if (!(cost > 0)) { A.UI.toast('Custo precisa ser maior que zero'); return null; }
      return { icon: icon, title: title, cost: cost };
    }
    function editPrize(id) {
      var r = id ? s.realRewards.filter(function (x) { return x.id === id; })[0] : null;
      A.UI.modal({
        title: r ? 'Editar prêmio' : 'Novo prêmio', html: prizeForm(r), cls: 'wide',
        onOpen: function (el) { bindEmoji(el); },
        buttons: [
          { label: 'Cancelar', cls: 'btn-ghost' },
          {
            label: 'Salvar', cls: 'btn-green', onClick: function (close, el) {
              var v = readForm(el);
              if (!v) return;
              if (r) { r.icon = v.icon; r.title = v.title; r.cost = v.cost; }
              else s.realRewards.push({ id: A.Store.uid('rw'), icon: v.icon, title: v.title, cost: v.cost, active: true });
              A.save(); close(); draw();
            }
          }
        ]
      });
    }
    function tPrizes() {
      return '<p class="pp-help">Cadastre prêmios da vida real. A criança troca moedas por um <b>vale</b>, e você confirma a entrega na aba Vales.</p>' +
        '<button class="btn btn-green" data-pp="new-prize">＋ Novo prêmio</button>' +
        '<div class="pp-list">' + s.realRewards.map(function (r) {
          return '<div class="pp-row' + (r.active ? '' : ' off') + '">' +
            '<span class="pp-ico">' + A.esc(r.icon) + '</span>' +
            '<span class="pp-main"><b>' + A.esc(r.title) + '</b><small>' + r.cost + ' moedas' + (r.active ? '' : ' · pausado') + '</small></span>' +
            '<button class="btn btn-small btn-ghost" data-pp="toggle-prize" data-id="' + r.id + '">' + (r.active ? '⏸ Pausar' : '▶ Ativar') + '</button>' +
            '<button class="btn btn-small btn-blue" data-pp="edit-prize" data-id="' + r.id + '">✏️</button>' +
            '<button class="btn btn-small btn-red" data-pp="del-prize" data-id="' + r.id + '">🗑</button>' +
            '</div>';
        }).join('') + '</div>';
    }

    /* ---------- Vales ---------- */
    function tVouchers() {
      var pending = s.vouchers.filter(function (v) { return v.status === 'pending'; });
      var hist = s.vouchers.filter(function (v) { return v.status !== 'pending'; }).slice(0, 40);
      return '<h3>Pendentes de entrega (' + pending.length + ')</h3>' +
        (pending.length ? pending.map(function (v) {
          return '<div class="pp-row"><span class="pp-ico">' + A.esc(v.icon || '🎁') + '</span><span class="pp-main"><b>' + A.esc(v.title) + '</b><small>' + v.code + ' · ' + v.cost + ' moedas · ' + A.fmtDate(v.createdAt) + '</small></span>' +
            '<button class="btn btn-small btn-green" data-pp="deliver" data-id="' + v.id + '">✅ Confirmar entrega</button>' +
            '<button class="btn btn-small btn-red" data-pp="refund" data-id="' + v.id + '">↩️ Cancelar e estornar</button></div>';
        }).join('') : '<p class="pp-help">Nenhum vale pendente.</p>') +
        '<h3>Histórico</h3>' +
        (hist.length ? hist.map(function (v) {
          return '<div class="pp-row off"><span class="pp-ico">' + A.esc(v.icon || '🎁') + '</span><span class="pp-main"><b>' + A.esc(v.title) + '</b><small>' + v.code + ' · ' +
            (v.status === 'delivered' ? 'Entregue ' + A.fmtDate(v.redeemedAt) : 'Cancelado / estornado') + '</small></span></div>';
        }).join('') : '<p class="pp-help">Vazio.</p>');
    }

    /* ---------- Economia ---------- */
    function tEconomy() {
      return '<div class="pp-cards">' +
        '<div class="pp-stat"><small>Saldo atual</small><b>' + p.coins + ' ' + A.UI.coin() + '</b></div>' +
        '<div class="pp-stat"><small>Ganhas hoje</small><b>' + p.coinsEarnedToday + ' / ' + c.dailyCoinCap + '</b></div>' +
        '<div class="pp-stat"><small>Estrelas (XP)</small><b>' + p.xp + ' ⭐</b></div>' +
        '</div>' +
        '<div class="pp-form">' +
        '<label>Teto diário de moedas <input class="input" id="e-cap" type="number" inputmode="numeric" min="0" step="10" value="' + c.dailyCoinCap + '"></label>' +
        '<p class="pp-help">Depois do teto, a criança continua ganhando ⭐ (XP), mas não moedas — evita “farmar” prêmios reais.</p>' +
        '<label>Multiplicador de moedas <select class="input" id="e-mult">' +
        [0.5, 1, 1.5, 2].map(function (m) { return '<option value="' + m + '"' + (+c.coinMultiplier === m ? ' selected' : '') + '>' + m + '×</option>'; }).join('') +
        '</select></label>' +
        '<button class="btn btn-blue" data-pp="save-eco">Salvar</button>' +
        '</div>' +
        '<h3>Ajuste manual de saldo</h3>' +
        '<div class="pp-form inline">' +
        '<input class="input" id="adj-amt" type="number" inputmode="numeric" min="1" placeholder="Qtd." style="max-width:110px">' +
        '<input class="input" id="adj-why" maxlength="40" placeholder="Motivo (ex.: arrumou o quarto)">' +
        '<button class="btn btn-green" data-pp="adj-plus">＋ Dar</button>' +
        '<button class="btn btn-red" data-pp="adj-minus">− Tirar</button>' +
        '</div>' +
        '<h3>Extrato recente</h3>' +
        '<div class="ledger">' + (s.ledger.slice(0, 40).map(function (l) {
          return '<div class="ledger-row"><span>' + A.fmtDate(l.t) + '</span><span>' + A.esc(l.source) + '</span><b class="' + (l.amount >= 0 ? 'pos' : 'neg') + '">' + (l.amount >= 0 ? '+' : '') + l.amount + '</b></div>';
        }).join('') || '<p class="pp-help">Sem movimentações.</p>') + '</div>';
    }

    /* ---------- Matemática ---------- */
    function tMath() {
      var names = A.Engine.OP_NAMES;
      return '<div class="pp-form">' +
        '<h3>Operações ativas</h3><div class="checks">' +
        OPS.map(function (o) { return '<label class="check"><input type="checkbox" data-op="' + o + '"' + (c.enabledOperations.indexOf(o) >= 0 ? ' checked' : '') + '> ' + names[o] + '</label>'; }).join('') +
        '</div>' +
        '<p class="pp-help">Nível 1: + e − sem reserva até 50 · Nível 2: + e − com reserva até 100 · Nível 3: inclui tabuadas, dobro/metade e divisão exata.</p>' +
        '<h3>Tabuadas usadas</h3><div class="checks">' +
        [2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (t) { return '<label class="check"><input type="checkbox" data-tab-n="' + t + '"' + (c.tables.indexOf(t) >= 0 ? ' checked' : '') + '> ' + t + '</label>'; }).join('') +
        '</div>' +
        '<label>Nível atual <select class="input" id="m-level">' + [1, 2, 3].map(function (l) { return '<option' + (p.level === l ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '</select></label>' +
        '<label>Nível máximo <select class="input" id="m-max">' + [1, 2, 3].map(function (l) { return '<option' + (c.maxLevel === l ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '</select></label>' +
        '<p class="pp-help">Adaptação automática: 5 acertos rápidos seguidos sobem 1 nível; 2 erros seguidos descem 1 nível e mostram a dica visual.</p>' +
        '<label>Tempo por conta (Escola) <select class="input" id="m-timer">' +
        [[0, 'Sem cronômetro'], [10, '10 s'], [15, '15 s'], [20, '20 s'], [30, '30 s'], [45, '45 s'], [60, '60 s']].map(function (o) { return '<option value="' + o[0] + '"' + (+c.timerSeconds === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
        '</select></label>' +
        '<label>Contas por rodada (Escola) <select class="input" id="m-qpr">' +
        [5, 8, 10, 12, 15].map(function (n) { return '<option' + (+c.questionsPerRound === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') +
        '</select></label>' +
        '<button class="btn btn-blue" data-pp="save-math">Salvar</button>' +
        '</div>';
    }

    /* ---------- Relatório ---------- */
    function tReport() {
      var ms = s.mathStats, names = A.Engine.OP_NAMES;
      var rows = OPS.map(function (o) {
        var st = ms[o];
        var acc = st.attempts ? Math.round(st.correct / st.attempts * 100) : 0;
        var avg = st.attempts ? (st.totalTimeMs / st.attempts / 1000).toFixed(1) : '–';
        return '<div class="rep-row"><span class="rep-name">' + names[o] + '</span>' +
          '<span class="rep-bar"><i style="width:' + acc + '%;background:' + (acc >= 80 ? '#3ccf7a' : acc >= 60 ? '#ffc83d' : '#ff6b6b') + '"></i></span>' +
          '<span class="rep-num">' + (st.attempts ? acc + '%' : '–') + '</span><span class="rep-num">' + st.attempts + ' contas</span><span class="rep-num">⏱ ' + avg + 's</span></div>';
      }).join('');
      var top = Object.keys(ms.mistakeCounts).sort(function (a, b) { return ms.mistakeCounts[b] - ms.mistakeCounts[a]; }).slice(0, 12);
      return '<div class="pp-cards">' +
        '<div class="pp-stat"><small>Nível atual</small><b>' + p.level + '</b></div>' +
        '<div class="pp-stat"><small>Rodadas Escola</small><b>' + ms.roundsPlayed.school + '</b></div>' +
        '<div class="pp-stat"><small>Rodadas Sorveteria</small><b>' + ms.roundsPlayed.icecream + '</b></div>' +
        '<div class="pp-stat"><small>Melhor sequência</small><b>' + p.bestStreak + ' 🔥</b></div>' +
        '</div>' +
        '<h3>Acerto de primeira por operação</h3>' + rows +
        '<h3>Contas mais erradas (para revisar fora do jogo)</h3>' +
        (top.length ? '<div class="chips">' + top.map(function (k) { return '<span class="chip">' + A.esc(k) + ' <b>×' + ms.mistakeCounts[k] + '</b></span>'; }).join('') + '</div>' : '<p class="pp-help">Nenhum erro registrado ainda. 🎉</p>') +
        (ms.recentMistakes.length ? '<h3>Erros recentes</h3><div class="chips">' + ms.recentMistakes.map(function (k) { return '<span class="chip light">' + A.esc(k) + '</span>'; }).join('') + '</div>' : '');
    }

    /* ---------- Ajustes / backup ---------- */
    function tAccount() {
      var cs = A.Cloud ? A.Cloud.getStatus() : { state: 'idle' };
      var key = A.Cloud ? A.Cloud.currentKey() : '';
      return '<div class="pp-form">' +
        '<label>Nome da criança <input class="input" id="a-name" maxlength="16" value="' + A.esc(p.name) + '"></label>' +
        '<label>Código da família (opcional) <input class="input" id="a-code" maxlength="16" value="' + A.esc(s.familyCode || '') + '"></label>' +
        '<button class="btn btn-blue" data-pp="save-name">Salvar nome e código</button>' +
        '<h3>☁️ Sincronização na nuvem</h3>' +
        '<p class="pp-help">Perfil: <code>' + A.esc(key || '—') + '</code> · Status: <b>' + (cs.state === 'ok' ? '✅ Sincronizado' : cs.state === 'error' ? '⚠️ ' + A.esc(cs.error) : '⏳ Aguardando') + '</b></p>' +
        '<div class="pp-btnrow"><button class="btn btn-green" data-pp="cloud-sync">☁️ Sincronizar agora</button><button class="btn btn-ghost" data-pp="switch-profile">🔄 Trocar perfil</button></div>' +
        '<h3>Segurança</h3>' +
        '<button class="btn btn-blue" data-pp="change-pin">🔐 Trocar PIN</button>' +
        (c.pinIsDefault ? '<p class="pp-help warn">Você ainda está usando o PIN padrão 1234.</p>' : '') +
        '<h3>Backup (evita perder o saldo ao trocar de aparelho)</h3>' +
        '<p class="pp-help">O progresso fica salvo neste navegador/aparelho. Exporte o backup e importe em outro aparelho para continuar de onde parou.</p>' +
        '<div class="pp-btnrow"><button class="btn btn-green" data-pp="export">⬇️ Exportar backup</button><button class="btn btn-blue" data-pp="copy">📋 Copiar backup</button></div>' +
        '<label class="file-label btn btn-ghost">📂 Importar arquivo<input type="file" id="imp-file" accept="application/json,.json" hidden></label>' +
        '<textarea class="input" id="imp-text" rows="4" placeholder="…ou cole aqui o texto do backup"></textarea>' +
        '<button class="btn btn-blue" data-pp="import-text">Importar texto colado</button>' +
        '<h3>Zona de perigo</h3>' +
        '<button class="btn btn-red" data-pp="reset">🗑 Apagar todo o progresso</button>' +
        '</div>';
    }

    function backupJson() { return JSON.stringify(A.state, null, 2); }
    function doImport(text) {
      try {
        var obj = JSON.parse(text);
        A.UI.confirm('Importar backup?', '<p>Isso vai <b>substituir</b> todo o progresso atual deste aparelho.</p>', 'Importar', 'Cancelar').then(function (ok) {
          if (!ok) return;
          try {
            A.Store.replace(obj);
            A.UI.toast('✅ Backup importado!');
            close();
          } catch (e) { A.UI.toast('❌ ' + e.message); }
        });
      } catch (e) {
        A.UI.toast('❌ Texto/arquivo inválido');
      }
    }

    wrap.addEventListener('click', function (e) {
      var t = e.target.closest('.pp-tab');
      if (t) { A.Sound.play('click'); tab = t.getAttribute('data-tab'); draw(); return; }
      var b = e.target.closest('[data-pp]');
      if (!b) return;
      var act = b.getAttribute('data-pp'), id = b.getAttribute('data-id');
      var find = function (arr) { return arr.filter(function (x) { return x.id === id; })[0]; };
      switch (act) {
        case 'close': close(); break;
        case 'new-prize': editPrize(null); break;
        case 'edit-prize': editPrize(id); break;
        case 'toggle-prize': var r = find(s.realRewards); r.active = !r.active; A.save(); draw(); break;
        case 'del-prize':
          A.UI.confirm('Excluir prêmio?', '<p>Vales já emitidos continuam no histórico.</p>', 'Excluir', 'Cancelar').then(function (ok) {
            if (!ok) return;
            s.realRewards = s.realRewards.filter(function (x) { return x.id !== id; });
            if (p.pinnedRealRewardId === id) p.pinnedRealRewardId = null;
            A.save(); draw();
          });
          break;
        case 'deliver':
          var v = find(s.vouchers); v.status = 'delivered'; v.redeemedAt = new Date().toISOString(); A.save(); A.UI.toast('✅ Entregue'); draw(); break;
        case 'refund':
          A.UI.confirm('Cancelar vale?', '<p>As moedas voltam para o saldo da criança.</p>', 'Cancelar e estornar', 'Voltar').then(function (ok) {
            if (!ok) return;
            var v2 = find(s.vouchers);
            v2.status = 'cancelled'; v2.redeemedAt = new Date().toISOString();
            A.Eco.adjust(v2.cost, 'Estorno: ' + v2.title);
            A.save(); draw();
          });
          break;
        case 'save-eco':
          c.dailyCoinCap = Math.max(0, Math.round(+body.querySelector('#e-cap').value || 0));
          c.coinMultiplier = +body.querySelector('#e-mult').value || 1;
          A.save(); A.UI.toast('Salvo ✅'); draw(); break;
        case 'adj-plus': case 'adj-minus':
          var amt = Math.round(+body.querySelector('#adj-amt').value);
          if (!(amt > 0)) { A.UI.toast('Informe a quantidade'); break; }
          var why = body.querySelector('#adj-why').value.trim() || (act === 'adj-plus' ? 'Bônus dos pais' : 'Correção dos pais');
          A.Eco.adjust(act === 'adj-plus' ? amt : -amt, why);
          A.UI.toast('Saldo atualizado: ' + p.coins); draw(); break;
        case 'save-math':
          var ops = [];
          body.querySelectorAll('[data-op]').forEach(function (x) { if (x.checked) ops.push(x.getAttribute('data-op')); });
          if (!ops.length) { A.UI.toast('Escolha pelo menos uma operação'); break; }
          var tabs = [];
          body.querySelectorAll('[data-tab-n]').forEach(function (x) { if (x.checked) tabs.push(+x.getAttribute('data-tab-n')); });
          if (!tabs.length) { A.UI.toast('Escolha pelo menos uma tabuada'); break; }
          c.enabledOperations = ops; c.tables = tabs;
          c.maxLevel = +body.querySelector('#m-max').value;
          p.level = Math.min(c.maxLevel, +body.querySelector('#m-level').value);
          c.timerSeconds = +body.querySelector('#m-timer').value;
          c.questionsPerRound = +body.querySelector('#m-qpr').value;
          A.Store.sanitize(); A.save(); A.UI.toast('Salvo ✅'); draw(); break;
        case 'save-name':
          var nm = body.querySelector('#a-name').value.trim();
          var fc = body.querySelector('#a-code').value.trim();
          if (nm) { p.name = nm; s.familyCode = fc; A.save(); if (A.Cloud) A.Cloud.pushNow(); A.UI.toast('Salvo ✅'); draw(); }
          break;
        case 'cloud-sync':
          if (A.Cloud) {
            A.UI.toast('Sincronizando... ☁️');
            A.Cloud.pushNow().then(function (ok) { A.UI.toast(ok ? '✅ Sincronizado na nuvem!' : '⚠️ Não foi possível sincronizar'); draw(); });
          }
          break;
        case 'switch-profile':
          A.UI.confirm('Trocar de perfil?', '<p>O progresso atual já está salvo na nuvem. Você voltará à tela inicial para entrar com outro nome.</p>', 'Trocar', 'Cancelar').then(function (ok) {
            if (!ok) return;
            if (A.Cloud) A.Cloud.pushNow();
            A.Store.reset();
            close();
            location.hash = '';
          });
          break;
        case 'change-pin':
          A.UI.pinPad({ title: '🔐 Novo PIN', subtitle: 'Digite o novo PIN' }).then(function (p1) {
            if (!p1) return;
            A.UI.pinPad({ title: '🔐 Novo PIN', subtitle: 'Digite de novo para confirmar' }).then(function (p2) {
              if (!p2) return;
              if (p1 !== p2) { A.UI.toast('Os PINs não conferem. Tente de novo.'); return; }
              c.pinHash = A.Store.hashPin(p1); c.pinIsDefault = false; A.save();
              A.UI.toast('✅ PIN alterado!'); draw();
            });
          });
          break;
        case 'export':
          try {
            var blob = new Blob([backupJson()], { type: 'application/json' });
            var url = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = url; a.download = 'avatar-math-world-backup-' + A.Store.todayStr() + '.json';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          } catch (err) { A.UI.toast('Não foi possível baixar. Use “Copiar backup”.'); }
          break;
        case 'copy':
          var txt = backupJson();
          var ta = body.querySelector('#imp-text');
          var fallback = function () {
            ta.value = txt; ta.focus(); ta.select();
            try { document.execCommand('copy'); A.UI.toast('📋 Copiado!'); } catch (er) { A.UI.toast('Selecione o texto e copie manualmente'); }
          };
          if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(function () { A.UI.toast('📋 Copiado!'); }, fallback);
          else fallback();
          break;
        case 'import-text':
          var tx = body.querySelector('#imp-text').value.trim();
          if (!tx) { A.UI.toast('Cole o texto do backup primeiro'); break; }
          doImport(tx); break;
        case 'reset':
          A.UI.confirm('Apagar tudo?', '<p>Moedas, itens, vales e estatísticas serão apagados. <b>Não dá para desfazer.</b> Considere exportar um backup antes.</p>', 'Apagar', 'Cancelar').then(function (ok) {
            if (!ok) return;
            A.UI.confirm('Tem certeza mesmo?', '<p>Última confirmação.</p>', 'Sim, apagar tudo', 'Não').then(function (ok2) {
              if (!ok2) return;
              A.Store.reset();
              close();
              location.hash = '';
            });
          });
          break;
      }
    });
    wrap.addEventListener('change', function (e) {
      if (e.target.id === 'imp-file' && e.target.files && e.target.files[0]) {
        var fr = new FileReader();
        fr.onload = function () { doImport(String(fr.result)); };
        fr.readAsText(e.target.files[0]);
        e.target.value = '';
      }
    });

    draw();
  }

  A.Parents = { open: open };
})(window.AMW);
