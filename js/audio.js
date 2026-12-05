/* Efeitos sonoros sintetizados (Web Audio API) — sem arquivos externos */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';
  var ctx = null;
  var master = null;

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      master = ctx.createGain();
      master.gain.value = 0.6;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' && ctx.resume) { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }

  // iOS/Safari só libera áudio depois de um toque do usuário
  function unlock() {
    var c = ensure();
    if (!c) return;
    try {
      var b = c.createBuffer(1, 1, 22050);
      var s = c.createBufferSource();
      s.buffer = b;
      s.connect(c.destination);
      s.start(0);
    } catch (e) {}
    if (c.state === 'running') {
      ['touchend', 'pointerdown', 'keydown', 'click'].forEach(function (ev) {
        document.removeEventListener(ev, unlock, true);
      });
    }
  }
  ['touchend', 'pointerdown', 'keydown', 'click'].forEach(function (ev) {
    document.addEventListener(ev, unlock, true);
  });

  function tone(freq, start, dur, type, vol, slideTo) {
    var c = ctx;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, start);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g);
    g.connect(master);
    o.start(start);
    o.stop(start + dur + 0.05);
  }

  var Sound = {
    play: function (name) {
      if (!A.state || !A.state.settings || !A.state.settings.sound) return;
      var c = ensure();
      if (!c) return;
      var t = c.currentTime + 0.02;
      try {
        switch (name) {
          case 'coin':
            tone(988, t, 0.08, 'square', 0.08);
            tone(1319, t + 0.07, 0.22, 'square', 0.08);
            break;
          case 'correct':
            [523, 659, 784, 1047].forEach(function (f, i) { tone(f, t + i * 0.07, 0.22, 'triangle', 0.18); });
            break;
          case 'wrong':
            tone(330, t, 0.16, 'sine', 0.18, 260);
            tone(262, t + 0.15, 0.22, 'sine', 0.15, 220);
            break;
          case 'click':
            tone(700, t, 0.05, 'triangle', 0.1);
            break;
          case 'buy':
            tone(1568, t, 0.08, 'square', 0.07);
            tone(2093, t + 0.08, 0.12, 'square', 0.07);
            tone(523, t + 0.02, 0.3, 'triangle', 0.15);
            break;
          case 'levelup':
            [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, t + i * 0.09, 0.25, 'triangle', 0.17); });
            break;
          case 'pop':
            tone(500, t, 0.08, 'sine', 0.15, 900);
            break;
          case 'bell':
            tone(1760, t, 0.5, 'sine', 0.12);
            tone(2637, t, 0.35, 'sine', 0.05);
            break;
        }
      } catch (e) {}
    }
  };

  A.Sound = Sound;
})(window.AMW);
