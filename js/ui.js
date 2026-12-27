(function () {
  'use strict';
  const GDR = (window.GDR = window.GDR || {});
  const $ = (id) => document.getElementById(id);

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
    'GJ_pauseBtn_clean_001.png', 'GJ_bigStar_glow_001.png',
    'GJ_coinsIcon_gray_001.png', 'GJ_coinsIcon_001.png', 'secretCoin_01_001.png',
    'difficulty_00_btn_001.png', 'difficulty_01_btn_001.png', 'difficulty_02_btn_001.png',
    'difficulty_03_btn_001.png', 'difficulty_04_btn_001.png', 'difficulty_05_btn_001.png',
    'difficulty_06_btn_001.png',
    'player_01_001.png', 'ship_01_001.png', 'bird_01_001.png', 'dart_01_001.png',
    'robot_01_01_001.png', 'spider_01_01_001.png', 'swing_01_001.png',
  ];

  const UI = {
    atlas: null,
    curLevel: null,

    init(atlas) {
      this.atlas = atlas;
      const click = () => { GDR.Audio.unlock(); };
      document.addEventListener('pointerdown', click, { passive: true });

      // ---- menu wiring ----
      $('menu-play').addEventListener('click', () => {
        GDR.Audio.unlock(); GDR.Audio.sfx('click');
        this.showScreen('levels');
      });
      $('menu-credit-btn').addEventListener('click', () => {
        GDR.Audio.unlock(); GDR.Audio.sfx('click');
        this.openCredits(true);
      });
      $('credits-close').addEventListener('click', () => {
        GDR.Audio.sfx('back');
        this.openCredits(false);
      });
      $('credits-text').textContent = 'This port was made by Anklebiter (Christian), this project took 2 months so please share it!';
      const goCustom = () => {
        const v = $('custom-in').value.trim();
        if (!v) return;
        GDR.Audio.unlock(); GDR.Audio.sfx('click');
        GDR.App.loadCustom(v);
      };
      $('custom-go').addEventListener('click', goCustom);
      $('custom-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') goCustom(); e.stopPropagation(); });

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
      $('play-img').src = this.frameURL('GJ_playBtn_001.png', 106, 106);

      // credit button text
      const cb = document.createElement('canvas');
      cb.width = 2; cb.height = 2;
      const text = GDR.Fonts.draw('PORT BY ANKLEBITER', { font: 'bigFont', size: 20 });
      text.style.filter = 'drop-shadow(0 2px 2px #0008)';
      $('menu-credit-btn').innerHTML = '';
      $('menu-credit-btn').appendChild(text);

      this._built = false;
      this.layout();
      window.addEventListener('resize', () => this.layout());
    },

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
      // diff frames 07..10 too (not used now but harmless) - skip
      await Promise.all(waits);
    },

    // ---------- canvas sprite helpers ----------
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
        ctx.clearRect(0, 0, cv.width, cv.height);
        atlas.draw2d(ctx, name, 0, 0, cv.width, cv.height);
        if (tint) {
          ctx.globalCompositeOperation = 'source-in';
          ctx.fillStyle = tint;
          ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.globalCompositeOperation = 'source-over';
        }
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

    // ---------- layout ----------
    layout() {
      const logo = $('menu-logo');
      const w = Math.min(window.innerWidth * 0.76, 620);
      this.paintFrame(logo, 'GJ_logo_001.png', w, w * 50 / 427);
      const ll = $('load-logo');
      const lw = Math.min(window.innerWidth * 0.72, 560);
      this.paintFrame(ll, 'GJ_logo_001.png', lw, lw * 50 / 427);
      // rescale title fonts? leave
    },

    // ---------- screens ----------
    showScreen(name) {
      $('loading').classList.toggle('hidden', name !== 'loading');
      $('menu').classList.toggle('hidden', name !== 'menu');
      $('levels').classList.toggle('hidden', name !== 'levels');
      $('gamewrap').classList.toggle('hidden', name !== 'game');
      if (name !== 'menu') this.openCredits(false);
      if (name === 'levels') this.renderLevels();
    },

    openCredits(open) {
      $('credits').classList.toggle('hidden', !open);
    },

    // ---------- loading ----------
    setLoading(done, total, bytes) {
      const pct = total > 0 ? Math.floor(done / total * 100) : 0;
      $('load-fill').style.width = pct + '%';
      const mb = bytes ? ' — ' + (bytes / 1048576).toFixed(1) + ' MB' : '';
      $('load-text').textContent = 'Loading assets... ' + done + ' / ' + total + mb;
    },

    setLoadingText(t) { $('load-text').textContent = t; },

    // ---------- levels ----------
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
          st.alt = '★';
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
      h.textContent = '— BONUS LEVELS —';
      box.appendChild(h);
      for (const L of BONUS) addCard(L);
    },

    updateCard(id) {
      const el = document.querySelector('.lvl-card[data-id="' + id + '"] .prog');
      if (!el) return;
      const rec = Stats.get(id);
      el.textContent = rec.best >= 100 ? 'COMPLETE 100%' : 'Best: ' + rec.best + '%';
    },

    // ---------- in-game HUD ----------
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
})();
