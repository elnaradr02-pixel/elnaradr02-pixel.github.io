/*!
 * Bit: a tiny "catch the hearts, dodge the bugs" mini-game.
 * Vanilla JS, no dependencies, no network requests, no image files.
 * Mounts into <div id="bit-game"></div>; styles live in game.css.
 */
(function () {
  'use strict';

  var STRINGS = {
    en: {
      eyebrow: 'A little treat',
      title: 'Before you go, Bit needs a hand',
      hint: 'Catch hearts, dodge bugs. Yes, even a portfolio has a few.',
      keys: 'Move with {lr} or {ad}',
      touch: 'Drag, or tap where Bit should go',
      heartName: 'Heart', bowName: 'Golden bow', bugName: 'Bug',
      heartGain: '+1', bowGain: '+5', bugLoss: '−1 life',
      start: 'Let’s play',
      pausedEyebrow: 'Paused',
      pausedTitle: 'Bit is holding your spot',
      pausedHint: 'Take your time. The hearts will wait.',
      resume: 'Continue',
      restart: 'Play again',
      score: 'Score', best: 'Best',
      over: ['Bugs: 1. Your charm: undefeated.', 'The bugs got lucky. The hearts stay yours.'],
      overZero: 'Zero hearts, full charm. One more?',
      overBest: 'New record. Bit is officially blushing.',
      canvas: 'Mini-game: steer Bit the robot to catch falling hearts and dodge the bugs.',
      live: 'Game over. Score: {s}. Best: {b}.',
      liveBest: ' New best!'
    },
    ru: {
      eyebrow: 'Маленький бонус',
      title: 'Последний штрих: помоги Биту',
      hint: 'Лови сердечки, избегай багов. Даже в портфолио они водятся.',
      keys: 'Управление: {lr} или {ad}',
      touch: 'Веди пальцем или коснись нужного места',
      heartName: 'Сердечко', bowName: 'Золотой бантик', bugName: 'Баг',
      heartGain: '+1', bowGain: '+5', bugLoss: '−1 жизнь',
      start: 'Играть',
      pausedEyebrow: 'Пауза',
      pausedTitle: 'Бит бережёт твоё место',
      pausedHint: 'Не спеши\u00a0— сердечки подождут.',
      resume: 'Продолжить',
      restart: 'Сыграть ещё',
      score: 'Счёт', best: 'Рекорд',
      over: ['Баги: 1. Обаяние: всё ещё при тебе.', 'Этот раунд за багами. Сердечки\u00a0— за тобой.'],
      overZero: 'Ноль сердечек, зато сколько шарма. Ещё разок?',
      overBest: 'Новый рекорд. Бит официально покраснел.',
      canvas: 'Мини-игра: управляй роботом Битом\u00a0— лови падающие сердечки и уворачивайся от багов.',
      live: 'Игра окончена. Счёт: {s}. Рекорд: {b}.',
      liveBest: ' Новый рекорд!'
    }
  };

  // Shapes shared by the inline SVG icons and the canvas (24x24 design grid).
  var HEART_D = 'M12 20.5C6 16.6 2.5 13.2 2.5 9.2 2.5 6.4 4.7 4.3 7.4 4.3c1.9 0 3.5 1 4.6 2.6 1.1-1.6 2.7-2.6 4.6-2.6 2.7 0 4.9 2.1 4.9 4.9 0 4-3.5 7.4-9.5 11.3z';
  var BOW_LOOPS_D = 'M12 11.2C9.6 8.4 5.6 5.6 3.6 6.9 1.9 8 2.2 13.4 3.9 14.6c1.6 1.1 5.4-.6 8.1-3.4zM12 11.2c2.4-2.8 6.4-5.6 8.4-4.3 1.7 1.1 1.4 6.5-.3 7.7-1.6 1.1-5.4-.6-8.1-3.4z';
  var BOW_TAILS_D = 'M11.2 12.2 7.4 19.8l2.3-.7 1 2.1 2.1-8.6zM12.8 12.2l3.8 7.6-2.3-.7-1 2.1-2.1-8.6z';
  var BOW_FOLDS_D = 'M10.8 10.6C9.3 9.1 6.9 7.8 5.4 8.4M13.2 10.6c1.5-1.5 3.9-2.8 5.4-2.2';
  var BEST_KEY = 'bitGame.best';
  var TAU = Math.PI * 2;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function smooth(t) { return t * t * (3 - 2 * t); }

  function rgba(hex, a, fallback) {
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim());
    if (!m) return fallback ? rgba(fallback, a) : 'rgba(0,0,0,' + a + ')';
    var h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function svgHeart(cls) {
    return '<svg class="' + cls + '" viewBox="1.5 3 21 19" aria-hidden="true" focusable="false"><path d="' + HEART_D + '"/></svg>';
  }
  function svgBow(cls) {
    return '<svg class="' + cls + '" viewBox="1.5 4.6 21 17.4" aria-hidden="true" focusable="false">' +
      '<path class="bg-bow-fill" d="' + BOW_TAILS_D + BOW_LOOPS_D + '"/>' +
      '<path class="bg-bow-fold" d="' + BOW_FOLDS_D + '"/>' +
      '<ellipse class="bg-bow-knot" cx="12" cy="11.4" rx="2" ry="2.3"/></svg>';
  }
  function svgBug(cls) {
    return '<svg class="' + cls + '" viewBox="2 2 20 20" aria-hidden="true" focusable="false">' +
      '<path class="bg-bug-legs" d="M8.6 10.6 5.2 9.2M8.2 14H4.8M8.6 17.4l-3.4 1.4M15.4 10.6l3.4-1.4M15.8 14h3.4M15.4 17.4l3.4 1.4M10.6 6.6 9 4.4M13.4 6.6 15 4.4"/>' +
      '<ellipse class="bg-bug-body" cx="12" cy="14.4" rx="4.6" ry="5.6"/><circle class="bg-bug-body" cx="12" cy="8.3" r="2.8"/>' +
      '<path class="bg-bug-line" d="M12 10.4V19.6"/></svg>';
  }

  function loadBest() {
    try {
      var v = parseInt(window.localStorage.getItem(BEST_KEY), 10);
      return isFinite(v) && v > 0 ? v : 0;
    } catch (e) { return 0; }
  }
  function saveBest(v) {
    try { window.localStorage.setItem(BEST_KEY, String(v)); } catch (e) { /* storage blocked: keep it in memory */ }
  }

  function onMedia(mq, fn) {
    if (!mq) return;
    if (mq.addEventListener) mq.addEventListener('change', fn);
    else if (mq.addListener) mq.addListener(fn);
  }

  function init() {
    var root = document.getElementById('bit-game');
    if (!root || root.__bitGame) return;
    root.__bitGame = true;

    var css = getComputedStyle(root);
    function tok(name, fb) { return (css.getPropertyValue(name) || '').trim() || fb; }
    var C = {
      cream: tok('--cream', '#FDF6F0'),
      blush: tok('--blush', '#F8DEE2'),
      ink: tok('--ink', '#2B2130'),
      rose: tok('--rose', '#CC7A8C'),
      roseDeep: tok('--rose-deep', '#A85068'),
      gold: '#E8C27A', goldDeep: '#C2934A', goldKnot: '#D6AA5E', goldText: '#9A6F24'
    };

    // ---------- DOM ----------
    root.innerHTML =
      '<span class="bg-ribbon" aria-hidden="true">' + svgBow('bg-ribbon-svg') + '</span>' +
      '<div class="bg-stage" tabindex="-1">' +
        '<canvas class="bg-canvas" role="img"></canvas>' +
        '<div class="bg-hud" aria-hidden="true" hidden>' +
          '<span class="bg-pill"><span class="bg-hud-label" data-t="score"></span><strong class="bg-hud-score">0</strong></span>' +
          '<span class="bg-pill bg-pill--lives">' + svgHeart('bg-life') + svgHeart('bg-life') + svgHeart('bg-life') + '</span>' +
        '</div>' +
        '<div class="bg-overlay">' +
          '<div class="bg-panel" data-screen="start">' +
            '<p class="bg-eyebrow" data-t="eyebrow"></p>' +
            '<h2 class="bg-title" data-t="title"></h2>' +
            '<p class="bg-hint" data-t="hint"></p>' +
            '<ul class="bg-legend">' +
              '<li>' + svgHeart('bg-ico bg-ico--heart') + '<span class="bg-sr" data-t="heartName" data-sep></span><span data-t="heartGain"></span></li>' +
              '<li>' + svgBow('bg-ico bg-ico--bow') + '<span class="bg-sr" data-t="bowName" data-sep></span><span data-t="bowGain"></span></li>' +
              '<li>' + svgBug('bg-ico bg-ico--bug') + '<span class="bg-sr" data-t="bugName" data-sep></span><span data-t="bugLoss"></span></li>' +
            '</ul>' +
            '<button type="button" class="bg-btn" data-action="start">' + svgHeart('bg-btn-ico') + '<span data-t="start"></span></button>' +
            '<p class="bg-controls"></p>' +
          '</div>' +
          '<div class="bg-panel" data-screen="paused" hidden>' +
            '<p class="bg-eyebrow" data-t="pausedEyebrow"></p>' +
            '<h2 class="bg-title" data-t="pausedTitle"></h2>' +
            '<p class="bg-hint" data-t="pausedHint"></p>' +
            '<button type="button" class="bg-btn" data-action="resume">' + svgHeart('bg-btn-ico') + '<span data-t="resume"></span></button>' +
          '</div>' +
          '<div class="bg-panel" data-screen="over" hidden>' +
            '<h2 class="bg-title bg-title--over"></h2>' +
            '<dl class="bg-stats">' +
              '<div class="bg-stat"><dt data-t="score"></dt><dd class="bg-final-score">0</dd></div>' +
              '<div class="bg-stat bg-stat--best"><dt data-t="best"></dt><dd class="bg-final-best">0</dd></div>' +
            '</dl>' +
            '<button type="button" class="bg-btn" data-action="restart">' + svgHeart('bg-btn-ico') + '<span data-t="restart"></span></button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<p class="bg-sr bg-live" aria-live="polite"></p>';

    var stage = root.querySelector('.bg-stage');
    var canvas = root.querySelector('.bg-canvas');
    var ctx = canvas.getContext('2d');
    var hud = root.querySelector('.bg-hud');
    var hudScore = root.querySelector('.bg-hud-score');
    var lifeEls = Array.prototype.slice.call(root.querySelectorAll('.bg-life'));
    var overlay = root.querySelector('.bg-overlay');
    var controlsEl = root.querySelector('.bg-controls');
    var overTitle = root.querySelector('.bg-title--over');
    var finalScore = root.querySelector('.bg-final-score');
    var finalBest = root.querySelector('.bg-final-best');
    var bestStat = root.querySelector('.bg-stat--best');
    var live = root.querySelector('.bg-live');
    var screens = {};
    Array.prototype.forEach.call(root.querySelectorAll('[data-screen]'), function (el) { screens[el.getAttribute('data-screen')] = el; });

    var HEART = new Path2D(HEART_D);
    var BOW_LOOPS = new Path2D(BOW_LOOPS_D);
    var BOW_TAILS = new Path2D(BOW_TAILS_D);
    var BOW_FOLDS = new Path2D(BOW_FOLDS_D);

    var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var mqTouch = window.matchMedia ? window.matchMedia('(hover: none) and (pointer: coarse)') : null;
    var reduced = !!(mqReduce && mqReduce.matches);

    // ---------- state ----------
    var geo = { W: 0, H: 0, dpr: 1, S: 1, ground: 0, floorH: 0, bitW: 0, bitH: 0, feet: 0, reserve: 0, sideFree: 0 };
    var bg = document.createElement('canvas');
    var bgx = bg.getContext('2d');
    var bit = { x: 0, vx: 0, lean: 0, squash: 0, face: 'idle', faceT: 0, blink: 0, nextBlink: 3, hurt: 0 };
    var items = [], particles = [], popups = [];
    var state = 'idle';
    var score = 0, lives = 3, best = loadBest(), T = 0, spawnT = 0, shakeT = 0;
    var games = 0, newBest = false, overAt = 0;
    var lastSpawn = { x: -999, t: -999 };
    var keys = { left: false, right: false };
    var targetX = null, dragId = null;
    var rafId = 0, lastTs = 0;
    var lang = 'en', authorLang = root.getAttribute('data-lang');
    var hudScoreVal = -1, hudLivesVal = -1;

    var SPARKS = (function () {
      var s = 20240611;
      function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
      var out = [];
      for (var i = 0; i < 12; i++) out.push({ fx: 0.04 + rnd() * 0.92, fy: 0.06 + rnd() * 0.7, r: 2.5 + rnd() * 3.2, gold: i % 3 === 0, ph: rnd() * TAU });
      return out;
    })();

    // ---------- language ----------
    function resolveLang() {
      var v = String(authorLang || document.documentElement.getAttribute('lang') || 'en').toLowerCase();
      return v.slice(0, 2) === 'ru' ? 'ru' : 'en';
    }

    function buildControls(s) {
      controlsEl.textContent = '';
      if (mqTouch && mqTouch.matches) { controlsEl.textContent = s.touch; return; }
      var parts = s.keys.split(/(\{lr\}|\{ad\})/);
      parts.forEach(function (p) {
        if (p === '{lr}' || p === '{ad}') {
          (p === '{lr}' ? ['←', '→'] : ['A', 'D']).forEach(function (k) {
            var kbd = document.createElement('kbd');
            kbd.textContent = k;
            controlsEl.appendChild(kbd);
          });
        } else if (p) {
          controlsEl.appendChild(document.createTextNode(p));
        }
      });
    }

    function applyLang() {
      lang = resolveLang();
      if (root.getAttribute('data-lang') !== lang) root.setAttribute('data-lang', lang);
      var s = STRINGS[lang];
      Array.prototype.forEach.call(root.querySelectorAll('[data-t]'), function (el) {
        el.textContent = s[el.getAttribute('data-t')] + (el.hasAttribute('data-sep') ? ', ' : '');
      });
      canvas.setAttribute('aria-label', s.canvas);
      buildControls(s);
      if (state === 'over') fillOver();
      fitOverlay();
    }

    // ---------- layout ----------
    function layout() {
      var W = stage.clientWidth, H = stage.clientHeight;
      if (!W || !H) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 3);
      if (W === geo.W && H === geo.H && dpr === geo.dpr) return;
      var sx = geo.W ? W / geo.W : 1, sy = geo.H ? H / geo.H : 1;
      geo.W = W; geo.H = H; geo.dpr = dpr;
      geo.S = clamp(W / 620, 0.8, 1.12);
      geo.floorH = Math.max(22, Math.round(H * 0.085));
      geo.ground = H - geo.floorH;
      geo.bitW = 54 * geo.S; geo.bitH = 46 * geo.S; geo.feet = 6 * geo.S;
      geo.reserve = Math.round(geo.floorH + geo.feet + geo.bitH + 18 * geo.S + 6); // Bit incl. antenna
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      bit.x = bit.x ? bit.x * sx : W / 2;
      clampBit();
      items.forEach(function (it) { it.x *= sx; it.y *= sy; it.vy *= sy; it.r = radiusFor(it.kind); });
      if (targetX != null) targetX *= sx;
      particles = []; popups = [];
      paintBackground();
      fitOverlay();
      render();
    }

    function currentPanel() {
      for (var k in screens) if (!screens[k].hidden) return screens[k];
      return null;
    }

    // Keep the panel above Bit when there is room; otherwise let it overlap him.
    function fitOverlay() {
      if (!geo.H || overlay.hidden) return;
      var panel = currentPanel();
      var pad = geo.reserve;
      if (panel) {
        var need = panel.offsetHeight + 20;
        if (need > geo.H - pad) pad = Math.max(14, geo.H - need);
        geo.sideFree = (geo.W - panel.offsetWidth) / 2;
      }
      stage.style.setProperty('--bg-reserve', pad + 'px');
      if (state === 'idle') render(); // idle decorations depend on the panel width
    }

    function paintBackground() {
      var W = geo.W, H = geo.H, S = geo.S, ground = geo.ground, g = bgx;
      bg.width = canvas.width; bg.height = canvas.height;
      g.setTransform(geo.dpr, 0, 0, geo.dpr, 0, 0);
      g.fillStyle = C.cream; g.fillRect(0, 0, W, H);
      var lg = g.createLinearGradient(0, 0, 0, ground);
      lg.addColorStop(0, rgba(C.blush, 0, '#F8DEE2'));
      lg.addColorStop(1, rgba(C.blush, 0.75, '#F8DEE2'));
      g.fillStyle = lg; g.fillRect(0, 0, W, ground);
      var rg = g.createRadialGradient(W * 0.5, H * 0.08, 0, W * 0.5, H * 0.08, Math.max(W, H) * 0.7);
      rg.addColorStop(0, 'rgba(255,255,255,0.75)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg; g.fillRect(0, 0, W, ground);
      // faint dot grid
      var step = Math.max(18, Math.round(26 * S)), r = Math.max(0.85, 1.05 * S), x, y;
      var ox = (W % step) / 2;
      g.fillStyle = rgba(C.rose, 0.2, '#CC7A8C');
      g.beginPath();
      for (y = step * 0.7; y < ground - step * 0.45; y += step) {
        for (x = ox; x <= W; x += step) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
      }
      g.fill();
      // floor with a lace trim
      g.fillStyle = C.blush; g.fillRect(0, ground, W, H - ground);
      var fg = g.createLinearGradient(0, ground, 0, H);
      fg.addColorStop(0, rgba(C.rose, 0.06, '#CC7A8C')); fg.addColorStop(1, rgba(C.rose, 0.24, '#CC7A8C'));
      g.fillStyle = fg; g.fillRect(0, ground, W, H - ground);
      g.fillStyle = rgba(C.roseDeep, 0.3, '#A85068'); g.fillRect(0, ground, W, Math.max(1, 1.2 * S));
      var sr = 4.5 * S;
      g.strokeStyle = rgba(C.roseDeep, 0.22, '#A85068'); g.lineWidth = Math.max(1, S);
      g.beginPath();
      for (x = sr; x < W + sr; x += sr * 2) { g.moveTo(x + sr, ground + S); g.arc(x, ground + S, sr, 0, Math.PI); }
      g.stroke();
      g.fillStyle = rgba(C.roseDeep, 0.2, '#A85068');
      g.beginPath();
      for (x = sr; x < W + sr; x += sr * 2) { g.moveTo(x + S, ground + sr + 6 * S); g.arc(x, ground + sr + 6 * S, Math.max(0.8, 0.9 * S), 0, TAU); }
      g.fill();
    }

    // ---------- drawing ----------
    function rr(c, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }

    function sparkle(c, x, y, r) {
      c.beginPath();
      c.moveTo(x, y - r);
      c.quadraticCurveTo(x, y, x + r, y);
      c.quadraticCurveTo(x, y, x, y + r);
      c.quadraticCurveTo(x, y, x - r, y);
      c.quadraticCurveTo(x, y, x, y - r);
      c.fill();
    }

    function drawHeart(c, x, y, w, color, rot, shine) {
      var k = w / 19;
      c.save();
      c.translate(x, y);
      if (rot) c.rotate(rot);
      c.scale(k, k);
      c.translate(-12, -12.4);
      c.fillStyle = color;
      c.fill(HEART);
      if (shine) {
        c.fillStyle = 'rgba(255,255,255,0.55)';
        c.beginPath(); c.ellipse(7.4, 8.6, 2.3, 1.35, -0.75, 0, TAU); c.fill();
      }
      c.restore();
    }

    function drawBow(c, x, y, w, rot, glow, fill, deep, knot) {
      var k = w / 20;
      c.save();
      c.translate(x, y);
      if (glow) {
        var gr = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.85);
        gr.addColorStop(0, 'rgba(232,194,122,0.42)'); gr.addColorStop(1, 'rgba(232,194,122,0)');
        c.fillStyle = gr; c.beginPath(); c.arc(0, 0, w * 0.85, 0, TAU); c.fill();
      }
      if (rot) c.rotate(rot);
      c.scale(k, k);
      c.translate(-12, -13);
      c.fillStyle = fill;
      c.fill(BOW_TAILS); c.fill(BOW_LOOPS);
      c.strokeStyle = deep; c.lineJoin = 'round'; c.lineCap = 'round';
      c.lineWidth = 0.75; c.stroke(BOW_LOOPS); c.stroke(BOW_TAILS);
      c.lineWidth = 0.85; c.stroke(BOW_FOLDS);
      if (glow) { c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(6.2, 9.3, 1.6, 0.8, -0.5, 0, TAU); c.fill(); }
      c.fillStyle = knot;
      c.beginPath(); c.ellipse(12, 11.4, 2, 2.3, 0, 0, TAU); c.fill();
      c.restore();
    }

    function drawBug(c, x, y, r, ph, anim) {
      var i, s, w, y0;
      c.save();
      c.translate(x, y);
      c.strokeStyle = C.ink; c.fillStyle = C.ink; c.lineCap = 'round'; c.lineJoin = 'round';
      c.lineWidth = Math.max(1.3, r * 0.13);
      for (i = -1; i <= 1; i++) {
        for (s = -1; s <= 1; s += 2) {
          w = anim ? Math.sin(ph * 5 + i * 1.9 + (s > 0 ? 1.4 : 0)) * 0.16 * r : 0;
          y0 = r * (0.14 + i * 0.36);
          c.beginPath();
          c.moveTo(s * r * 0.35, y0);
          c.lineTo(s * r * 0.8, y0 - r * 0.12 + i * r * 0.1 + w);
          c.lineTo(s * r * 1.0, y0 + r * 0.16 + i * r * 0.22 + w);
          c.stroke();
        }
      }
      c.lineWidth = Math.max(1.1, r * 0.1);
      for (s = -1; s <= 1; s += 2) {
        c.beginPath(); c.moveTo(s * r * 0.12, -r * 0.72); c.quadraticCurveTo(s * r * 0.2, -r * 1.05, s * r * 0.42, -r * 1.1); c.stroke();
        c.beginPath(); c.arc(s * r * 0.44, -r * 1.1, r * 0.1, 0, TAU); c.fill();
      }
      c.beginPath(); c.ellipse(0, r * 0.18, r * 0.56, r * 0.68, 0, 0, TAU); c.fill();
      c.beginPath(); c.arc(0, -r * 0.5, r * 0.34, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = Math.max(1, r * 0.07);
      c.beginPath(); c.moveTo(0, -r * 0.18); c.lineTo(0, r * 0.84); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.16)';
      c.beginPath(); c.ellipse(-r * 0.25, 0, r * 0.11, r * 0.24, 0.3, 0, TAU); c.fill();
      c.fillStyle = '#FFFFFF';
      for (s = -1; s <= 1; s += 2) { c.beginPath(); c.arc(s * r * 0.14, -r * 0.55, r * 0.1, 0, TAU); c.fill(); }
      c.fillStyle = C.ink;
      for (s = -1; s <= 1; s += 2) { c.beginPath(); c.arc(s * r * 0.14, -r * 0.51, r * 0.05, 0, TAU); c.fill(); }
      c.restore();
    }

    function drawItem(it) {
      var wob = reduced ? 0 : Math.sin(it.phase) * 0.16;
      if (it.kind === 'heart') drawHeart(ctx, it.x, it.y, it.r * 2.1, it.tone === 'deep' ? C.roseDeep : C.rose, wob, true);
      else if (it.kind === 'bow') drawBow(ctx, it.x, it.y, it.r * 2.3, wob * 0.6, true, C.gold, C.goldDeep, C.goldKnot);
      else drawBug(ctx, it.x, it.y, it.r, it.phase, !reduced);
    }

    function drawFace(sx0, sy0, sw, sh) {
      var S = geo.S, maxV = geo.W * 1.1;
      var face = state === 'over' ? 'oops' : (bit.faceT > 0 ? bit.face : 'idle');
      var look = reduced ? 0 : clamp(bit.vx / maxV, -1, 1) * 1.3 * S;
      var cy = sy0 + sh * 0.45, ex = sw * 0.2, s;
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8 * S; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (face === 'happy') {
        for (s = -1; s <= 1; s += 2) {
          ctx.beginPath();
          ctx.moveTo(s * ex - 3 * S, cy + 1.6 * S); ctx.lineTo(s * ex, cy - 1.8 * S); ctx.lineTo(s * ex + 3 * S, cy + 1.6 * S);
          ctx.stroke();
        }
      } else if (face === 'oops') {
        for (s = -1; s <= 1; s += 2) {
          ctx.beginPath();
          ctx.moveTo(s * ex - s * 2.6 * S, cy - 2.6 * S); ctx.lineTo(s * ex + s * 1.8 * S, cy); ctx.lineTo(s * ex - s * 2.6 * S, cy + 2.6 * S);
          ctx.stroke();
        }
      } else if (face === 'love') {
        for (s = -1; s <= 1; s += 2) drawHeart(ctx, s * ex, cy, 8.5 * S, '#FFFFFF', 0, false);
      } else {
        var ew = 5 * S, eh = bit.blink > 0 ? 1.4 * S : 6.6 * S;
        for (s = -1; s <= 1; s += 2) ctx.fillRect(s * ex - ew / 2 + look, cy - eh / 2, ew, eh);
      }
      ctx.fillStyle = 'rgba(255,224,230,0.6)';
      for (s = -1; s <= 1; s += 2) { ctx.beginPath(); ctx.ellipse(s * sw * 0.35, cy + 4.6 * S, 2.8 * S, 1.8 * S, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#FFFFFF'; ctx.lineWidth = 1.5 * S;
      if (face === 'happy' || face === 'love') {
        ctx.beginPath(); ctx.arc(0, cy + 3.6 * S, 2.6 * S, 0, Math.PI); ctx.closePath(); ctx.fill();
      } else if (face === 'oops') {
        ctx.beginPath(); ctx.arc(0, cy + 5 * S, 1.5 * S, 0, TAU); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(look * 0.5, cy + 2.4 * S, 2.6 * S, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();
      }
    }

    function drawBit() {
      var S = geo.S, w = geo.bitW, h = geo.bitH, feet = geo.feet, gy = geo.ground, maxV = geo.W * 1.1;
      var moving = Math.min(1, Math.abs(bit.vx) / maxV * 1.6);
      var hop = (!reduced && state === 'running') ? Math.abs(Math.sin(T * 15)) * 1.8 * S * moving : 0;
      ctx.fillStyle = 'rgba(43,33,48,0.10)';
      ctx.beginPath(); ctx.ellipse(bit.x, gy + 1.5 * S, w * 0.52 - hop, 3.6 * S, 0, 0, TAU); ctx.fill();

      ctx.save();
      ctx.translate(bit.x, gy - hop);
      ctx.rotate(bit.lean);
      ctx.scale(1 + bit.squash * 0.07, 1 - bit.squash * 0.08);
      if (bit.hurt > 0) ctx.globalAlpha = 0.55;

      // feet
      var fw = w * 0.24;
      ctx.fillStyle = C.ink;
      rr(ctx, -w * 0.29 - fw / 2, -feet - 2, fw, feet + 2, 2.4 * S); ctx.fill();
      rr(ctx, w * 0.29 - fw / 2, -feet - 2, fw, feet + 2, 2.4 * S); ctx.fill();

      var top = -feet - h;
      // antenna with a heart tip that lags behind the movement
      var tipX = reduced ? 0 : -clamp(bit.vx / maxV, -1, 1) * 4 * S;
      ctx.strokeStyle = rgba(C.ink, 0.65, '#2B2130'); ctx.lineWidth = 1.6 * S; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, top + 1); ctx.quadraticCurveTo(0, top - 6 * S, tipX, top - 10 * S); ctx.stroke();
      drawHeart(ctx, tipX, top - 12.5 * S, 10 * S, C.roseDeep, 0, false);

      // side "ears"
      ctx.fillStyle = C.blush; ctx.strokeStyle = 'rgba(43,33,48,0.14)'; ctx.lineWidth = 1;
      rr(ctx, -w / 2 - 3.6 * S, top + h * 0.33, 5 * S, h * 0.34, 2 * S); ctx.fill(); ctx.stroke();
      rr(ctx, w / 2 - 1.4 * S, top + h * 0.33, 5 * S, h * 0.34, 2 * S); ctx.fill(); ctx.stroke();

      // body
      var grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      grad.addColorStop(0, '#FFFFFF'); grad.addColorStop(1, '#F7EDF0');
      ctx.fillStyle = grad;
      rr(ctx, -w / 2, top, w, h, 13 * S); ctx.fill();
      ctx.strokeStyle = 'rgba(43,33,48,0.15)'; ctx.lineWidth = 1.2; ctx.stroke();

      // screen face
      var sw = w * 0.76, sh = h * 0.56, sx0 = -sw / 2, sy0 = top + h * 0.14;
      ctx.fillStyle = C.rose;
      rr(ctx, sx0, sy0, sw, sh, 8.5 * S); ctx.fill();
      ctx.strokeStyle = rgba(C.roseDeep, 0.45, '#A85068'); ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      rr(ctx, sx0 + 4 * S, sy0 + 3 * S, sw * 0.3, 2 * S, 1 * S); ctx.fill();
      drawFace(sx0, sy0, sw, sh);

      // three little status pixels under the screen
      var py = top + h * 0.84, pr = 1.6 * S;
      [[-6 * S, C.rose], [0, C.gold], [6 * S, C.blush]].forEach(function (p) {
        ctx.fillStyle = p[1]; ctx.fillRect(p[0] - pr, py - pr, pr * 2, pr * 2);
      });

      // a small bow on the corner of the head
      drawBow(ctx, w * 0.33, top + 1 * S, 15 * S, 0.38, false, C.rose, C.roseDeep, C.roseDeep);
      ctx.restore();
    }

    function drawSparkles() {
      var tw = !reduced && state === 'running';
      SPARKS.forEach(function (sp) {
        var a = (sp.gold ? 0.6 : 0.34) * (tw ? 0.55 + 0.45 * Math.sin(T * 1.7 + sp.ph) : 0.85);
        ctx.globalAlpha = a;
        ctx.fillStyle = sp.gold ? C.gold : C.rose;
        sparkle(ctx, sp.fx * geo.W, sp.fy * geo.ground, sp.r * geo.S);
      });
      ctx.globalAlpha = 1;
    }

    function drawParticles() {
      particles.forEach(function (p) {
        var k = p.life / p.max, sz = p.size * (1 - 0.45 * k);
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = p.color;
        if (p.star) sparkle(ctx, p.x, p.y, sz * 1.4);
        else { ctx.beginPath(); ctx.arc(p.x, p.y, sz * 0.6, 0, TAU); ctx.fill(); }
      });
      ctx.globalAlpha = 1;
    }

    function drawPopups() {
      if (!popups.length) return;
      ctx.font = '700 ' + Math.round(15 * geo.S) + 'px Manrope, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      popups.forEach(function (p) {
        var k = p.life / p.max, y = p.y - 24 * geo.S * k;
        ctx.globalAlpha = 1 - k * k;
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.strokeText(p.text, p.x, y);
        ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, y);
      });
      ctx.globalAlpha = 1;
    }

    // A few props for the start screen, placed only where the panel does not cover them.
    function drawIdleDecor() {
      var W = geo.W, H = geo.H, S = geo.S, side = geo.sideFree;
      if (side >= 48) {
        var L = side / 2, R = W - side / 2;
        drawHeart(ctx, L, H * 0.32, 24 * S, C.rose, -0.25, true);
        drawHeart(ctx, L + 10 * S, H * 0.14, 14 * S, C.roseDeep, 0.3, true);
        drawBug(ctx, L, H * 0.56, 11 * S, 0, false);
        drawHeart(ctx, R, H * 0.2, 18 * S, C.roseDeep, 0.2, true);
        drawBow(ctx, R, H * 0.48, 30 * S, 0.12, true, C.gold, C.goldDeep, C.goldKnot);
      } else {
        var y = geo.ground - 24 * S;
        drawHeart(ctx, W * 0.2, y, 20 * S, C.rose, -0.2, true);
        drawBow(ctx, W * 0.8, y, 26 * S, 0.12, true, C.gold, C.goldDeep, C.goldKnot);
      }
    }

    function render() {
      if (!geo.W) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(bg, 0, 0);
      ctx.setTransform(geo.dpr, 0, 0, geo.dpr, 0, 0);
      drawSparkles();
      var ox = 0, oy = 0;
      if (shakeT > 0 && !reduced && state === 'running') {
        var m = 5 * geo.S * (shakeT / 0.32);
        ox = rand(-m, m); oy = rand(-m, m) * 0.5;
      }
      ctx.save();
      ctx.translate(ox, oy);
      if (state === 'idle') drawIdleDecor();
      else items.forEach(drawItem);
      drawParticles();
      drawBit();
      drawPopups();
      ctx.restore();
    }

    // ---------- game logic ----------
    function radiusFor(kind) { return (kind === 'bow' ? 15 : 13) * geo.S; }
    function ramp() { return smooth(clamp(T / 45, 0, 1)); }
    function clampBit() {
      var half = geo.bitW / 2 + 4;
      if (bit.x < half) { bit.x = half; if (bit.vx < 0) bit.vx = 0; }
      if (bit.x > geo.W - half) { bit.x = geo.W - half; if (bit.vx > 0) bit.vx = 0; }
    }

    function spawnItem(kind, x, y) {
      if (items.length >= 16) return;
      var r = radiusFor(kind), m = r + 10;
      if (x == null) {
        x = rand(m, geo.W - m);
        // keep a bug from landing right on top of a heart that just spawned
        if (kind === 'bug' && T - lastSpawn.t < 0.9 && Math.abs(x - lastSpawn.x) < r * 4) {
          x += (x < geo.W / 2 ? 1 : -1) * r * 5;
        }
      }
      x = clamp(x, m, geo.W - m);
      var speed = geo.H / 3.4 * (1 + 0.85 * ramp()) * (reduced ? 0.72 : 1) * rand(0.9, 1.1) * (kind === 'bow' ? 0.92 : 1);
      items.push({ kind: kind, x: x, y: y == null ? -r * 1.6 : y, vy: speed, r: r, phase: rand(0, TAU), tone: Math.random() < 0.35 ? 'deep' : 'rose' });
      if (kind !== 'bug') lastSpawn = { x: x, t: T };
    }

    function burst(x, y, kind) {
      if (reduced) return;
      var n = kind === 'bow' ? 16 : kind === 'bug' ? 7 : 9;
      var palette = kind === 'bow' ? [C.gold, C.goldDeep, C.rose] : kind === 'bug' ? [rgba(C.ink, 0.4, '#2B2130')] : [C.rose, C.roseDeep, C.gold];
      for (var i = 0; i < n; i++) {
        var a = rand(0, TAU), sp = rand(40, 130) * geo.S * (kind === 'bow' ? 1.2 : 1);
        particles.push({
          x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50 * geo.S,
          life: 0, max: rand(0.45, 0.8), size: rand(2.5, 5) * geo.S,
          color: palette[i % palette.length], star: kind !== 'bug' && Math.random() < 0.7
        });
      }
      if (particles.length > 90) particles.splice(0, particles.length - 90);
    }

    function catchItem(it) {
      if (it.kind === 'bug') {
        lives -= 1;
        bit.face = 'oops'; bit.faceT = 0.7; bit.hurt = 0.8;
        if (!reduced) { shakeT = 0.32; burst(it.x, it.y, 'bug'); }
        updateHud();
        if (lives <= 0) gameOver();
        return;
      }
      var gain = it.kind === 'bow' ? 5 : 1;
      score += gain;
      bit.face = it.kind === 'bow' ? 'love' : 'happy';
      bit.faceT = it.kind === 'bow' ? 0.9 : 0.4;
      if (!reduced) {
        bit.squash = 1;
        burst(it.x, it.y, it.kind);
        popups.push({ x: it.x, y: it.y - it.r, text: '+' + gain, life: 0, max: 0.75, color: it.kind === 'bow' ? C.goldText : C.roseDeep });
      }
      updateHud();
    }

    function update(dt) {
      T += dt;
      var k = ramp(), S = geo.S, i;

      spawnT -= dt;
      if (spawnT <= 0) {
        spawnT = lerp(1.0, 0.5, k) * rand(0.8, 1.2) * (reduced ? 1.15 : 1);
        var hasBow = items.some(function (it) { return it.kind === 'bow'; });
        var kind = 'heart';
        if (!hasBow && T > 6 && Math.random() < 0.06) kind = 'bow';
        else if (Math.random() < lerp(0.24, 0.4, k)) kind = 'bug';
        spawnItem(kind);
      }

      // Bit
      var maxV = geo.W * 1.1, desired = 0;
      var dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (dir) { targetX = null; desired = dir * maxV; }
      else if (targetX != null) {
        var dx = targetX - bit.x;
        desired = Math.abs(dx) < 0.5 ? 0 : clamp(dx * 8, -maxV * 1.25, maxV * 1.25);
      }
      bit.vx += (desired - bit.vx) * Math.min(1, dt * 16);
      bit.x += bit.vx * dt;
      clampBit();
      var leanTarget = reduced ? 0 : clamp(bit.vx / maxV, -1, 1) * 0.12;
      bit.lean += (leanTarget - bit.lean) * Math.min(1, dt * 12);
      if (bit.faceT > 0) bit.faceT -= dt;
      if (bit.hurt > 0) bit.hurt -= dt;
      if (shakeT > 0) shakeT -= dt;
      bit.squash = Math.max(0, bit.squash - dt * 5);
      bit.nextBlink -= dt;
      if (bit.nextBlink <= 0) { bit.blink = 0.12; bit.nextBlink = rand(2.2, 4.8); }
      if (bit.blink > 0) bit.blink -= dt;

      // falling things
      var top = geo.ground - geo.feet - geo.bitH, half = geo.bitW / 2;
      for (i = items.length - 1; i >= 0; i--) {
        var it = items[i];
        it.y += it.vy * dt;
        it.phase += dt * 3;
        if (it.y + it.r * 0.55 >= top && it.y - it.r * 0.6 <= geo.ground) {
          var reach = half + (it.kind === 'bug' ? it.r * 0.1 : it.r * 0.6);
          if (Math.abs(it.x - bit.x) <= reach && !(it.kind === 'bug' && bit.hurt > 0)) {
            items.splice(i, 1);
            catchItem(it);
            if (state !== 'running') return;
            continue;
          }
        }
        if (it.y - it.r * 0.2 >= geo.ground) {
          items.splice(i, 1);
          if (!reduced && it.kind === 'bug') burst(it.x, geo.ground - 2, 'bug');
        }
      }

      for (i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.life += dt;
        if (p.life >= p.max) { particles.splice(i, 1); continue; }
        p.vy += 260 * S * dt; p.vx *= 0.98;
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
      for (i = popups.length - 1; i >= 0; i--) {
        popups[i].life += dt;
        if (popups[i].life >= popups[i].max) popups.splice(i, 1);
      }
    }

    function updateHud() {
      if (score !== hudScoreVal) { hudScore.textContent = String(score); hudScoreVal = score; }
      if (lives !== hudLivesVal) {
        lifeEls.forEach(function (el, i) {
          var lost = i >= lives;
          if (el.classList.contains('is-lost') !== lost) el.classList.toggle('is-lost', lost);
        });
        hudLivesVal = lives;
      }
    }

    function loop(ts) {
      rafId = 0;
      if (state !== 'running') return;
      var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
      lastTs = ts;
      update(dt);
      if (state !== 'running') return;
      render();
      rafId = requestAnimationFrame(loop);
    }
    function startLoop() { if (!rafId) { lastTs = 0; rafId = requestAnimationFrame(loop); } }
    function stopLoop() { if (rafId) cancelAnimationFrame(rafId); rafId = 0; }

    function focusNoScroll(el) {
      if (!el) return;
      try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    }

    function showScreen(name) {
      for (var k in screens) screens[k].hidden = k !== name;
      overlay.hidden = !name;
      if (name) fitOverlay();
    }

    function resetRun() {
      items = []; particles = []; popups = [];
      score = 0; lives = 3; T = 0; spawnT = 0.6; shakeT = 0; newBest = false;
      bit.x = geo.W / 2; bit.vx = 0; bit.lean = 0; bit.squash = 0;
      bit.face = 'idle'; bit.faceT = 0; bit.hurt = 0; bit.blink = 0; bit.nextBlink = rand(2, 4);
      keys.left = keys.right = false; targetX = null; dragId = null;
      lastSpawn = { x: -999, t: -999 };
      updateHud();
    }

    function start() {
      if (state === 'running' || state === 'paused') return;
      if (state === 'over' && Date.now() - overAt < 450) return; // swallow an accidental double press
      resetRun();
      state = 'running';
      live.textContent = '';
      root.classList.add('is-running');
      focusNoScroll(stage); // before hiding the button, so focus never falls back to <body>
      showScreen(null);
      hud.hidden = false;
      startLoop();
    }

    function pause() {
      if (state !== 'running') return;
      state = 'paused';
      stopLoop();
      keys.left = keys.right = false; shakeT = 0;
      root.classList.remove('is-running');
      render();
      showScreen('paused');
    }

    function resume() {
      if (state !== 'paused') return;
      state = 'running';
      root.classList.add('is-running');
      focusNoScroll(stage);
      showScreen(null);
      startLoop();
    }

    function fillOver() {
      var s = STRINGS[lang];
      overTitle.textContent = newBest ? s.overBest : score === 0 ? s.overZero : s.over[(games - 1) % s.over.length];
      finalScore.textContent = String(score);
      finalBest.textContent = String(best);
      bestStat.classList.toggle('is-new', newBest);
    }

    function gameOver() {
      state = 'over';
      overAt = Date.now();
      stopLoop();
      games += 1;
      root.classList.remove('is-running');
      keys.left = keys.right = false;
      shakeT = 0; bit.faceT = 0; bit.hurt = 0;
      particles = []; popups = [];
      // don't freeze anything on top of Bit in the final frame
      items = items.filter(function (it) { return !(Math.abs(it.x - bit.x) < geo.bitW && it.y > geo.ground - geo.bitH - 40 * geo.S); });
      var prevBest = best;
      if (score > best) { best = score; saveBest(best); }
      newBest = score > prevBest && prevBest > 0; // "record" only when an earlier best was beaten
      render();
      hud.hidden = true;
      fillOver();
      showScreen('over');
      var s = STRINGS[lang];
      live.textContent = s.live.replace('{s}', score).replace('{b}', best) + (newBest ? s.liveBest : '');
      // Keyboard players land on Restart; pointer players keep focus on the stage (Space/Enter still restart).
      if (lastInput === 'key') focusNoScroll(screens.over.querySelector('[data-action="restart"]'));
    }

    // ---------- input ----------
    root.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-action]') : null;
      if (!b || !root.contains(b)) return;
      var a = b.getAttribute('data-action');
      if (a === 'resume') resume(); else start();
    });

    var lastInput = 'pointer';
    window.addEventListener('pointerdown', function () { lastInput = 'pointer'; }, true);
    window.addEventListener('keydown', function () { lastInput = 'key'; }, true);

    function isTyping(t) { return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); }

    window.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || isTyping(e.target)) return;
      var k = e.key, code = e.code;
      var left = k === 'ArrowLeft' || code === 'KeyA';
      var right = k === 'ArrowRight' || code === 'KeyD';
      var space = k === ' ' || k === 'Spacebar';
      var inside = root.contains(document.activeElement);
      if (state === 'running') {
        if (left || right) {
          if (left) keys.left = true;
          if (right) keys.right = true;
          e.preventDefault();
        } else if (space && (inside || e.target === document.body)) {
          e.preventDefault(); // no page jump mid-game
        } else if (k === 'Escape' || code === 'KeyP') {
          e.preventDefault();
          pause();
        }
        return;
      }
      if (!inside || (e.target.closest && e.target.closest('button'))) return; // buttons activate natively
      if (space || k === 'Enter') {
        e.preventDefault();
        if (e.repeat) return;
        if (state === 'paused') resume(); else start();
      }
    });
    window.addEventListener('keyup', function (e) {
      if (e.key === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
      if (e.key === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    });
    window.addEventListener('blur', function () { keys.left = keys.right = false; });

    function setTarget(e) {
      var r = stage.getBoundingClientRect();
      if (!r.width) return;
      targetX = clamp((e.clientX - r.left) * (geo.W / r.width), 0, geo.W);
    }
    stage.addEventListener('pointerdown', function (e) {
      if (state !== 'running') return;
      if (e.pointerType !== 'mouse') {
        dragId = e.pointerId;
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
      setTarget(e);
    });
    stage.addEventListener('pointermove', function (e) {
      if (state !== 'running') return;
      if (e.pointerType === 'mouse' || e.pointerId === dragId) setTarget(e);
    });
    function endDrag(e) { if (e.pointerId === dragId) dragId = null; }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    // ---------- lifecycle ----------
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var en = entries[entries.length - 1];
        if (!(en.isIntersecting && en.intersectionRatio >= 0.25)) pause();
      }, { threshold: [0, 0.25, 0.5] }).observe(stage);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });

    if ('ResizeObserver' in window) new ResizeObserver(function () { layout(); }).observe(stage);
    else window.addEventListener('resize', layout);

    (function watchDpr() {
      if (!window.matchMedia) return;
      var mq = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
      function onChange() {
        if (mq.removeEventListener) mq.removeEventListener('change', onChange); else if (mq.removeListener) mq.removeListener(onChange);
        layout();
        watchDpr();
      }
      onMedia(mq, onChange);
    })();

    onMedia(mqReduce, function () { reduced = mqReduce.matches; if (state !== 'running') render(); });
    onMedia(mqTouch, function () { buildControls(STRINGS[lang]); fitOverlay(); });

    // Follow live language switches on <html lang> or on the container's data-lang.
    if (window.MutationObserver) {
      var langWatch = new MutationObserver(function () {
        var v = root.getAttribute('data-lang');
        if (v && v !== lang) authorLang = v; // a value we did not write: the site chose it
        if (resolveLang() !== lang) applyLang();
      });
      langWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
      langWatch.observe(root, { attributes: true, attributeFilter: ['data-lang'] });
    }

    if (document.fonts) {
      if (document.fonts.ready) document.fonts.ready.then(fitOverlay);
      if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fitOverlay);
    }

    applyLang();
    updateHud();
    layout();

    // Test hook: only when the host page opts in (demo.html?debug=1). The real site never sets this flag.
    if (window.__BIT_GAME_DEBUG__ === true) {
      window.__bitGame = {
        info: function () {
          return {
            state: state, score: score, lives: lives, best: best, bitX: Math.round(bit.x * 10) / 10,
            W: geo.W, H: geo.H, dpr: geo.dpr, canvasW: canvas.width, canvasH: canvas.height,
            items: items.length, particles: particles.length, reduced: reduced, lang: lang,
            t: Math.round(T * 100) / 100, loopActive: !!rafId, bitTop: geo.ground - geo.feet - geo.bitH,
            bitHeadTop: geo.ground - geo.feet - geo.bitH - 18 * geo.S,
            fall: items.map(function (it) { return Math.round(it.vy / geo.H * 1000) / 1000; }) // speed in stage-heights per second
          };
        },
        spawn: function (kind, x, y) { if (state === 'running') spawnItem(kind, x == null ? bit.x : x, y); }
      };
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
