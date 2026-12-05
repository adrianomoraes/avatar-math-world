/* Utilidades de interface: modais, toasts, PIN, moedas voando, confete */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function root() { return document.getElementById('overlay-root'); }

  function toast(msg, ms) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = msg;
    root().appendChild(t);
    requestAnimationFrame(function () { t.classList.add('show'); });
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { t.remove(); }, 400);
    }, ms || 2200);
  }

  /* modal({title, html, buttons:[{label, cls, onClick(close) | close:true}], onOpen(el), dismissible, cls}) */
  function modal(o) {
    var wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    var btns = (o.buttons || []).map(function (b, i) {
      return '<button class="btn ' + (b.cls || '') + '" data-mb="' + i + '"' + (b.disabled ? ' disabled' : '') + '>' + b.label + '</button>';
    }).join('');
    wrap.innerHTML = '<div class="modal ' + (o.cls || '') + '" role="dialog" aria-modal="true">' +
      (o.title ? '<h2 class="modal-title">' + o.title + '</h2>' : '') +
      '<div class="modal-body">' + (o.html || '') + '</div>' +
      (btns ? '<div class="modal-actions">' + btns + '</div>' : '') + '</div>';
    root().appendChild(wrap);
    requestAnimationFrame(function () { wrap.classList.add('show'); });
    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      wrap.classList.remove('show');
      setTimeout(function () { wrap.remove(); }, 250);
      if (o.onClose) o.onClose();
    }
    wrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mb]');
      if (b) {
        var def = o.buttons[+b.getAttribute('data-mb')];
        A.Sound.play('click');
        if (def.onClick) def.onClick(close, wrap);
        else close();
        return;
      }
      if (e.target === wrap && o.dismissible !== false) close();
    });
    if (o.onOpen) o.onOpen(wrap.querySelector('.modal'), close);
    return close;
  }

  function confirm(title, html, yesLabel, noLabel) {
    return new Promise(function (resolve) {
      modal({
        title: title, html: html, dismissible: false,
        buttons: [
          { label: noLabel || 'Não', cls: 'btn-ghost', onClick: function (c) { c(); resolve(false); } },
          { label: yesLabel || 'Sim!', cls: 'btn-green', onClick: function (c) { c(); resolve(true); } }
        ]
      });
    });
  }

  /* Teclado de PIN. opts.verify(pin)->bool. Resolve com o PIN digitado ou null */
  function pinPad(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var pin = '';
      var keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '⌫'];
      var html = '<p class="pin-sub">' + (opts.subtitle || 'Digite o PIN de 4 dígitos') + '</p>' +
        '<div class="pin-dots"><i></i><i></i><i></i><i></i></div>' +
        '<div class="pin-keys">' + keys.map(function (k) { return '<button class="pin-key" data-k="' + k + '">' + k + '</button>'; }).join('') + '</div>' +
        (opts.footer ? '<p class="pin-foot">' + opts.footer + '</p>' : '');
      var done = false;
      var closeFn = modal({
        title: opts.title || '🔒 Área dos Pais', html: html, cls: 'pin-modal', dismissible: false,
        buttons: [{ label: 'Cancelar', cls: 'btn-ghost', onClick: function (c) { c(); if (!done) { done = true; resolve(null); } } }],
        onOpen: function (el, close) {
          var dots = el.querySelectorAll('.pin-dots i');
          function paint() { for (var i = 0; i < 4; i++) dots[i].classList.toggle('on', i < pin.length); }
          function press(k) {
            if (done) return;
            A.Sound.play('click');
            if (k === 'C') pin = '';
            else if (k === '⌫') pin = pin.slice(0, -1);
            else if (pin.length < 4) pin += k;
            paint();
            if (pin.length === 4) {
              var p = pin;
              setTimeout(function () {
                if (opts.verify && !opts.verify(p)) {
                  el.classList.add('shake');
                  A.Sound.play('wrong');
                  setTimeout(function () { el.classList.remove('shake'); }, 500);
                  pin = ''; paint();
                  return;
                }
                done = true; close(); resolve(p);
              }, 120);
            }
          }
          el.addEventListener('click', function (e) {
            var b = e.target.closest('[data-k]');
            if (b) press(b.getAttribute('data-k'));
          });
          function onKey(e) {
            if (done) { document.removeEventListener('keydown', onKey); return; }
            if (/^[0-9]$/.test(e.key)) press(e.key);
            else if (e.key === 'Backspace') press('⌫');
            else if (e.key === 'Escape') { done = true; close(); resolve(null); }
          }
          document.addEventListener('keydown', onKey);
        }
      });
      return closeFn;
    });
  }

  function requireParent(subtitle) {
    var c = A.state.parentConfig;
    return pinPad({
      subtitle: subtitle || 'Digite o PIN dos pais',
      footer: c.pinIsDefault ? 'PIN inicial: <b>1234</b> — troque no Painel dos Pais.' : '',
      verify: function (p) { return A.Store.hashPin(p) === c.pinHash; }
    }).then(function (p) { return !!p; });
  }

  function center(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function sparkleBurst(el, count) {
    if (!el) return;
    var p = center(el);
    var emojis = ['✨', '⭐', '🌟', '💫'];
    count = count || 8;
    for (var i = 0; i < count; i++) {
      var sp = document.createElement('span');
      sp.className = 'sparkle';
      sp.textContent = emojis[i % emojis.length];
      var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      var dist = 36 + Math.random() * 44;
      sp.style.left = p.x + 'px';
      sp.style.top = p.y + 'px';
      sp.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      sp.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(1) + 'px');
      root().appendChild(sp);
      (function (s) { setTimeout(function () { s.remove(); }, 750); })(sp);
    }
  }

  // moedas voando de um elemento até o contador do HUD
  function flyCoins(fromEl, amount, done) {
    var target = document.getElementById('hud-coins');
    if (!fromEl || !target || amount <= 0) { if (done) done(); return; }
    sparkleBurst(fromEl, 8);
    var from = center(fromEl), to = center(target);
    var count = Math.max(1, Math.min(10, Math.ceil(amount / 3)));
    var finished = 0;
    for (var i = 0; i < count; i++) {
      (function (i) {
        var c = document.createElement('div');
        c.className = 'fly-coin';
        var ox = (Math.random() - 0.5) * 70, oy = (Math.random() - 0.5) * 40;
        c.style.left = (from.x + ox) + 'px';
        c.style.top = (from.y + oy) + 'px';
        root().appendChild(c);
        setTimeout(function () {
          c.style.transform = 'translate(' + (to.x - from.x - ox) + 'px,' + (to.y - from.y - oy) + 'px) scale(0.6)';
          c.style.opacity = '0.9';
        }, 30 + i * 70);
        setTimeout(function () {
          c.remove();
          if (i % 2 === 0) A.Sound.play('coin');
          finished++;
          if (finished === count) {
            target.classList.remove('bump'); void target.offsetWidth; target.classList.add('bump');
            if (done) done();
          }
        }, 30 + i * 70 + 720);
      })(i);
    }
  }

  function confetti(n) {
    n = n || 40;
    var colors = ['#ff5f6d', '#ffc371', '#7cf29a', '#4aa8ff', '#b06bff', '#ff6fb5', '#ffe66d'];
    for (var i = 0; i < n; i++) {
      var c = document.createElement('i');
      c.className = 'confetti';
      c.style.left = (Math.random() * 100) + 'vw';
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = (1.4 + Math.random() * 1.4) + 's';
      c.style.animationDelay = (Math.random() * 0.3) + 's';
      c.style.transform = 'rotate(' + (Math.random() * 360) + 'deg)';
      root().appendChild(c);
      (function (c) { setTimeout(function () { c.remove(); }, 3400); })(c);
    }
  }

  function floatText(el, text, cls) {
    if (!el) return;
    var p = center(el);
    var f = document.createElement('div');
    f.className = 'float-text ' + (cls || '');
    f.innerHTML = text;
    f.style.left = p.x + 'px';
    f.style.top = p.y + 'px';
    root().appendChild(f);
    setTimeout(function () { f.remove(); }, 1300);
  }

  function coin() { return '<span class="coin" aria-label="moedas"></span>'; }

  A.UI = {
    esc: esc, toast: toast, modal: modal, confirm: confirm, pinPad: pinPad, requireParent: requireParent,
    flyCoins: flyCoins, sparkleBurst: sparkleBurst, confetti: confetti, floatText: floatText, coin: coin
  };
  A.esc = esc;
})(window.AMW);
