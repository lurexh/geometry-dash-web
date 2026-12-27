(function () {
  'use strict';
  const GDR = (window.GDR = window.GDR || {});
  const $ = (id) => document.getElementById(id);

  const VERSION = '2.2.144';

  const LEVELS = [
    ['1', 'Stereo Madness', 'Easy', 1, 'StereoMadness.mp3', 'ForeverBound', 1],
    ['2', 'Back On Track', 'Easy', 2, 'BackOnTrack.mp3', 'DJVI', 1],
    ['3', 'Polargeist', 'Normal', 3, 'Polargeist.mp3', 'Step', 2],
    ['4', 'Dry Out', 'Normal', 4, 'DryOut.mp3', 'DJVI', 2],
    ['5', 'Base After Base', 'Hard', 5, 'BaseAfterBase.mp3', 'DJVI', 3],
    ['6', "Can't Let Go", 'Hard', 6, 'CantLetGo.mp3', 'DJVI', 3],
    ['7', 'Jumper', 'Hard', 7, 'Jumper.mp3', 'Waterflame', 3],
    ['8', 'Time Machine', 'Hard', 8, 'TimeMachine.mp3', 'Waterflame', 3],
    ['9', 'Cycles', 'Hard', 9, 'Cycles.mp3', 'DJVI', 3],
    ['10', 'xStep', 'Hard', 10, 'xStep.mp3', 'DJVI', 3],
    ['11', 'Clutterfunk', 'Hard', 11, 'Clutterfunk.mp3', 'Waterflame', 3],
    ['12', 'Theory of Everything', 'Hard', 12, 'TheoryOfEverything.mp3', 'DJVI', 3],
    ['13', 'Electroman Adventures', 'Hard', 13, 'Electroman.mp3', 'Waterflame', 3],
    ['14', 'Clubstep', 'Demon', 14, 'Clubstep.mp3', 'DJ-Nate', 6],
    ['15', 'Electrodynamix', 'Harder', 15, 'Electrodynamix.mp3', 'DJ-Nate', 4],
    ['16', 'Hexagon Force', 'Harder', 16, 'HexagonForce.mp3', 'Waterflame', 4],
    ['17', 'Blast Processing', 'Harder', 17, 'BlastProcessing.mp3', 'Waterflame', 4],
    ['18', 'Theory of Everything 2', 'Demon', 18, 'TheoryOfEverything2.mp3', 'DJ-Nate', 6],
    ['19', 'Geometrical Dominator', 'Harder', 19, 'GeometricalDominator.mp3', 'Waterflame', 4],
    ['20', 'Deadlocked', 'Demon', 20, 'Deadlocked.mp3', 'F-777', 6],
    ['21', 'Fingerdash', 'Insane', 21, 'Fingerdash.mp3', 'MDK', 5],
    ['22', 'Dash', 'Insane', 22, 'Dash.mp3', 'MDK', 5],
  ];
  const BONUS = [
    ['5001', 'The Challenge', 'Harder', 0, 'StayInsideMe.mp3', 'OcularNebula', 4],
    ['5002', 'The World', 'Easy', 0, 'StereoMadness.mp3', 'ForeverBound', 1],
    ['5003', 'Level 5003', 'Easy', 0, 'StereoMadness.mp3', 'ForeverBound', 1],
    ['5004', 'Level 5004', 'Easy', 0, 'StereoMadness.mp3', 'ForeverBound', 1],
  ];
  const ALL = LEVELS.concat(BONUS);

  const STATS_KEY = 'gd_web_stats_v1';

  const Stats = {
    _data: null,
    load() {
      if (this._data) return this._data;
      let d = {};
      try { d = JSON.parse(localStorage.getItem(STATS_KEY) || '{}') || {}; } catch (e) { d = {}; }
      this._data = d;
      return d;
    },
    get(id) {
      const d = this.load();
      return d[String(id)] || { best: 0, coins: 0, attempts: 0 };
    },
    save(id, rec) {
      const d = this.load();
      const k = String(id);
      const cur = d[k] || { best: 0, coins: 0, attempts: 0 };
      if (rec.best != null && rec.best > cur.best) cur.best = Math.min(100, Math.floor(rec.best));
      if (rec.coins != null) cur.coins = (cur.coins | 0) | (rec.coins | 0);
      if (rec.attempts != null) cur.attempts = rec.attempts;
      d[k] = cur;
      try { localStorage.setItem(STATS_KEY, JSON.stringify(d)); } catch (e) {}
      return cur;
    },
  };

  const PRELOAD_FRAMES = [
    'GJ_logo_001.png', 'GJ_playBtn_001.png', 'GJ_backBtn_001.png',
    'GJ_garageBtn_001.png', 'GJ_creatorBtn_001.png', 'GJ_chrSel_001.png', 'GJ_lvlEdit_001.png',
    'GJ_achBtn_001.png', 'GJ_optionsBtn_001.png', 'GJ_statsBtn_001.png', 'GJ_ngBtn_001.png',
    'GJ_profileButton_001.png', 'GJ_viewProfileTxt_001.png', 'GJ_dailyRewardBtn_001.png',
    'GJ_moreGamesBtn_001.png', 'robtoplogo_small.png',
    'gj_fbIcon_001.png', 'gj_twIcon_001.png', 'gj_ytIcon_001.png', 'gj_twitchIcon_001.png', 'gj_discordIcon_001.png',
    'GJ_pauseBtn_clean_001.png', 'GJ_bigStar_glow_001.png',
    'GJ_coinsIcon_gray_001.png', 'GJ_coinsIcon_001.png', 'secretCoin_01_001.png',
    'difficulty_00_btn_001.png', 'difficulty_01_btn_001.png', 'difficulty_02_btn_001.png',
    'difficulty_03_btn_001.png', 'difficulty_04_btn_001.png', 'difficulty_05_btn_001.png',
    'difficulty_06_btn_001.png',
    'player_01_001.png', 'ship_01_001.png', 'bird_01_001.png', 'dart_01_001.png',
    'robot_01_01_001.png', 'spider_01_01_001.png', 'swing_01_001.png',
  ];

  // ------------------------------------------------------------------
  // Main menu canvas renderer (authentic MenuLayer layout @0x5c2e7c)
  // Design space is y-up, height 320 on landscape (GD's fixed 320 units
  // + variable width); portrait uses width 560 and grows vertically.
  // ------------------------------------------------------------------
  const MENU = {
    cv: null, ctx: null, dpr: 1, pxW: 1, pxH: 1,
    scale: 1, designW: 568, designH: 320,
    t: 0, last: 0,
    regions: [], hover: null, pressed: null,
    mobile: false,
    texts: {},
    cube: { x: 90, y: 30, vy: 0, next: 0.8 },
  };

  const GROUND_TOP = 30;

  // ------------------------------------------------------------------
  // Shared canvas helpers
  // ------------------------------------------------------------------
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const TEXT_CACHE = {};
  function textInfo(text, font, size) {
    const k = font + '|' + size + '|' + text;
    let t = TEXT_CACHE[k];
    if (!t) {
      if (Object.keys(TEXT_CACHE).length > 800) for (const q in TEXT_CACHE) delete TEXT_CACHE[q];
      const cv = GDR.Fonts.draw(text, { font: font, size: size });
      t = TEXT_CACHE[k] = { cv: cv, w: parseFloat(cv.style.width) || cv.width / 2, h: parseFloat(cv.style.height) || cv.height / 2 };
    }
    return t;
  }
  function measureText(text, font, size) {
    const bm = GDR.Fonts.cache && GDR.Fonts.cache[font];
    if (bm) return bm.measure(text, size) + Math.max(2, Math.ceil(size * 0.1)) * 2;
    return String(text).length * size * 0.55;
  }
  function fitText(text, maxW, font, size) {
    text = String(text == null ? '' : text);
    if (measureText(text, font, size) <= maxW) return text;
    let t = text;
    while (t.length > 1 && measureText(t + '\u2026', font, size) > maxW) t = t.slice(0, -1);
    return t + '\u2026';
  }
  // draws text with top-left at (x,y) in current ctx units; returns drawn height
  function drawTextAt(ctx, text, x, y, font, size, opts) {
    opts = opts || {};
    const t = textInfo(text, font, size);
    const k = opts.scale || 1;
    const dw = t.w * k, dh = t.h * k;
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    let dx = x;
    if (opts.align === 'center') dx = x - dw / 2;
    else if (opts.align === 'right') dx = x - dw;
    ctx.drawImage(t.cv, dx, y, dw, dh);
    if (opts.alpha != null) ctx.globalAlpha = 1;
    return dh;
  }

  // Adds centered button sprite to regions + draws it (for canvas menus/screens)
  function scaledHit(state, id, x, y, w, h) {
    state.regions.push({ id: id, x: x, y: y, w: w, h: h });
  }

  function diffCodeFromName(d) {
    if (!d) return 0;
    const s = String(d).toLowerCase();
    if (s.indexOf('demon') >= 0) return 6;
    if (s.indexOf('insane') >= 0) return 5;
    if (s.indexOf('harder') >= 0) return 4;
    if (s.indexOf('hard') >= 0) return 3;
    if (s.indexOf('normal') >= 0) return 2;
    if (s.indexOf('easy') >= 0) return 1;
    return 0;
  }

  function drawScreenBG(ctx, W, H, scale, t, groundDesign, palette) {
    const p = palette || { top: '#0a2ea9', mid: '#1357e6', bot: '#2aa9ff', g1: '#0f46cf', g2: '#04175f' };
    const pxW = W * scale, pxH = H * scale;
    const g = ctx.createLinearGradient(0, 0, 0, pxH);
    g.addColorStop(0, p.top); g.addColorStop(0.55, p.mid); g.addColorStop(1, p.bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, pxW, pxH);
    ctx.save();
    ctx.globalAlpha = 0.055;
    ctx.strokeStyle = '#c8f2ff';
    ctx.lineWidth = Math.max(1, 1.1 * scale);
    const spX = 84 * scale, offX = (t * 20 * scale) % spX;
    for (let x = -offX; x < pxW + spX; x += spX) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, pxH); ctx.stroke(); }
    const spY = 64 * scale, offY = (t * 11 * scale) % spY;
    for (let y = offY; y < pxH + spY; y += spY) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(pxW, y); ctx.stroke(); }
    ctx.restore();
    if (groundDesign > 0) {
      const gy = (H - groundDesign) * scale;
      const gg = ctx.createLinearGradient(0, gy, 0, pxH);
      gg.addColorStop(0, p.g1); gg.addColorStop(1, p.g2);
      ctx.fillStyle = gg;
      ctx.fillRect(0, gy, pxW, pxH - gy);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, gy, pxW, pxH - gy); ctx.clip();
      ctx.strokeStyle = 'rgba(130,215,255,0.10)';
      ctx.lineWidth = Math.max(2, 9 * scale);
      const step = 46 * scale, off = (t * 26 * scale) % step;
      for (let x = -pxH - step + off; x < pxW + step; x += step) {
        ctx.beginPath(); ctx.moveTo(x, pxH); ctx.lineTo(x + (pxH - gy), gy); ctx.stroke();
      }
      ctx.restore();
      const lw = Math.max(1.5, 2.6 * scale);
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(0, gy - lw * 1.9, pxW, lw);
      ctx.fillStyle = 'rgba(175,235,255,0.95)'; ctx.fillRect(0, gy - lw * 0.9, pxW, lw);
    }
  }

  // ------------------------------------------------------------------
  // Canvas Level Select (GD LevelSelectLayer style)
  // ------------------------------------------------------------------
  const LV = {
    cv: null, ctx: null, dpr: 1, pxW: 1, pxH: 1, scale: 1, W: 568, H: 320,
    t: 0, last: 0, headerPx: 58,
    scroll: 0, maxScroll: 0, contentH: 0,
    drag: null, moved: false, hover: null, press: null,
    items: [], regions: [],
    community: [], status: '', searching: false, searched: false,
  };

  const GARAGE = {
    open: false, cat: 'cube', page: 0, perPage: 24, sel: {},
    sheets: {}, loading: {}, cells: [], token: 0,
  };
  const ICON_CATS = [
    { key: 'cube', label: 'CUBE', prefix: 'player', min: 0, max: 485, frame: function (n) { return 'player_' + pad2(n) + '_001.png'; } },
    { key: 'ship', label: 'SHIP', prefix: 'ship', min: 1, max: 169, frame: function (n) { return 'ship_' + pad2(n) + '_001.png'; } },
    { key: 'ball', label: 'BALL', prefix: 'player_ball', min: 0, max: 118, frame: function (n) { return 'player_ball_' + pad2(n) + '_001.png'; } },
    { key: 'ufo', label: 'UFO', prefix: 'bird', min: 1, max: 149, frame: function (n) { return 'bird_' + pad2(n) + '_001.png'; } },
    { key: 'wave', label: 'WAVE', prefix: 'dart', min: 1, max: 96, frame: function (n) { return 'dart_' + pad2(n) + '_001.png'; } },
    { key: 'robot', label: 'ROBOT', prefix: 'robot', min: 1, max: 68, frame: function (n) { return 'robot_' + pad2(n) + '_01_001.png'; } },
    { key: 'spider', label: 'SPIDER', prefix: 'spider', min: 1, max: 69, frame: function (n) { return 'spider_' + pad2(n) + '_01_001.png'; } },
    { key: 'swing', label: 'SWING', prefix: 'swing', min: 1, max: 43, frame: function (n) { return 'swing_' + pad2(n) + '_001.png'; } },
  ];
  function pad2(n) { n = n | 0; return n < 10 ? '0' + n : '' + n; }
  function iconCat(key) { for (const c of ICON_CATS) if (c.key === key) return c; return ICON_CATS[0]; }
  function iconFrameFor(key, n) { return iconCat(key).frame(n | 0); }
  GDR.ICON_CATS = ICON_CATS;
  GDR.iconFrameFor = iconFrameFor;

  // ------------------------------------------------------------------
  // Level Editor state
  // ------------------------------------------------------------------
  const ED = {
    cv: null, ctx: null, dpr: 1, pxW: 1, pxH: 1, scale: 1, W: 800, H: 400,
    camX: -60, camY: -40, tool: 'place', sel: 1, objects: [], palette: [],
    dragging: false, dragMoved: false, lastX: 0, lastY: 0, ctrlPan: false,
    t: 0, last: 0, inited: false,
  };
  const ED_KEY = 'gd_web_editor_v1';

  const UI = {
    atlas: null,
    screen: 'loading',
    curLevel: null,

    init(atlas) {
      this.atlas = atlas;
      const click = () => { GDR.Audio.unlock(); };
      document.addEventListener('pointerdown', click, { passive: true });

      this.wireMenu();
      this.wireInfo();
      this.wireCustom();
      this.wireLevels();
      this.wireGarage();
      this.wireEditor();

      // ---- levels wiring ----
      $('levels-back').addEventListener('click', () => {
        GDR.Audio.sfx('back');
        this.showScreen('menu');
      });

      // ---- game HUD wiring ----
      $('pause-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        GDR.App.togglePause();
      });
      $('pause-resume').addEventListener('click', () => { GDR.Audio.sfx('click'); GDR.App.resume(); });
      $('pause-restart').addEventListener('click', () => { GDR.Audio.sfx('click'); GDR.App.restart(); });
      $('pause-quit').addEventListener('click', () => { GDR.Audio.sfx('back'); GDR.App.quitToLevels(); });
      $('complete-replay').addEventListener('click', () => { GDR.Audio.sfx('click'); GDR.App.restart(); });
      $('complete-quit').addEventListener('click', () => { GDR.Audio.sfx('back'); GDR.App.quitToLevels(); });

      // prebuilt text canvases
      const put = (id, text, opts) => {
        const el = $(id);
        const cv = GDR.Fonts.draw(text, opts);
        el.replaceWith(cv);
        cv.id = id;
        cv.style.maxWidth = '90vw';
        return cv;
      };
      put('credits-title', 'CREDITS', { font: 'goldFont', size: 34 });
      put('levels-title', 'SELECT LEVEL', { font: 'goldFont', size: 26 });
      put('garage-title', 'ICON KIT', { font: 'goldFont', size: 28 });
      put('editor-title', 'LEVEL EDITOR', { font: 'goldFont', size: 26 });
      put('pause-title', 'PAUSED', { font: 'bigFont', size: 42 });
      put('complete-title', 'LEVEL COMPLETE', { font: 'goldFont', size: 40 });
      put('custom-title', 'CUSTOM LEVEL', { font: 'goldFont', size: 30 });
      this.paintFrame($('garage-back-cv'), 'GJ_backBtn_001.png', 42, 42);
      this.paintFrame($('editor-back-cv'), 'GJ_backBtn_001.png', 42, 42);

      // credits content
      $('credits-text').textContent = 'This port was made by Anklebiter (Christian), this project took 2 months so please share it!';
      $('credits-ver').textContent = 'Geometry Dash 2.2 (v' + VERSION + ') \u2014 original game by RobTop Games';

      // HUD coins
      const ch = $('coins-hud');
      ch.innerHTML = '';
      this._coinImgs = [];
      for (let i = 0; i < 3; i++) {
        const im = new Image();
        im.src = this.frameURL('secretCoin_01_001.png', 26, 26);
        im.alt = '';
        ch.appendChild(im);
        this._coinImgs.push(im);
      }
      $('pause-img').src = this.frameURL('GJ_pauseBtn_clean_001.png', 40, 40);
      $('back-img').src = this.frameURL('GJ_backBtn_001.png', 44, 44);

      this._built = false;
      this.layout();
      window.addEventListener('resize', () => this.layout());
    },

    // ---------------- menu wiring / input ----------------
    wireMenu() {
      const cv = $('menu-cv');
      const pt = (e) => {
        const r = cv.getBoundingClientRect();
        const px = (e.clientX - r.left) * (MENU.pxW / Math.max(1, r.width));
        const py = (e.clientY - r.top) * (MENU.pxH / Math.max(1, r.height));
        return { x: (px - 0) / MENU.scale, y: MENU.designH - (py - 0) / MENU.scale };
      };
      const hit = (e) => {
        const p = pt(e);
        for (let i = MENU.regions.length - 1; i >= 0; i--) {
          const r = MENU.regions[i];
          if (Math.abs(p.x - r.x) <= r.w / 2 && Math.abs(p.y - r.y) <= r.h / 2) return r.id;
        }
        return null;
      };
      cv.addEventListener('pointermove', (e) => {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        const id = hit(e);
        if (id !== MENU.hover) {
          MENU.hover = id;
          cv.style.cursor = id ? 'pointer' : 'default';
        }
      });
      cv.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        GDR.Audio.unlock();
        const id = hit(e);
        MENU.pressed = id;
        if (MENU.cube.y <= GROUND_TOP + 0.05) MENU.cube.vy = 360;
      }, { passive: false });
      const up = (e) => {
        const id = hit(e);
        const was = MENU.pressed;
        MENU.pressed = null;
        if (id && id === was) this.menuAction(id);
      };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', () => { MENU.pressed = null; });
      cv.addEventListener('pointerleave', () => { MENU.pressed = null; MENU.hover = null; cv.style.cursor = 'default'; });
    },

    wireInfo() {
      $('info-close').addEventListener('click', () => {
        GDR.Audio.sfx('back');
        $('info').classList.add('hidden');
      });
      $('info').addEventListener('pointerdown', (e) => {
        if (e.target === $('info')) $('info').classList.add('hidden');
      });
      $('credits-close').addEventListener('click', () => {
        GDR.Audio.sfx('back');
        this.openCredits(false);
      });
      $('credits').addEventListener('pointerdown', (e) => {
        if (e.target === $('credits')) this.openCredits(false);
      });
    },

    wireCustom() {
      $('levels-custom').addEventListener('click', () => {
        GDR.Audio.sfx('click');
        $('custom-in').value = '';
        $('custom-modal').classList.remove('hidden');
        setTimeout(() => { try { $('custom-in').focus(); } catch (e) {} }, 60);
      });
      $('custom-cancel').addEventListener('click', () => {
        GDR.Audio.sfx('back');
        $('custom-modal').classList.add('hidden');
      });
      const goCustom = () => {
        const v = $('custom-in').value.trim();
        if (!v) return;
        GDR.Audio.unlock();
        GDR.Audio.sfx('click');
        $('custom-modal').classList.add('hidden');
        if (/^\d+$/.test(v)) GDR.App.loadCommunity({ id: v });
        else GDR.App.loadCustom(v);
      };
      $('custom-go').addEventListener('click', goCustom);
      $('custom-in').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') goCustom();
        e.stopPropagation();
      });
    },

    // ---------------- level select (canvas) wiring ----------------
    wireLevels() {
      const cv = $('levels-cv');
      const toDesign = (e) => {
        const r = cv.getBoundingClientRect();
        const px = (e.clientX - r.left) * (LV.pxW / Math.max(1, r.width));
        const py = (e.clientY - r.top) * (LV.pxH / Math.max(1, r.height));
        return { x: px / LV.scale, y: LV.H - py / LV.scale, cssY: py / LV.scale };
      };
      const hit = (p) => {
        for (let i = LV.items.length - 1; i >= 0; i--) {
          const it = LV.items[i];
          if (!it.clickable) continue;
          const cy = LV.H - LV.headerPx / LV.scale - (it.y - LV.scroll + it.h / 2);
          if (Math.abs(p.x - it.x) <= it.w / 2 && Math.abs(p.y - cy) <= it.h / 2) return it;
        }
        return null;
      };
      cv.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        GDR.Audio.unlock();
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
        const p = toDesign(e);
        LV.drag = { startY: e.clientY, startScroll: LV.scroll, moved: false, id: e.pointerId };
        const it = hit(p);
        LV.press = it ? it.key : null;
      }, { passive: false });
      cv.addEventListener('pointermove', (e) => {
        const p = toDesign(e);
        if (LV.drag) {
          const dyPx = e.clientY - LV.drag.startY;
          if (Math.abs(dyPx) > 6) LV.drag.moved = true;
          if (LV.drag.moved) {
            const r = cv.getBoundingClientRect();
            const dyDesign = dyPx * (LV.pxH / Math.max(1, r.height)) / LV.scale;
            LV.scroll = Math.max(0, Math.min(LV.maxScroll, LV.drag.startScroll + dyDesign));
            LV.hover = null;
          }
          return;
        }
        if (e.pointerType && e.pointerType !== 'mouse') return;
        const it = hit(p);
        const k = it ? it.key : null;
        if (k !== LV.hover) { LV.hover = k; cv.style.cursor = it ? 'pointer' : 'default'; }
      });
      const up = (e) => {
        const p = toDesign(e);
        const d = LV.drag;
        LV.drag = null;
        const was = LV.press;
        LV.press = null;
        if (d && d.moved) return;
        const it = hit(p);
        if (it && (!was || was === it.key)) this.activateLevelItem(it);
      };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', () => { LV.drag = null; LV.press = null; });
      cv.addEventListener('pointerleave', () => { LV.hover = null; cv.style.cursor = 'default'; });
      cv.addEventListener('wheel', (e) => {
        e.preventDefault();
        LV.scroll = Math.max(0, Math.min(LV.maxScroll, LV.scroll + (e.deltaY || 0) * 0.6));
      }, { passive: false });

      const doSearch = () => {
        const q = $('search-in').value.trim();
        if (!q) return;
        GDR.Audio.unlock(); GDR.Audio.sfx('click');
        this.searchCommunity(q);
      };
      $('search-go').addEventListener('click', doSearch);
      $('search-in').addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); doSearch(); }
      });
    },

    activateLevelItem(it) {
      if (!it) return;
      if (it.kind === 'official') {
        GDR.Audio.unlock(); GDR.Audio.sfx('click');
        GDR.App.startLevel(it.id);
      } else if (it.kind === 'community') {
        GDR.Audio.unlock(); GDR.Audio.sfx('click');
        GDR.App.loadCommunity(it.meta);
      }
    },

    async searchCommunity(q) {
      q = String(q || '').trim();
      if (!q) return;
      // raw level string pasted into the search box
      if (q.length > 120 && /^[A-Za-z0-9+/=_-]+$/.test(q)) {
        GDR.App.loadCustom(q);
        return;
      }
      LV.searching = true; LV.searched = true;
      LV.community = []; LV.status = 'Searching "' + q + '"...';
      LV.scroll = 0;
      try {
        let results = [];
        if (/^\d+$/.test(q)) {
          results = [{ id: q, name: 'Level #' + q, author: '', difficulty: '?', stars: 0 }];
        } else {
          const gp = 'https://gdbrowser.com/api/search/' + encodeURIComponent(q) + '?page=0';
          const candidates = [
            gp,
            'https://api.allorigins.win/raw?url=' + encodeURIComponent(gp),
            'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(gp),
            'https://gdrateplus.com/api/search/levels?query=' + encodeURIComponent(q) + '&pages=1',
          ];
          for (const url of candidates) {
            try {
              const j = await this.fetchJSONTimeout(url, 9000);
              let arr = null;
              if (Array.isArray(j)) arr = j;
              else if (j && Array.isArray(j.levels)) arr = j.levels;
              else if (j && Array.isArray(j.results)) arr = j.results;
              else if (j && Array.isArray(j.data)) arr = j.data;
              else if (j && Array.isArray(j.data && j.data.results)) arr = j.data.results;
              else if (j && j.data && typeof j.data === 'object' && j.data.id) arr = [j.data];
              else if (j && typeof j === 'object' && !Array.isArray(j)) {
                const vals = Object.keys(j).map((k) => j[k]).filter((v) => v && typeof v === 'object' && (v.id != null || v.levelID != null || v.levelId != null));
                if (vals.length) arr = vals;
              }
              if (arr && arr.length) {
                results = arr.map((r) => ({
                  id: String(r.id != null ? r.id : (r.levelID != null ? r.levelID : r.levelId)),
                  name: String(r.name || r.levelName || ('Level #' + r.id)),
                  author: String(r.author || r.creator || (r.player) || ''),
                  difficulty: String(r.difficulty || 'Normal'),
                  stars: parseInt(r.stars != null ? r.stars : (r.starsCount || 0), 10) || 0,
                  downloads: r.downloads, likes: r.likes,
                  coins: r.coins, featured: r.featured, epic: r.epic,
                })).filter((r) => /^\d+$/.test(r.id));
                if (results.length) break;
              }
            } catch (err) { /* try next endpoint */ }
          }
        }
        if (!results.length) {
          LV.status = 'No levels found (or search service unreachable). Try an exact level name, paste a level ID, or use CUSTOM.';
        } else {
          LV.community = results;
          LV.status = results.length + ' result' + (results.length === 1 ? '' : 's') + ' \u2014 scroll down to COMMUNITY RESULTS';
          this.buildLevelItems();
          LV.scroll = Math.max(0, Math.min(LV.maxScroll, (LV.communityTop || 0) - 46));
        }
      } catch (err) {
        LV.status = 'Search failed: ' + (err && err.message ? err.message : err);
      }
      LV.searching = false;
    },

    async fetchJSONTimeout(url, ms) {
      const ctrl = new AbortController();
      const to = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, ms || 8000);
      try {
        const r = await fetch(url, { signal: ctrl.signal, headers: { 'Accept': 'application/json' } });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const t = await r.text();
        try { return JSON.parse(t); } catch (e) { throw new Error('bad json'); }
      } finally { clearTimeout(to); }
    },

    layoutLevels() {
      const cv = $('levels-cv');
      if (!cv) return;
      const W = Math.max(1, window.innerWidth), H = Math.max(1, window.innerHeight);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      LV.cv = cv; LV.ctx = cv.getContext('2d');
      LV.dpr = dpr; LV.pxW = W; LV.pxH = H;
      const head = $('levels-head');
      const hr = head ? head.getBoundingClientRect() : null;
      LV.headerPx = Math.max(44, Math.min(120, (hr && hr.height ? hr.height : 56) + 8));
      const aspect = W / H;
      if (aspect >= 1.45) { LV.H = 320; LV.scale = H / 320; LV.W = W / LV.scale; }
      else { LV.W = 560; LV.scale = W / 560; LV.H = H / LV.scale; }
      LV.t = 0;
    },

    buildLevelItems() {
      const two = LV.W >= 560;
      const colW = two ? Math.min(248, (LV.W - 56) / 2) : Math.min(340, LV.W - 30);
      const centers = two ? [LV.W / 2 - colW / 2 - 7, LV.W / 2 + colW / 2 + 7] : [LV.W / 2];
      const items = [];
      let y = 0;
      const section = (label) => {
        items.push({ kind: 'section', label: label, y: y, h: 30, w: LV.W });
        y += 32;
      };
      const card = (L) => {
        items.push({
          kind: 'official', id: L[0], name: L[1], diff: L[2], stars: L[3], song: L[4], artist: L[5], dcode: L[6],
          clickable: true, key: 'off:' + L[0], y: y, h: 58, w: colW, x: centers[0],
        });
      };
      const addCards = (list) => {
        let col = 0;
        for (const L of list) {
          if (col === 0) { if (two) items.push({ spacer: 1, y: y, h: 0 }); }
          const idx = items.length - 1;
          // place card using current row y
          items.push({
            kind: 'official', id: L[0], name: L[1], diff: L[2], stars: L[3], song: L[4], artist: L[5], dcode: L[6],
            clickable: true, key: 'off:' + L[0], y: y, h: 58, w: colW, x: centers[col],
          });
          col++;
          if (!two || col >= 2) { col = 0; y += 66; }
        }
        if (two && col !== 0) { col = 0; y += 66; }
      };
      section('MAIN LEVELS');
      addCards(LEVELS);
      y += 6;
      section('BONUS LEVELS');
      addCards(BONUS);
      y += 6;
      LV.communityTop = y;
      if (LV.searched) {
        section('COMMUNITY RESULTS');
        if (LV.community.length) {
          let col = 0;
          for (const r of LV.community) {
            items.push({
              kind: 'community', meta: r, id: r.id, name: r.name, diff: r.difficulty || 'Normal',
              stars: r.stars || 0, author: r.author || '', dcode: diffCodeFromName(r.difficulty),
              clickable: true, key: 'com:' + r.id, y: y, h: 58, w: colW, x: centers[col],
            });
            col++;
            if (!two || col >= 2) { col = 0; y += 66; }
          }
          if (two && col !== 0) y += 66;
        } else {
          items.push({ kind: 'status', text: LV.searching ? 'Searching...' : LV.status, y: y, h: 34, w: LV.W });
          y += 40;
        }
      } else if (LV.status) {
        items.push({ kind: 'status', text: LV.status, y: y, h: 30, w: LV.W });
        y += 36;
      }
      LV.items = items;
      LV.contentH = y;
      const viewH = LV.H - LV.headerPx / LV.scale - 40;
      LV.maxScroll = Math.max(0, LV.contentH - viewH + 24);
      LV.scroll = Math.min(LV.scroll, LV.maxScroll);
    },

    drawLevels(now) {
      if (this.screen !== 'levels' || !LV.ctx || !this.atlas) return;
      const dt = LV.last ? Math.min(0.05, Math.max(0, (now - LV.last) / 1000)) : 0.016;
      LV.last = now; LV.t += dt;
      this.buildLevelItems();
      const ctx = LV.ctx, s = LV.scale, W = LV.W, H = LV.H, atlas = this.atlas;
      ctx.setTransform(LV.dpr, 0, 0, LV.dpr, 0, 0);
      ctx.clearRect(0, 0, LV.pxW, LV.pxH);
      drawScreenBG(ctx, W, H, s, LV.t, GROUND_TOP);
      const X = (x) => x * s, Y = (y) => (H - y) * s;
      const topD = LV.headerPx / s;
      const viewTop = H - topD;
      const viewBottom = GROUND_TOP + 4;
      const viewH = viewTop - viewBottom;

      ctx.save();
      ctx.beginPath(); ctx.rect(0, Y(viewTop), LV.pxW, (viewTop - viewBottom) * s); ctx.clip();

      for (const it of LV.items) {
        const cy = viewTop - (it.y - LV.scroll + it.h / 2);
        if (cy + it.h / 2 < viewBottom - 10 || cy - it.h / 2 > viewTop + 10) continue;
        if (it.kind === 'section') {
          const t = textInfo(it.label, 'goldFont', 17);
          drawTextAt(ctx, it.label, X(W / 2 - t.w / 2), Y(cy + t.h / 2), 'goldFont', 17, { alpha: 0.96 });
          continue;
        }
        if (it.kind === 'status') {
          const txt = fitText(it.text, W - 40, 'bigFont', 11);
          const t = textInfo(txt, 'bigFont', 11);
          drawTextAt(ctx, txt, X(W / 2 - t.w / 2), Y(cy + t.h / 2), 'bigFont', 11, { alpha: 0.92 });
          continue;
        }
        if (it.spacer) continue;
        const cw = it.w, ch = it.h;
        const x0 = X(it.x - cw / 2), y0 = Y(cy + ch / 2);
        const pw = cw * s, ph = ch * s;
        const isHover = LV.hover === it.key, isPress = LV.press === it.key;
        const rec = it.kind === 'official' ? Stats.get(it.id) : null;
        const done = rec && rec.best >= 100;
        const k = isPress ? 0.97 : (isHover ? 1.025 : 1);
        ctx.save();
        ctx.translate(x0 + pw / 2, y0 + ph / 2);
        ctx.scale(k, k);
        ctx.translate(-(x0 + pw / 2), -(y0 + ph / 2));
        // shadow
        ctx.fillStyle = 'rgba(0,0,20,0.45)';
        roundRect(ctx, x0 + 1.5 * s, y0 + 3 * s, pw, ph, 10 * s); ctx.fill();
        // card body
        const g = ctx.createLinearGradient(0, y0, 0, y0 + ph);
        if (it.kind === 'community') { g.addColorStop(0, '#1d63e8'); g.addColorStop(1, '#0c2f8a'); }
        else if (done) { g.addColorStop(0, '#1fa53c'); g.addColorStop(1, '#0b5c22'); }
        else { g.addColorStop(0, '#2a6bff'); g.addColorStop(1, '#0e319f'); }
        ctx.fillStyle = g;
        roundRect(ctx, x0, y0, pw, ph, 10 * s); ctx.fill();
        ctx.lineWidth = Math.max(1.5, (isHover ? 2.6 : 2) * s);
        ctx.strokeStyle = isHover ? '#ffd84a' : '#ffffff';
        roundRect(ctx, x0, y0, pw, ph, 10 * s); ctx.stroke();
        // difficulty icon
        const iconS = Math.min(ph - 8 * s, 44 * s);
        const dn = 'difficulty_0' + (it.dcode | 0) + '_btn_001.png';
        if (atlas.frames[dn]) atlas.draw2d(ctx, dn, x0 + 5 * s, y0 + (ph - iconS) / 2, iconS, iconS);
        // text block
        const tx = x0 + 5 * s + iconS + 4 * s;
        const availW = pw - (tx - x0) - 8 * s;
        const nm = fitText(it.name, availW - 66 * s, 'bigFont', 12);
        drawTextAt(ctx, nm, tx, y0 + 5 * s, 'bigFont', 12, { scale: s, alpha: 1 });
        // stars / difficulty line
        let sx = tx;
        const stTxt = it.stars > 0 ? String(it.stars) : '';
        drawTextAt(ctx, fitText((it.kind === 'community' ? (it.author || '') : it.artist) || '', availW - 40 * s, 'goldFont', 8), tx, y0 + 26 * s, 'goldFont', 8, { scale: s, alpha: 0.95 });
        if (stTxt) {
          const tw = measureText(stTxt, 'goldFont', 9) * s;
          drawTextAt(ctx, stTxt, x0 + pw - 8 * s - tw, y0 + 5 * s, 'goldFont', 9, { scale: s, alpha: 1 });
        }
        // progress bar (official) or difficulty name (community)
        const barX = tx, barY = y0 + ph - 13 * s, barW = availW, barH = 6 * s;
        if (rec) {
          const best = Math.max(0, Math.min(100, rec.best || 0));
          ctx.fillStyle = 'rgba(0,10,50,0.65)';
          roundRect(ctx, barX, barY, barW, barH, 3 * s); ctx.fill();
          if (best > 0) {
            ctx.fillStyle = done ? '#7dff4a' : '#ffd84a';
            roundRect(ctx, barX, barY, Math.max(barH, barW * best / 100), barH, 3 * s); ctx.fill();
          }
          const ptxt = done ? 'COMPLETE 100%' : ('Best: ' + best + '%');
          drawTextAt(ctx, ptxt, barX, barY - 11 * s, 'goldFont', 8, { scale: s, alpha: 0.98 });
        } else {
          drawTextAt(ctx, fitText(it.diff || 'Normal', availW, 'goldFont', 8), tx, y0 + ph - 15 * s, 'goldFont', 8, { scale: s, alpha: 0.95 });
        }
        ctx.restore();
      }
      ctx.restore();

      // top fade strip under DOM header
      const fade = ctx.createLinearGradient(0, 0, 0, LV.headerPx + 14 * s);
      fade.addColorStop(0, 'rgba(5,22,90,0.95)');
      fade.addColorStop(0.8, 'rgba(8,40,140,0.75)');
      fade.addColorStop(1, 'rgba(8,40,140,0)');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, LV.pxW, LV.headerPx + 14 * s);

      // scrollbar
      if (LV.maxScroll > 0) {
        const trackX = (W - 7) * s, trackY = (topD + 4) * s, trackH = viewH * s;
        ctx.fillStyle = 'rgba(0,10,50,0.45)';
        roundRect(ctx, trackX, trackY, 4 * s, trackH, 2 * s); ctx.fill();
        const th = Math.max(24 * s, trackH * (viewH / (LV.contentH || 1)));
        const ty = trackY + (trackH - th) * (LV.scroll / (LV.maxScroll || 1));
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        roundRect(ctx, trackX, ty, 4 * s, th, 2 * s); ctx.fill();
      }
    },

    tickLevels(now) {
      if (this.screen !== 'levels') return;
      const lv = $('levels');
      if (!lv || lv.classList.contains('hidden')) return;
      this.drawLevels(now);
    },

    // ---------------- Icon Kit wiring + logic ----------------
    wireGarage() {
      $('garage-back').addEventListener('click', () => {
        GDR.Audio.sfx('back');
        this.showScreen('menu');
      });
      $('garage-prev').addEventListener('click', () => {
        GDR.Audio.sfx('click');
        if (GARAGE.page > 0) { GARAGE.page--; this.renderGarageGrid(); }
      });
      $('garage-next').addEventListener('click', () => {
        GDR.Audio.sfx('click');
        const c = iconCat(GARAGE.cat);
        const pages = Math.ceil((c.max - c.min + 1) / GARAGE.perPage);
        if (GARAGE.page < pages - 1) { GARAGE.page++; this.renderGarageGrid(); }
      });
    },

    loadIconSel() {
      if (Object.keys(GARAGE.sel).length) return GARAGE.sel;
      let d = {};
      try { d = JSON.parse(localStorage.getItem('gd_web_icons_v1') || '{}') || {}; } catch (e) {}
      const sel = {};
      for (const c of ICON_CATS) {
        let n = parseInt(d[c.key], 10);
        if (!isFinite(n) || n < c.min || n > c.max) n = c.min === 0 && c.key === 'cube' ? 1 : Math.max(1, c.min);
        if (c.key === 'cube' && !isFinite(n)) n = 1;
        sel[c.key] = Math.max(c.min, Math.min(c.max, n));
      }
      // legacy object format {cube:{idx}} just in case
      GARAGE.sel = sel;
      return sel;
    },

    saveIconSel() {
      try { localStorage.setItem('gd_web_icons_v1', JSON.stringify(GARAGE.sel)); } catch (e) {}
    },

    getIconSel() { return Object.assign({}, this.loadIconSel()); },

    openGarage() {
      GDR.Audio.sfx('click');
      this.loadIconSel();
      GARAGE.open = true;
      this.showScreen('garage');
    },

    renderGarageTabs() {
      const box = $('garage-tabs');
      box.innerHTML = '';
      for (const c of ICON_CATS) {
        const b = document.createElement('button');
        b.className = 'gtab' + (GARAGE.cat === c.key ? ' on' : '');
        b.textContent = c.label;
        b.addEventListener('click', () => {
          if (GARAGE.cat === c.key) return;
          GDR.Audio.sfx('click');
          GARAGE.cat = c.key;
          GARAGE.page = 0;
          this.renderGarageTabs();
          this.renderGarageGrid();
        });
        box.appendChild(b);
      }
    },

    async ensureIconSheet(sheet) {
      if (GARAGE.sheets[sheet]) return;
      if (GARAGE.loading[sheet]) { await GARAGE.loading[sheet]; return; }
      const p = (async () => {
        try { await GDR.loadIconSheet(this.atlas, sheet); } catch (e) { console.warn('icon sheet', sheet, e); }
        GARAGE.sheets[sheet] = true;
      })();
      GARAGE.loading[sheet] = p;
      await p;
    },

    async renderGarageGrid() {
      this.loadIconSel();
      const c = iconCat(GARAGE.cat);
      const total = c.max - c.min + 1;
      const pages = Math.max(1, Math.ceil(total / GARAGE.perPage));
      GARAGE.page = Math.max(0, Math.min(pages - 1, GARAGE.page));
      $('garage-page').textContent = (GARAGE.page + 1) + ' / ' + pages;
      const start = c.min + GARAGE.page * GARAGE.perPage;
      const end = Math.min(c.max, start + GARAGE.perPage - 1);
      const grid = $('garage-grid');
      grid.innerHTML = '';
      const token = ++GARAGE.token;
      GARAGE.cells = [];
      for (let n = start; n <= end; n++) {
        const cell = document.createElement('div');
        cell.className = 'gcell' + (GARAGE.sel[c.key] === n ? ' sel' : '');
        cell.dataset.n = String(n);
        const cv = document.createElement('canvas');
        cv.width = 112; cv.height = 112;
        cv.style.width = '56px'; cv.style.height = '56px';
        const sp = document.createElement('span');
        sp.textContent = '#' + n;
        cell.appendChild(cv); cell.appendChild(sp);
        cell.addEventListener('click', () => {
          GDR.Audio.sfx('click');
          GARAGE.sel[c.key] = n;
          this.saveIconSel();
          if (GDR.App && GDR.App.applyIcons) GDR.App.applyIcons();
          this.renderGarageGrid();
        });
        grid.appendChild(cell);
        GARAGE.cells.push({ n: n, cv: cv, cell: cell, frame: c.frame(n), sheet: c.prefix + '_' + pad2(n) });
      }
      // load sheets for this page (concurrency 4)
      let idx = 0;
      const worker = async () => {
        while (idx < GARAGE.cells.length) {
          const item = GARAGE.cells[idx++];
          await this.ensureIconSheet(item.sheet);
          if (token !== GARAGE.token) return;
          this.paintIconCell(item);
        }
      };
      const ws = [];
      for (let i = 0; i < Math.min(4, GARAGE.cells.length); i++) ws.push(worker());
      await Promise.all(ws);
    },

    paintIconCell(item) {
      const fr = this.atlas.frames[item.frame];
      const ctx = item.cv.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, item.cv.width, item.cv.height);
      if (!fr) {
        ctx.fillStyle = '#ffffff40';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('?', 56, 66);
        return;
      }
      const IS = 2;
      ctx.setTransform(IS, 0, 0, IS, 0, 0);
      this.atlas.draw2d(ctx, item.frame, 4, 4, 48, 48);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    },

    // ---------------- Level Editor wiring + logic ----------------
    wireEditor() {
      $('editor-back').addEventListener('click', () => {
        GDR.Audio.sfx('back');
        this.editorSave();
        this.showScreen('menu');
      });
      $('ed-play').addEventListener('click', () => {
        GDR.Audio.sfx('click');
        this.editorPlaytest();
      });
      const setTool = (t) => {
        ED.tool = t;
        for (const [id, name] of [['ed-place', 'place'], ['ed-erase', 'erase'], ['ed-pan', 'pan']]) {
          $(id).classList.toggle('on', name === t);
        }
      };
      $('ed-place').addEventListener('click', () => { GDR.Audio.sfx('click'); setTool('place'); });
      $('ed-erase').addEventListener('click', () => { GDR.Audio.sfx('click'); setTool('erase'); });
      $('ed-pan').addEventListener('click', () => { GDR.Audio.sfx('click'); setTool('pan'); });
      $('ed-clear').addEventListener('click', () => {
        GDR.Audio.sfx('back');
        ED.objects = [];
        this.editorSave();
      });
      ED.setTool = setTool;
      const cv = $('editor-cv');
      const toWorld = (e) => {
        const r = cv.getBoundingClientRect();
        const px = (e.clientX - r.left) * (ED.pxW / Math.max(1, r.width));
        const py = (e.clientY - r.top) * (ED.pxH / Math.max(1, r.height));
        return { x: px / ED.scale - ED.camX, y: (ED.H - py / ED.scale) - ED.camY };
      };
      const cellKey = (gx, gy) => gx + ',' + gy;
      cv.addEventListener('contextmenu', (e) => e.preventDefault());
      cv.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        GDR.Audio.unlock();
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
        const w = toWorld(e);
        const pan = ED.tool === 'pan' || e.button === 1 || e.button === 2;
        if (pan) {
          ED.dragging = true; ED.dragMoved = false; ED.ctrlPan = true;
          ED.lastX = e.clientX; ED.lastY = e.clientY;
          return;
        }
        if (ED.tool === 'erase') {
          this.editorEraseAt(w);
          return;
        }
        this.editorPlaceAt(w);
      }, { passive: false });
      cv.addEventListener('pointermove', (e) => {
        if (!ED.dragging) return;
        const r = cv.getBoundingClientRect();
        const dx = (e.clientX - ED.lastX) * (ED.pxW / Math.max(1, r.width)) / ED.scale;
        const dy = (e.clientY - ED.lastY) * (ED.pxH / Math.max(1, r.height)) / ED.scale;
        ED.camX -= dx; ED.camY += dy;
        ED.lastX = e.clientX; ED.lastY = e.clientY;
      });
      const endDrag = () => { if (ED.dragging) this.editorSave(); ED.dragging = false; ED.ctrlPan = false; };
      cv.addEventListener('pointerup', endDrag);
      cv.addEventListener('pointercancel', endDrag);
      cv.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (e.shiftKey) ED.camY = Math.max(-200, Math.min(1200, ED.camY + (e.deltaY || 0) * 0.4));
        else ED.camX = Math.max(-300, Math.min(200000, ED.camX + (e.deltaY || 0) * 0.4));
      }, { passive: false });
      window.addEventListener('keydown', (e) => {
        if (this.screen !== 'editor') return;
        const tg = e.target;
        if (tg && tg.tagName && /INPUT|TEXTAREA/.test(tg.tagName)) return;
        const step = e.shiftKey ? 150 : 45;
        if (e.code === 'ArrowLeft') { ED.camX -= step; e.preventDefault(); }
        else if (e.code === 'ArrowRight') { ED.camX += step; e.preventDefault(); }
        else if (e.code === 'ArrowUp') { ED.camY += step; e.preventDefault(); }
        else if (e.code === 'ArrowDown') { ED.camY -= step; e.preventDefault(); }
        else if (e.code === 'KeyE') ED.setTool('erase');
        else if (e.code === 'KeyB') ED.setTool('place');
        else if (e.code === 'KeyH') ED.setTool('pan');
      });
    },

    loadEditor() {
      try {
        const d = JSON.parse(localStorage.getItem(ED_KEY) || '{}') || {};
        ED.objects = Array.isArray(d.objects) ? d.objects.filter((o) => o && isFinite(o.i) && isFinite(o.x) && isFinite(o.y)) : [];
        if (isFinite(d.camX)) ED.camX = d.camX;
        if (isFinite(d.camY)) ED.camY = d.camY;
        if (isFinite(d.sel)) ED.sel = d.sel;
      } catch (e) {}
    },

    editorSave() {
      try { localStorage.setItem(ED_KEY, JSON.stringify({ objects: ED.objects, camX: ED.camX, camY: ED.camY, sel: ED.sel })); } catch (e) {}
    },

    openEditor() {
      GDR.Audio.sfx('click');
      this.loadEditor();
      this.showScreen('editor');
    },

    buildEditorPalette() {
      const box = $('editor-palette');
      box.innerHTML = '';
      ED.palette = [];
      const idf = (GDR.App && GDR.App.game && GDR.App.game.idFrames) || {};
      const wanted = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 39, 40, 83, 103, 211, 36, 35, 84, 141, 1333, 1704, 12, 13, 47, 111, 660, 745, 1331, 1933, 99, 101, 200, 201, 202];
      const seen = {};
      for (const id of wanted) {
        if (!isFinite(id) || seen[id]) continue;
        const fr = idf[String(id)];
        if (!fr || !this.atlas.frames[fr]) continue;
        seen[id] = 1;
        const b = document.createElement('button');
        b.className = 'epal' + (ED.sel === id ? ' sel' : '');
        b.title = 'Object ' + id + ' \u2014 ' + fr;
        const cv = document.createElement('canvas');
        cv.width = 68; cv.height = 68;
        const c2 = cv.getContext('2d');
        c2.setTransform(2, 0, 0, 2, 0, 0);
        this.atlas.draw2d(c2, fr, 2, 2, 30, 30);
        b.appendChild(cv);
        b.addEventListener('click', () => {
          GDR.Audio.sfx('click');
          ED.sel = id;
          this.editorSave();
          if (ED.tool === 'erase') ED.setTool('place');
          this.buildEditorPalette();
        });
        box.appendChild(b);
        ED.palette.push({ id: id, frame: fr });
      }
    },

    editorPlaceAt(w) {
      const idf = (GDR.App && GDR.App.game && GDR.App.game.idFrames) || {};
      const fr = idf[String(ED.sel)];
      if (!fr) return;
      const gx = Math.floor(w.x / 30), gy = Math.floor(w.y / 30);
      const x = gx * 30 + 15, y = gy * 30 + 15;
      const key = gx + ',' + gy;
      for (const o of ED.objects) {
        if (Math.abs(o.x - x) < 1 && Math.abs(o.y - y) < 1) { o.i = ED.sel; this.editorSave(); return; }
      }
      ED.objects.push({ i: ED.sel, x: x, y: y });
      if (ED.objects.length > 2000) ED.objects.splice(0, ED.objects.length - 2000);
      this.editorSave();
    },

    editorEraseAt(w) {
      const gx = Math.floor(w.x / 30), gy = Math.floor(w.y / 30);
      const cx = gx * 30 + 15, cy = gy * 30 + 15;
      let best = -1, bd = 1e9;
      for (let i = 0; i < ED.objects.length; i++) {
        const o = ED.objects[i];
        const d = Math.abs(o.x - cx) + Math.abs(o.y - cy);
        if (d < bd) { bd = d; best = i; }
      }
      if (best >= 0 && bd <= 44) {
        const o = ED.objects[best];
        // verify click is near that object in world coords
        if (Math.abs(o.x - w.x) <= 16 && Math.abs(o.y - w.y) <= 16) {
          ED.objects.splice(best, 1);
          this.editorSave();
        }
      }
    },

    editorPlaytest() {
      const idf = (GDR.App && GDR.App.game && GDR.App.game.idFrames) || {};
      let maxx = 600;
      for (const o of ED.objects) if (o.x + 30 > maxx) maxx = o.x + 30;
      const meta = {
        id: 'custom', name: 'Editor Level', difficulty: 'Normal', stars: 0, song: null, artist: '',
        header: {}, startX: 0, endX: Math.round(maxx + 210),
        objects: ED.objects.map((o) => ({ i: o.i, x: o.x, y: o.y })),
      };
      if (!meta.objects.length) {
        this.showInfo('LEVEL EDITOR', 'Place some objects first, then press <b>PLAYTEST</b>!');
        return;
      }
      GDR.App.startLevel(meta);
    },

    layoutEditor() {
      const cv = $('editor-cv');
      if (!cv) return;
      const W = Math.max(1, cv.clientWidth || window.innerWidth), H = Math.max(1, cv.clientHeight || window.innerHeight * 0.6);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ED.cv = cv; ED.ctx = cv.getContext('2d');
      ED.dpr = dpr; ED.pxW = W; ED.pxH = H;
      ED.H = 320;
      ED.scale = H / 320;
      ED.W = W / ED.scale;
      ED.last = 0;
    },

    drawEditor(now) {
      if (this.screen !== 'editor' || !ED.ctx || !this.atlas) return;
      const dt = ED.last ? Math.min(0.05, Math.max(0, (now - ED.last) / 1000)) : 0.016;
      ED.last = now; ED.t += dt;
      const ctx = ED.ctx, s = ED.scale, W = ED.W, H = ED.H, atlas = this.atlas;
      const idf = (GDR.App && GDR.App.game && GDR.App.game.idFrames) || {};
      ctx.setTransform(ED.dpr, 0, 0, ED.dpr, 0, 0);
      // background
      const g = ctx.createLinearGradient(0, 0, 0, ED.pxH);
      g.addColorStop(0, '#143a96'); g.addColorStop(1, '#0a1b4d');
      ctx.fillStyle = g; ctx.fillRect(0, 0, ED.pxW, ED.pxH);
      const X = (wx) => (wx + ED.camX) * s;
      const Y = (wy) => (ED.H - (wy + ED.camY)) * s;
      // grid
      ctx.strokeStyle = 'rgba(160,205,255,0.16)';
      ctx.lineWidth = 1;
      const x0 = Math.floor((0 / s - ED.camX) / 30) * 30, x1 = x0 + Math.ceil(W / 30 + 2) * 30;
      for (let x = Math.floor(ED.camX / 30) * 30; x < ED.camX + W + 30; x += 30) {
        const px = Math.round(X(x)) + 0.5;
        ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, ED.pxH); ctx.stroke();
      }
      for (let y = Math.floor(ED.camY / 30) * 30; y < ED.camY + H + 30; y += 30) {
        const py = Math.round(Y(y)) + 0.5;
        ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(ED.pxW, py); ctx.stroke();
      }
      // ground line y=0
      ctx.strokeStyle = 'rgba(140,255,170,0.9)';
      ctx.lineWidth = Math.max(1.5, 2 * s);
      ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(ED.pxW, Y(0)); ctx.stroke();
      // objects (cull to view)
      for (const o of ED.objects) {
        const fr = idf[String(o.i)];
        if (!fr || !atlas.frames[fr]) continue;
        const cx = X(o.x), cy = Y(o.y);
        const sz = 30 * s;
        if (cx < -sz || cx > ED.pxW + sz || cy < -sz || cy > ED.pxH + sz) continue;
        atlas.draw2d(ctx, fr, cx - sz / 2, cy - sz / 2, sz, sz);
      }
      // cursor preview cell
      if (ED.tool === 'place') {
        const fr = idf[String(ED.sel)];
        if (fr && atlas.frames[fr]) {
          // draw faint ghost at last pointer? omitted; draw hole indicator at camera center top-left
        }
      }
      // start marker (x=0)
      ctx.fillStyle = '#ffd84a';
      ctx.beginPath();
      const sx = X(0), sy = Y(30);
      ctx.moveTo(sx, sy - 8 * s); ctx.lineTo(sx + 8 * s, sy); ctx.lineTo(sx, sy + 8 * s); ctx.closePath(); ctx.fill();
      // info overlay
      const info = 'Objects: ' + ED.objects.length + '   Tool: ' + ED.tool.toUpperCase() + '   Object #' + ED.sel;
      drawTextAt(ctx, info, 10 * s, 8 * s, 'goldFont', 10, { scale: s, alpha: 0.95 });
    },

    tickEditor(now) {
      if (this.screen !== 'editor') return;
      const ed = $('editor');
      if (!ed || ed.classList.contains('hidden')) return;
      this.drawEditor(now);
    },

    menuAction(id) {
      const A = GDR.Audio;
      if (id !== 'credits') A.sfx('click');
      switch (id) {
        case 'play':
          this.showScreen('levels');
          break;
        case 'credits':
          A.sfx('click');
          this.openCredits(true);
          break;
        case 'ng':
        case 'moregames':
          this.openCredits(true);
          break;
        case 'garage':
          this.openGarage();
          break;
        case 'create':
          this.openEditor();
          break;
        case 'ach':
          this.showInfo('ACHIEVEMENTS', this.statsHTML());
          break;
        case 'stats':
          this.showInfo('STATS', this.statsHTML());
          break;
        case 'options':
          this.showInfo('OPTIONS', this.optionsHTML());
          break;
        case 'profile':
          this.showInfo('PROFILE', '<b>Anklebiter</b> (web port developer)<br><br>' + this.statsHTML());
          break;
        case 'daily':
          this.showInfo('DAILY REWARD', 'The Daily Chest needs online services and is not available in this offline web port.<br>Come back and play some levels instead!');
          break;
      }
    },

    statsHTML() {
      let done = 0, coins = 0, attempts = 0;
      for (const L of ALL) {
        const rec = Stats.get(L[0]);
        if (rec.best >= 100) done++;
        coins += ((rec.coins & 1) ? 1 : 0) + ((rec.coins & 2) ? 1 : 0) + ((rec.coins & 4) ? 1 : 0);
        attempts += rec.attempts || 0;
      }
      return 'Levels completed: <b>' + done + ' / ' + ALL.length + '</b><br>' +
        'Secret coins collected: <b>' + coins + '</b><br>' +
        'Total attempts: <b>' + attempts + '</b>';
    },

    optionsHTML() {
      if (MENU.mobile) {
        return '<b>Controls (mobile)</b><br>Tap or hold anywhere to jump / fly / hold.<br>Tap the pause button in-game to pause.';
      }
      return '<b>Controls (PC)</b><br><b>Space / Up / W / Left Click</b> \u2014 jump, fly, hold<br><b>R</b> \u2014 restart level<br><b>Esc / P</b> \u2014 pause';
    },

    showInfo(title, html) {
      const old = $('info-title');
      const cv = GDR.Fonts.draw(title, { font: 'goldFont', size: 32 });
      cv.id = 'info-title';
      cv.style.maxWidth = '80vw';
      old.replaceWith(cv);
      $('info-body').innerHTML = html;
      $('info').classList.remove('hidden');
    },

    // ---------------- menu layout / draw ----------------
    layoutMenu() {
      const cv = $('menu-cv');
      if (!cv) return;
      const W = Math.max(1, window.innerWidth), H = Math.max(1, window.innerHeight);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px';
      cv.style.height = H + 'px';
      MENU.cv = cv;
      MENU.ctx = cv.getContext('2d');
      MENU.dpr = dpr;
      MENU.pxW = W;
      MENU.pxH = H;
      const aspect = W / H;
      if (aspect >= 1.45) {
        MENU.designH = 320;
        MENU.scale = H / 320;
        MENU.designW = W / MENU.scale;
      } else {
        MENU.designW = 560;
        MENU.scale = W / 560;
        MENU.designH = H / MENU.scale;
      }
      MENU.mobile = !!((window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || aspect < 1.45);
      MENU.last = 0;
    },

    menuText(key, text, opts) {
      let t = MENU.texts[key];
      if (!t) {
        const cv = GDR.Fonts.draw(text, opts);
        const cssW = parseFloat(cv.style.width) || cv.width / 2;
        const cssH = parseFloat(cv.style.height) || cv.height / 2;
        t = MENU.texts[key] = { cv, w: cssW, h: cssH };
      }
      return t;
    },

    updateCube(dt) {
      const c = MENU.cube;
      c.x += dt * 112;
      if (c.x > MENU.designW + 44) c.x = -44;
      if (c.y <= GROUND_TOP + 0.001 && c.vy === 0) {
        if (MENU.t >= c.next) {
          c.vy = 330;
          c.next = MENU.t + 1.0 + Math.random() * 1.4;
        }
      }
      if (c.vy !== 0 || c.y > GROUND_TOP) {
        c.y += c.vy * dt;
        c.vy -= 900 * dt;
        if (c.y <= GROUND_TOP) { c.y = GROUND_TOP; c.vy = 0; }
      }
    },

    drawMenuBG(ctx, t) {
      const s = MENU.scale, W = MENU.pxW, H = MENU.pxH;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0a2ea9');
      g.addColorStop(0.55, '#1357e6');
      g.addColorStop(1, '#2aa9ff');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // soft pulsing glow (MenuGameLayer color pulsing)
      const glow = ctx.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.45, Math.max(W, H) * 0.62);
      const a = 0.22 + 0.08 * Math.sin(t * 1.4);
      glow.addColorStop(0, 'rgba(120,205,255,' + a.toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(0,40,160,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // subtle scrolling blue grid
      ctx.save();
      ctx.globalAlpha = 0.055;
      ctx.strokeStyle = '#c8f2ff';
      ctx.lineWidth = Math.max(1, 1.1 * s);
      const spX = 84 * s;
      const offX = (t * 20 * s) % spX;
      for (let x = -offX; x < W + spX; x += spX) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      const spY = 64 * s;
      const offY = (t * 11 * s) % spY;
      for (let y = offY; y < H + spY; y += spY) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      ctx.restore();

      // ground
      const gy = (MENU.designH - GROUND_TOP) * s;
      const gg = ctx.createLinearGradient(0, gy, 0, H);
      gg.addColorStop(0, '#0f46cf');
      gg.addColorStop(1, '#04175f');
      ctx.fillStyle = gg;
      ctx.fillRect(0, gy, W, H - gy);

      // moving stripes inside the ground
      ctx.save();
      ctx.beginPath(); ctx.rect(0, gy, W, H - gy); ctx.clip();
      ctx.strokeStyle = 'rgba(130,215,255,0.10)';
      ctx.lineWidth = Math.max(2, 9 * s);
      const step = 46 * s;
      const off = (t * 26 * s) % step;
      for (let x = -H - step + off; x < W + step; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, H);
        ctx.lineTo(x + (H - gy), gy);
        ctx.stroke();
      }
      ctx.restore();

      // ground top line
      const lw = Math.max(1.5, 2.6 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(0, gy - lw * 1.9, W, lw);
      ctx.fillStyle = 'rgba(175,235,255,0.95)';
      ctx.fillRect(0, gy - lw * 0.9, W, lw);
    },

    drawMenu(now) {
      if (!MENU.ctx || !this.atlas) return;
      const dt = MENU.last ? Math.min(0.05, Math.max(0, (now - MENU.last) / 1000)) : 0.016;
      MENU.last = now;
      MENU.t += dt;

      this.updateCube(dt);
      const ctx = MENU.ctx, s = MENU.scale, W = MENU.designW, H = MENU.designH;
      const atlas = this.atlas;
      ctx.setTransform(MENU.dpr, 0, 0, MENU.dpr, 0, 0);
      ctx.clearRect(0, 0, MENU.pxW, MENU.pxH);
      this.drawMenuBG(ctx, MENU.t);

      const X = (x) => x * s;
      const Y = (y) => (H - y) * s;
      const spr = (name, x, y, w, h, mul) => {
        const fr = atlas.frames[name];
        if (!fr) return;
        const k = mul || 1;
        const dw = w * k * s, dh = h * k * s;
        atlas.draw2d(ctx, name, X(x) - dw / 2, Y(y) - dh / 2, dw, dh);
      };
      const drawText = (t, x, y, mul, alpha) => {
        const k = mul || 1;
        const dw = t.w * s * k, dh = t.h * s * k;
        if (alpha != null) ctx.globalAlpha = alpha;
        ctx.drawImage(t.cv, X(x) - dw / 2, Y(y) - dh / 2, dw, dh);
        if (alpha != null) ctx.globalAlpha = 1;
      };

      const cx = W / 2, cy = H / 2 + 10;

      // background runner cube (MenuGameLayer)
      const c = MENU.cube;
      spr('player_01_001.png', c.x, c.y + 15, 30, 30, 1);

      // geometry + buttons
      const regions = [];
      const add = (id, x, y, w, h) => { regions.push({ id, x, y, w, h }); };
      const mul = (id) => {
        let k = 1;
        if (MENU.hover === id) k *= 1.07;
        if (MENU.pressed === id) k *= 0.93;
        return k;
      };

      // logo (GJ_logo_001 at (w/2, top-50), 427x50)
      const lw = Math.min(427, W - 52);
      spr('GJ_logo_001.png', cx, H - 50, lw, lw * 50 / 427, 1);

      // main 3 buttons
      const btn = (id, frame, x, y, w, h) => {
        add(id, x, y, w, h);
        spr(frame, x, y, w, h, mul(id));
      };
      btn('garage', 'GJ_garageBtn_001.png', cx - 110, cy, 68, 68);
      btn('play', 'GJ_playBtn_001.png', cx, cy, 106, 106);
      btn('create', 'GJ_creatorBtn_001.png', cx + 110, cy, 68, 68);

      // labels under garage / create (GJ_chrSel / GJ_lvlEdit, y = button - 50)
      spr('GJ_chrSel_001.png', cx - 110, cy - 56, 84, 40, 1);
      spr('GJ_lvlEdit_001.png', cx + 110, cy - 56, 58, 39, 1);

      // bottom row (CCMenu at (w/2, bottom+45), padding 5)
      const bx = [cx - 84, cx - 28, cx + 28, cx + 84];
      btn('ach', 'GJ_achBtn_001.png', bx[0], 45, 51, 52);
      btn('options', 'GJ_optionsBtn_001.png', bx[1], 45, 51, 52);
      btn('stats', 'GJ_statsBtn_001.png', bx[2], 45, 51, 52);
      btn('ng', 'GJ_ngBtn_001.png', bx[3], 45, 51, 52);

      // profile button at (45,105) + "View Profile" sprite
      btn('profile', 'GJ_profileButton_001.png', 45, 105, 55, 56);
      add('profile', 45 + 68, 103, 84, 24);
      spr('GJ_viewProfileTxt_001.png', 45 + 68, 103, 84, 21, MENU.hover === 'profile' || MENU.pressed === 'profile' ? 1.04 : 1);

      // daily reward chest at right side
      btn('daily', 'GJ_dailyRewardBtn_001.png', W - 40, H / 2 + 20, 49, 44);

      // more games button bottom-right, scale 0.9
      add('moregames', W - 43, 45, 83 * 0.9, 68 * 0.9);
      spr('GJ_moreGamesBtn_001.png', W - 43, 45, 83 * 0.9, 68 * 0.9, mul('moregames'));

      // bottom-left: RobTop logo
      spr('robtoplogo_small.png', 78, 24, 100 * 0.85, 28 * 0.85, 1);
      // top-right: social icons on desktop (kept clear of logo, buttons and version line)
      if (!MENU.mobile) {
        const socials = ['gj_fbIcon_001.png', 'gj_twIcon_001.png', 'gj_ytIcon_001.png', 'gj_twitchIcon_001.png', 'gj_discordIcon_001.png'];
        for (let i = 0; i < socials.length; i++) {
          const fr = atlas.frames[socials[i]];
          if (fr) spr(socials[i], W - 17 - (socials.length - 1 - i) * 27, H - 13, 23, 23, 1);
        }
      }

      // credit button ("PORT BY ANKLEBITER") centered at the very bottom
      const credit = this.menuText('credit', 'PORT BY ANKLEBITER', { font: 'bigFont', size: 10 });
      add('credits', cx, 10, Math.max(150, credit.w), 22);
      const cm = mul('credits');
      drawText(credit, cx, 9, cm, 0.95);

      const ver = this.menuText('ver', 'Geometry Dash 2.2  \u00b7  v' + VERSION + '  \u00b7  Web Port', { font: 'goldFont', size: 8 });
      drawText(ver, 10 + ver.w / 2, H - 11, 1, 0.78);

      MENU.regions = regions;
    },

    tickMenu(now) {
      if (this.screen !== 'menu') return;
      const m = $('menu');
      if (!m || m.classList.contains('hidden')) return;
      this.drawMenu(now);
    },

    // ---------------- static painters / helpers ----------------
    async preload(atlas) {
      const waits = [];
      const paths = new Set();
      for (const name of PRELOAD_FRAMES) {
        const fr = atlas.frames[name];
        if (!fr) continue;
        const s = atlas.src(fr);
        if (s && !paths.has(s.path)) {
          paths.add(s.path);
          waits.push(new Promise((res) => {
            const e = atlas.img(s.path);
            if (e.ready || e.failed) return res();
            e.cbs.push(() => res());
            setTimeout(res, 4000);
          }));
        }
      }
      await Promise.all(waits);
    },

    paintFrame(cv, name, cssW, cssH, tint) {
      const atlas = this.atlas;
      if (!atlas) return cv;
      const IS = Math.min(2, window.devicePixelRatio || 1);
      cssW = Math.max(1, Math.round(cssW));
      cssH = Math.max(1, Math.round(cssH));
      cv.width = Math.ceil(cssW * IS);
      cv.height = Math.ceil(cssH * IS);
      cv.style.width = cssW + 'px';
      cv.style.height = cssH + 'px';
      const paint = () => {
        const ctx = cv.getContext('2d');
        ctx.setTransform(IS, 0, 0, IS, 0, 0);
        ctx.clearRect(0, 0, cssW, cssH);
        atlas.draw2d(ctx, name, 0, 0, cssW, cssH);
        if (tint) {
          ctx.globalCompositeOperation = 'source-in';
          ctx.fillStyle = tint;
          ctx.fillRect(0, 0, cssW, cssH);
          ctx.globalCompositeOperation = 'source-over';
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      };
      paint();
      const fr = atlas.frames[name];
      if (fr) {
        const s = atlas.src(fr);
        if (s) {
          const e = atlas.img(s.path);
          if (!e.ready && !e.failed) e.cbs.push(paint);
        }
      }
      return cv;
    },

    frameURL(name, cssW, cssH, tint) {
      const cv = document.createElement('canvas');
      this.paintFrame(cv, name, cssW, cssH, tint);
      try { return cv.toDataURL('image/png'); } catch (e) { return ''; }
    },

    el(text, opts) {
      return GDR.Fonts.draw(text, opts || {});
    },

    // ---------------- layout ----------------
    layout() {
      const ll = $('load-logo');
      if (ll) {
        const lw = Math.min(window.innerWidth * 0.72, 560);
        this.paintFrame(ll, 'GJ_logo_001.png', lw, lw * 50 / 427);
      }
      this.layoutMenu();
      this.layoutLevels();
      this.layoutEditor();
    },

    // ---------------- screens ----------------
    showScreen(name) {
      this.screen = name;
      $('loading').classList.toggle('hidden', name !== 'loading');
      $('menu').classList.toggle('hidden', name !== 'menu');
      $('levels').classList.toggle('hidden', name !== 'levels');
      $('garage').classList.toggle('hidden', name !== 'garage');
      $('editor').classList.toggle('hidden', name !== 'editor');
      $('gamewrap').classList.toggle('hidden', name !== 'game');
      if (name !== 'menu') this.openCredits(false);
      if (name !== 'levels') $('custom-modal').classList.add('hidden');
      if (name === 'menu') {
        this.layoutMenu();
        MENU.last = 0;
      }
      if (name === 'levels') {
        this.layoutLevels();
        LV.last = 0;
        LV.drag = null; LV.press = null;
      }
      if (name === 'garage') {
        GARAGE.open = true;
        this.loadIconSel();
        this.renderGarageTabs();
        this.renderGarageGrid();
      }
      if (name === 'editor') {
        this.loadEditor();
        this.buildEditorPalette();
        // wait a frame so the flex canvas has its final size
        const self = this;
        requestAnimationFrame(function () { self.layoutEditor(); ED.last = 0; });
        this.layoutEditor();
      }
    },

    openCredits(open) {
      $('credits').classList.toggle('hidden', !open);
    },

    // ---------------- loading ----------------
    setLoading(done, total, bytes) {
      const pct = total > 0 ? Math.floor(done / total * 100) : 0;
      $('load-fill').style.width = pct + '%';
      const mb = bytes ? ' \u2014 ' + (bytes / 1048576).toFixed(1) + ' MB' : '';
      $('load-text').textContent = 'Loading assets... ' + done + ' / ' + total + mb;
    },

    setLoadingText(t) { $('load-text').textContent = t; },

    // ---------------- levels ----------------
    renderLevels() { /* legacy DOM renderer replaced by canvas drawLevels */ },

    updateCard(id) {
      // canvas level select reads stats every frame; kept for API compatibility
    },

    // ---------------- in-game HUD ----------------
    onLevelStart(meta, attempt) {
      $('complete').classList.add('hidden');
      $('pause').classList.add('hidden');
      this.setPaused(false);
      this.setProgress(0);
      this.setAttempts(attempt || 1);
      this.setCoins([false, false, false]);
      this.setProgress(0);
    },

    setProgress(pct) {
      pct = Math.max(0, Math.min(100, pct || 0));
      $('prog-fill').style.width = pct + '%';
      $('prog-text').textContent = Math.floor(pct) + '%';
    },

    setAttempts(n) {
      $('attempts').textContent = 'Attempt ' + n;
    },

    setCoins(arr) {
      if (!this._coinImgs) return;
      for (let i = 0; i < this._coinImgs.length; i++) {
        this._coinImgs[i].classList.toggle('got', !!(arr && arr[i]));
      }
    },

    setPaused(p) {
      $('pause').classList.toggle('hidden', !p);
    },

    showComplete(meta, rec) {
      const s = $('complete-stats');
      s.innerHTML = '';
      const add = (txt) => { const sp = document.createElement('span'); sp.textContent = txt; s.appendChild(sp); };
      add('Best: ' + rec.best + '%');
      const coinN = ((rec.coins & 1) ? 1 : 0) + ((rec.coins & 2) ? 1 : 0) + ((rec.coins & 4) ? 1 : 0);
      const cimg = document.createElement('img');
      cimg.src = this.frameURL(coinN >= 3 ? 'GJ_coinsIcon_001.png' : 'GJ_coinsIcon_gray_001.png', 22, 22);
      s.appendChild(cimg);
      add(coinN + '/3 coins');
      if (meta && meta.stars > 0) {
        const st = document.createElement('img');
        st.src = this.frameURL('GJ_bigStar_glow_001.png', 22, 22, '#ffd84a');
        s.appendChild(st);
        add(String(meta.stars));
      }
      add('Attempts: ' + rec.attempts);
      $('pause').classList.add('hidden');
      $('complete').classList.remove('hidden');
    },

    setRotHint(show) {
      $('rot-hint').classList.toggle('hidden', !show);
    },
  };

  GDR.UI = UI;
  GDR.Stats = Stats;
  GDR.LEVELS = ALL;
  GDR.VERSION = VERSION;
})();
