/* Avatar em SVG, desenhado em código e personalizável */
window.AMW = window.AMW || {};
(function (A) {
  'use strict';
  var n = 0;
  var SKINS = ['#FFE3CC', '#F6C9A1', '#E2A878', '#C68650', '#8D5524', '#5E3B1F'];

  function item(id) { return (id && A.Items.byId[id]) || null; }

  function darker(hex, amt) {
    if (!hex || hex.charAt(0) !== '#') return hex;
    var v = parseInt(hex.slice(1), 16);
    var r = Math.max(0, (v >> 16) - amt), g = Math.max(0, ((v >> 8) & 255) - amt), b = Math.max(0, (v & 255) - amt);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function star(cx, cy, r, fill) {
    var p = [];
    for (var i = 0; i < 10; i++) {
      var ang = Math.PI / 5 * i - Math.PI / 2;
      var rr = i % 2 === 0 ? r : r * 0.45;
      p.push((cx + Math.cos(ang) * rr).toFixed(1) + ',' + (cy + Math.sin(ang) * rr).toFixed(1));
    }
    return '<polygon points="' + p.join(' ') + '" fill="' + fill + '"/>';
  }

  function heart(cx, cy, s, fill, extra) {
    return '<path d="M' + cx + ' ' + (cy + 6 * s) + ' C' + (cx - 12 * s) + ' ' + (cy - 3 * s) + ' ' + (cx - 6 * s) + ' ' + (cy - 13 * s) + ' ' + cx + ' ' + (cy - 6 * s) +
      ' C' + (cx + 6 * s) + ' ' + (cy - 13 * s) + ' ' + (cx + 12 * s) + ' ' + (cy - 3 * s) + ' ' + cx + ' ' + (cy + 6 * s) + 'Z" fill="' + fill + '" ' + (extra || '') + '/>';
  }

  function patternDef(it, pid) {
    var c = it.colors || ['#fff', '#000', '#ff0'];
    switch (it.pattern) {
      case 'stripes':
        return '<pattern id="' + pid + '" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="' + c[0] + '"/><rect width="14" height="7" fill="' + c[1] + '"/></pattern>';
      case 'hearts':
        return '<pattern id="' + pid + '" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="' + c[0] + '"/>' + heart(10, 10, 0.45, c[1]) + '</pattern>';
      case 'galaxy':
        return '<pattern id="' + pid + '" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="' + c[0] + '"/>' +
          star(7, 8, 4, c[1]) + '<circle cx="22" cy="6" r="1.4" fill="#fff"/><circle cx="18" cy="22" r="1.8" fill="#ff9be3"/>' + star(25, 24, 3, '#fff') + '<circle cx="5" cy="24" r="1.2" fill="#7fe0ff"/></pattern>';
      case 'stars':
        return '<pattern id="' + pid + '" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="' + c[0] + '"/>' + star(6, 6, 3.4, c[1]) + star(17, 16, 3, c[1]) + '</pattern>';
      case 'flowers':
        return '<pattern id="' + pid + '" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="' + c[0] + '"/>' +
          '<g fill="' + c[1] + '"><circle cx="8" cy="5" r="2.6"/><circle cx="8" cy="11" r="2.6"/><circle cx="5" cy="8" r="2.6"/><circle cx="11" cy="8" r="2.6"/></g><circle cx="8" cy="8" r="1.8" fill="' + c[2] + '"/>' +
          '<g fill="' + c[1] + '"><circle cx="19" cy="16" r="2.2"/><circle cx="19" cy="21" r="2.2"/><circle cx="16.5" cy="18.5" r="2.2"/><circle cx="21.5" cy="18.5" r="2.2"/></g><circle cx="19" cy="18.5" r="1.4" fill="' + c[2] + '"/></pattern>';
    }
    return '';
  }

  function paint(it, pid, defs) {
    if (it && it.pattern) {
      defs.push(patternDef(it, pid));
      return 'url(#' + pid + ')';
    }
    return (it && it.color) || '#999';
  }

  function render(cfg, opts) {
    opts = opts || {};
    cfg = cfg || {};
    var id = 'av' + (++n);
    var mood = opts.mood || 'happy';
    var skin = SKINS[cfg.skin] || SKINS[1];
    var skinD = darker(skin, 25);
    var hsItem = item(cfg.hairStyle) || item('hair_pony');
    var hs = hsItem.style;
    var hcItem = item(cfg.hairColor) || item('hc_brown');
    var defs = [];
    var hc = hcItem.color;
    if (hcItem.gradient) {
      var stops = hcItem.gradient.map(function (c, i, arr) {
        return '<stop offset="' + Math.round(i / (arr.length - 1) * 100) + '%" stop-color="' + c + '"/>';
      }).join('');
      defs.push('<linearGradient id="' + id + 'hg" x1="0" y1="0" x2="1" y2="1">' + stops + '</linearGradient>');
      hc = 'url(#' + id + 'hg)';
    }
    var hcLine = hcItem.gradient ? '#b0508a' : darker(hcItem.color, 40);
    var top = item(cfg.top) || item('top_tee_blue');
    var bot = item(cfg.bottom) || item('bot_jeans');
    var shoe = item(cfg.shoes) || item('shoe_white');
    var acc = item(cfg.acc);
    var bag = item(cfg.bag);
    var topFill = paint(top, id + 't', defs);
    var botFill = paint(bot, id + 'b', defs);
    var sleeve = top.pattern ? topFill : top.color;
    var out = [];

    // --- Mochila (atrás)
    if (bag) {
      if (bag.id === 'bag_panda') {
        out.push('<circle cx="62" cy="140" r="11" fill="#222"/><circle cx="138" cy="140" r="11" fill="#222"/>');
        out.push('<rect x="56" y="138" width="88" height="72" rx="20" fill="#fff" stroke="#222" stroke-width="3"/>');
      } else if (bag.id === 'bag_rocket') {
        out.push('<path d="M52 205 L40 222 L60 214Z M148 205 L160 222 L140 214Z" fill="#ff5a5a"/>');
        out.push('<path d="M100 112 Q150 140 146 210 L54 210 Q50 140 100 112Z" fill="' + bag.color + '" stroke="#8aa0bb" stroke-width="3"/>');
      } else {
        out.push(heart(100, 175, 4.4, bag.color, 'stroke="' + darker(bag.color, 50) + '" stroke-width="1"'));
      }
    }

    // --- Cabelo de trás
    if (hs === 'long') out.push('<path d="M50 88 Q48 36 100 34 Q152 36 150 88 L158 184 Q100 200 42 184Z" fill="' + hc + '"/>');
    if (hs === 'afro') out.push('<circle cx="100" cy="76" r="66" fill="' + hc + '"/>');
    if (hs === 'bun') out.push('<circle cx="100" cy="34" r="21" fill="' + hc + '"/><rect x="88" y="48" width="24" height="7" rx="3" fill="#ff6fb5"/>');
    if (hs === 'pony') out.push('<path d="M136 50 Q186 56 174 120 Q170 144 152 154 Q164 112 140 80Z" fill="' + hc + '"/><circle cx="139" cy="54" r="7" fill="#9b5cff"/>');
    if (hs === 'pigtails') {
      out.push('<path d="M58 62 Q22 70 26 120 Q40 104 56 90Z" fill="' + hc + '"/><path d="M142 62 Q178 70 174 120 Q160 104 144 90Z" fill="' + hc + '"/>');
      out.push('<circle cx="56" cy="64" r="7" fill="#ff6fb5"/><circle cx="144" cy="64" r="7" fill="#ff6fb5"/>');
    }

    // --- Pernas
    var showSkinLegs = bot.kind === 'skirt' || bot.kind === 'shorts' || top.dress;
    out.push('<rect x="80" y="200" width="17" height="70" rx="8" fill="' + (showSkinLegs ? skin : botFill) + '"/>');
    out.push('<rect x="103" y="200" width="17" height="70" rx="8" fill="' + (showSkinLegs ? skin : botFill) + '"/>');
    if (bot.kind === 'shorts') {
      out.push('<path d="M70 200 L130 200 L132 236 L102 236 L100 222 L98 236 L68 236Z" fill="' + botFill + '"/>');
    } else if (bot.kind === 'skirt') {
      out.push('<path d="M70 198 L130 198 L' + (bot.tutu ? 152 : 144) + ' 240 Q100 252 ' + (bot.tutu ? 48 : 56) + ' 240Z" fill="' + botFill + '"' + (bot.tutu ? ' opacity="0.92"' : '') + '/>');
      if (bot.tutu) out.push('<path d="M52 238 Q60 232 68 240 Q76 232 84 241 Q92 233 100 242 Q108 233 116 241 Q124 232 132 240 Q140 232 148 238" stroke="#fff" stroke-width="2" fill="none" opacity="0.7"/>');
    } else if (!top.dress) {
      out.push('<rect x="72" y="196" width="56" height="20" rx="8" fill="' + botFill + '"/>');
    }

    // --- Sapatos
    if (shoe.kind === 'boots') {
      out.push('<path d="M78 240 h21 v34 h-30 q-4 -8 9 -10Z" fill="' + shoe.color + '"/><path d="M101 240 h21 v24 q13 2 9 10 h-30Z" fill="' + shoe.color + '"/>');
    } else {
      var so = shoe.color === '#ffffff' ? '#c9d2de' : darker(shoe.color, 50);
      out.push('<ellipse cx="85" cy="272" rx="15" ry="8.5" fill="' + shoe.color + '" stroke="' + so + '" stroke-width="2"/>');
      out.push('<ellipse cx="115" cy="272" rx="15" ry="8.5" fill="' + shoe.color + '" stroke="' + so + '" stroke-width="2"/>');
    }

    // --- Tronco / vestido
    var torsoPath = top.dress
      ? 'M70 140 Q100 130 130 140 L148 238 Q100 250 52 238Z'
      : 'M70 140 Q100 130 130 140 L134 208 Q100 214 66 208Z';
    out.push('<path d="' + torsoPath + '" fill="' + topFill + '" stroke="' + darker(top.color || (top.colors && top.colors[0]) || '#888', 40) + '" stroke-width="1.5"/>');
    if (top.jacket) {
      out.push('<path d="M92 138 L100 208 L108 138Z" fill="#ffffff" opacity="0.9"/><path d="M92 138 L100 160 L108 138" stroke="#ffe66d" stroke-width="2" fill="none"/>');
    }
    if (top.emblem) out.push('<text x="100" y="186" font-size="26" text-anchor="middle">' + top.emblem + '</text>');

    // --- Pescoço
    out.push('<rect x="91" y="124" width="18" height="18" rx="6" fill="' + skinD + '"/>');

    // --- Braços
    var la = mood === 'win' ? 150 : 14, ra = mood === 'win' ? -150 : -14;
    out.push('<g transform="rotate(' + la + ' 72 148)"><rect x="63" y="142" width="18" height="40" rx="9" fill="' + sleeve + '"/><rect x="65" y="176" width="14" height="22" rx="7" fill="' + skin + '"/><circle cx="72" cy="200" r="8" fill="' + skin + '"/></g>');
    out.push('<g transform="rotate(' + ra + ' 128 148)"><rect x="119" y="142" width="18" height="40" rx="9" fill="' + sleeve + '"/><rect x="121" y="176" width="14" height="22" rx="7" fill="' + skin + '"/><circle cx="128" cy="200" r="8" fill="' + skin + '"/></g>');

    // --- Alças da mochila
    if (bag) {
      var strap = bag.id === 'bag_panda' ? '#222' : darker(bag.color, 60);
      out.push('<path d="M80 140 L82 196 M120 140 L118 196" stroke="' + strap + '" stroke-width="5" stroke-linecap="round"/>');
    }

    // --- Tranças (na frente do corpo)
    if (hs === 'braids') {
      [-1, 1].forEach(function (side) {
        var x = 100 + side * 49;
        for (var k = 0; k < 7; k++) {
          out.push('<ellipse cx="' + (x + side * (k % 2 ? 2 : -1)) + '" cy="' + (98 + k * 13) + '" rx="9" ry="8" fill="' + hc + '" stroke="' + hcLine + '" stroke-width="1"/>');
        }
        out.push('<rect x="' + (x - 7) + '" y="184" width="14" height="7" rx="3" fill="#9b5cff"/>');
        out.push('<path d="M' + (x - 6) + ' 192 Q' + x + ' 206 ' + (x + 6) + ' 192Z" fill="' + hc + '"/>');
      });
    }

    // --- Orelhas e cabeça
    out.push('<circle cx="55" cy="92" r="9" fill="' + skin + '"/><circle cx="145" cy="92" r="9" fill="' + skin + '"/>');
    out.push('<circle cx="100" cy="88" r="46" fill="' + skin + '"/>');

    // --- Rosto
    out.push('<ellipse cx="71" cy="108" rx="7.5" ry="4.5" fill="#ff8fa3" opacity="0.55"/><ellipse cx="129" cy="108" rx="7.5" ry="4.5" fill="#ff8fa3" opacity="0.55"/>');
    if (mood === 'oops') {
      out.push('<path d="M76 92 Q83 87 90 92 M110 92 Q117 87 124 92" stroke="#2b1a12" stroke-width="3.5" fill="none" stroke-linecap="round"/>');
    } else {
      out.push('<ellipse cx="83" cy="94" rx="7.5" ry="9.5" fill="#2b1a12"/><ellipse cx="117" cy="94" rx="7.5" ry="9.5" fill="#2b1a12"/>');
      out.push('<circle cx="85.8" cy="90.5" r="3" fill="#fff"/><circle cx="119.8" cy="90.5" r="3" fill="#fff"/><circle cx="80.5" cy="98" r="1.3" fill="#fff"/><circle cx="114.5" cy="98" r="1.3" fill="#fff"/>');
    }
    out.push('<path d="M75 80 Q83 75 90 79 M110 79 Q117 75 125 80" stroke="' + darker(hcItem.color, 30) + '" stroke-width="2.5" fill="none" stroke-linecap="round"/>');
    out.push('<path d="M97 103 Q100 105 103 103" stroke="' + skinD + '" stroke-width="2" fill="none" stroke-linecap="round"/>');
    if (mood === 'win') {
      out.push('<path d="M87 109 Q100 128 113 109Z" fill="#8a2f3b"/><path d="M93 117 Q100 124 107 117 Q100 114 93 117Z" fill="#ff7b8f"/>');
    } else if (mood === 'oops') {
      out.push('<path d="M91 116 Q100 110 109 116" stroke="#8a2f3b" stroke-width="3" fill="none" stroke-linecap="round"/>');
    } else if (mood === 'think') {
      out.push('<path d="M93 114 L107 112" stroke="#8a2f3b" stroke-width="3" fill="none" stroke-linecap="round"/>');
    } else {
      out.push('<path d="M89 110 Q100 121 111 110" stroke="#8a2f3b" stroke-width="3" fill="none" stroke-linecap="round"/>');
    }

    // --- Franja / cabelo da frente
    if (hs === 'afro') {
      out.push('<path d="M54 84 Q56 42 100 38 Q144 42 146 84 Q132 60 100 60 Q68 60 54 84Z" fill="' + hc + '"/>');
    } else if (hs === 'short') {
      out.push('<path d="M53 90 Q50 36 100 36 Q150 36 147 90 Q144 70 132 62 Q120 72 100 64 Q80 72 66 62 Q56 72 53 90Z" fill="' + hc + '"/>');
    } else {
      out.push('<path d="M52 96 Q46 36 100 36 Q154 36 148 96 Q146 72 134 60 Q122 74 104 62 Q90 76 70 64 Q56 74 52 96Z" fill="' + hc + '"/>');
    }

    // --- Acessórios
    if (acc) {
      switch (acc.id) {
        case 'acc_bow':
          out.push('<path d="M128 46 L112 34 L112 58Z M128 46 L144 34 L144 58Z" fill="#ff4f9a"/><circle cx="128" cy="46" r="6" fill="#ff86bd"/>');
          break;
        case 'acc_cap':
          out.push('<path d="M54 66 Q58 26 100 26 Q142 26 146 66Z" fill="#ff4d4d"/><path d="M100 62 Q150 56 176 68 Q150 76 100 70Z" fill="#d93636"/><circle cx="100" cy="28" r="5" fill="#d93636"/>');
          break;
        case 'acc_catears':
          out.push('<path d="M58 40 Q60 62 60 66 L78 52 Q72 46 58 40Z" fill="#333"/><path d="M142 40 Q140 62 140 66 L122 52 Q128 46 142 40Z" fill="#333"/><path d="M62 47 L64 58 L72 52Z M138 47 L136 58 L128 52Z" fill="#ff9fc8"/>');
          break;
        case 'acc_glasses':
          out.push(heart(83, 96, 1.25, '#ff4f9a', 'opacity="0.45" stroke="#ff2e86" stroke-width="2.5"'));
          out.push(heart(117, 96, 1.25, '#ff4f9a', 'opacity="0.45" stroke="#ff2e86" stroke-width="2.5"'));
          out.push('<path d="M95 92 Q100 89 105 92" stroke="#ff2e86" stroke-width="2.5" fill="none"/>');
          break;
        case 'acc_headphones':
          out.push('<path d="M52 92 Q50 30 100 30 Q150 30 148 92" stroke="#5a5af0" stroke-width="8" fill="none"/><rect x="42" y="80" width="18" height="28" rx="8" fill="#ff6fb5"/><rect x="140" y="80" width="18" height="28" rx="8" fill="#ff6fb5"/>');
          break;
        case 'acc_crown':
          out.push('<path d="M70 46 L74 20 L87 36 L100 14 L113 36 L126 20 L130 46Z" fill="#ffd23f" stroke="#e0a400" stroke-width="2"/><circle cx="100" cy="36" r="4" fill="#ff4f9a"/><circle cx="82" cy="40" r="3" fill="#4aa8ff"/><circle cx="118" cy="40" r="3" fill="#3fd6a6"/>');
          break;
      }
    }

    var vb = opts.viewBox || (opts.headOnly ? '34 18 132 132' : '20 0 160 290');
    return '<svg class="avatar-svg' + (opts.cls ? ' ' + opts.cls : '') + '" viewBox="' + vb + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      (defs.length ? '<defs>' + defs.join('') + '</defs>' : '') + out.join('') + '</svg>';
  }

  // Avatar completo + pet ao lado
  function figure(cfg, opts) {
    opts = opts || {};
    var pet = item(cfg.pet);
    return '<div class="figure' + (opts.mood === 'win' ? ' jump' : '') + (opts.cls ? ' ' + opts.cls : '') + '">' +
      render(cfg, opts) +
      (pet && !opts.noPet ? '<span class="pet-emoji">' + pet.emoji + '</span>' : '') + '</div>';
  }

  A.Avatar = { SKINS: SKINS, render: render, figure: figure };
})(window.AMW);
