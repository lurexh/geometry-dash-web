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
      put('levels-title', 'SELECT LEVEL', { font: 'bigFont', size: 24 });
      put('pause-title', 'PAUSED', { font: 'bigFont', size: 42 });
      put('complete-title', 'LEVEL COMPLETE', { font: 'goldFont', size: 40 });
      put('custom-title', 'CUSTOM LEVEL', { font: 'goldFont', size: 30 });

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

      // level-select custom button label in GD font
      const cbtn = $('levels-custom');
      cbtn.textContent = '';
      const ctxt = GDR.Fonts.draw('CUSTOM', { font: 'bigFont', size: 16 });
      cbtn.appendChild(ctxt);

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
        GDR.App.loadCustom(v);
      };
      $('custom-go').addEventListener('click', goCustom);
      $('custom-in').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') goCustom();
        e.stopPropagation();
      });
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
          this.showInfo('ICON KIT', 'The Icon Kit is not emulated in this web port yet.<br>Your cube keeps the classic <b>Cube 01</b> look.');
          break;
        case 'create':
          this.showInfo('CREATE', 'The Level Editor is not emulated in this web port yet.<br>All 22 main levels and 4 bonus levels are playable, and you can load community levels from the <b>Select Level</b> screen.');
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

      // bottom-left: RobTop logo (+ socials on desktop)
      spr('robtoplogo_small.png', 78, 24, 100 * 0.85, 28 * 0.85, 1);
      if (!MENU.mobile) {
        const socials = ['gj_fbIcon_001.png', 'gj_twIcon_001.png', 'gj_ytIcon_001.png', 'gj_twitchIcon_001.png', 'gj_discordIcon_001.png'];
        for (let i = 0; i < socials.length; i++) {
          const fr = atlas.frames[socials[i]];
          if (fr) spr(socials[i], 158 + i * 30, 26, 32 * 0.8, 32 * 0.8, 1);
        }
      }

      // credit button ("PORT BY ANKLEBITER") + version line, cleanly under the icon row
      const credit = this.menuText('credit', 'PORT BY ANKLEBITER', { font: 'bigFont', size: 10 });
      add('credits', cx, 10, Math.max(150, credit.w), 22);
      const cm = mul('credits');
      drawText(credit, cx, 10, cm, 0.95);

      const ver = this.menuText('ver', 'Geometry Dash 2.2  \u00b7  v' + VERSION + '  \u00b7  Web Port', { font: 'goldFont', size: 8 });
      drawText(ver, W - 8 - (ver.w / 2), 10, 1, 0.72);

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
    },

    // ---------------- screens ----------------
    showScreen(name) {
      this.screen = name;
      $('loading').classList.toggle('hidden', name !== 'loading');
      $('menu').classList.toggle('hidden', name !== 'menu');
      $('levels').classList.toggle('hidden', name !== 'levels');
      $('gamewrap').classList.toggle('hidden', name !== 'game');
      if (name !== 'menu') this.openCredits(false);
      if (name !== 'levels') $('custom-modal').classList.add('hidden');
      if (name === 'menu') {
        this.layoutMenu();
        MENU.last = 0;
      }
      if (name === 'levels') this.renderLevels();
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
    renderLevels() {
      const box = $('levels-scroll');
      box.innerHTML = '';
      const addCard = (L) => {
        const [id, name, diff, stars, song, artist, dcode] = L;
        const rec = Stats.get(id);
        const cards = document.createElement('div');
        cards.className = 'lvl-card' + (rec.best >= 100 ? ' done' : '');
        cards.dataset.id = id;

        const df = document.createElement('img');
        df.className = 'diff';
        df.alt = diff;
        const dn = 'difficulty_0' + dcode + '_btn_001.png';
        df.src = this.frameURL(dn, 54, 54);

        const info = document.createElement('div');
        info.className = 'info';
        const nm = document.createElement('div');
        nm.className = 'nm';
        nm.textContent = name;
        const meta = document.createElement('div');
        meta.className = 'meta';
        if (stars > 0) {
          const st = document.createElement('img');
          st.src = this.frameURL('GJ_bigStar_glow_001.png', 15, 15, '#ffd84a');
          st.alt = '\u2605';
          meta.appendChild(st);
          const stx = document.createElement('span');
          stx.textContent = String(stars);
          meta.appendChild(stx);
        }
        const dtxt = document.createElement('span');
        dtxt.textContent = diff;
        meta.appendChild(dtxt);
        const coinN = ((rec.coins & 1) ? 1 : 0) + ((rec.coins & 2) ? 1 : 0) + ((rec.coins & 4) ? 1 : 0);
        const cimg = document.createElement('img');
        cimg.src = this.frameURL(coinN >= 3 ? 'GJ_coinsIcon_001.png' : 'GJ_coinsIcon_gray_001.png', 15, 15);
        cimg.alt = '';
        meta.appendChild(cimg);
        const ctx2 = document.createElement('span');
        ctx2.textContent = coinN + '/3';
        meta.appendChild(ctx2);

        const prog = document.createElement('div');
        prog.className = 'prog';
        prog.textContent = rec.best >= 100 ? 'COMPLETE 100%' : 'Best: ' + rec.best + '%';

        info.appendChild(nm);
        info.appendChild(meta);
        info.appendChild(prog);
        cards.appendChild(df);
        cards.appendChild(info);
        cards.addEventListener('click', () => {
          GDR.Audio.unlock(); GDR.Audio.sfx('click');
          GDR.App.startLevel(id);
        });
        box.appendChild(cards);
      };
      for (const L of LEVELS) addCard(L);
      const h = document.createElement('div');
      h.className = 'bonus-h';
      h.textContent = '\u2014 BONUS LEVELS \u2014';
      box.appendChild(h);
      for (const L of BONUS) addCard(L);
    },

    updateCard(id) {
      const el = document.querySelector('.lvl-card[data-id="' + id + '"] .prog');
      if (!el) return;
      const rec = Stats.get(id);
      el.textContent = rec.best >= 100 ? 'COMPLETE 100%' : 'Best: ' + rec.best + '%';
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
