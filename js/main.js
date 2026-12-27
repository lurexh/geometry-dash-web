(function () {
  'use strict';
  const GDR = (window.GDR = window.GDR || {});
  const $ = (id) => document.getElementById(id);

  async function cachedFetch(url, asText) {
    const cache = await GDR.Loader.openCache();
    if (cache) {
      try {
        const m = await cache.match(url);
        if (m) return asText ? await m.text() : await m.json();
      } catch (e) {}
    }
    const r = await fetch(url);
    if (!r.ok) throw new Error('fetch ' + url + ' -> ' + r.status);
    return asText ? await r.text() : await r.json();
  }

  // ------------------------------------------------------------------
  // GD level string decoding (community levels)
  // ------------------------------------------------------------------
  async function gunzipBytes(bytes) {
    let fmt = 'gzip';
    if (!(bytes[0] === 0x1f && bytes[1] === 0x8b)) fmt = 'deflate';
    if (typeof DecompressionStream !== 'function') throw new Error('DecompressionStream unsupported');
    const ds = new DecompressionStream(fmt);
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    return await new Response(stream).text();
  }

  function parseGDText(text) {
    const parts = String(text).split(';');
    const head = {};
    if (parts[0]) {
      const kv = parts[0].split(',');
      for (let i = 0; i + 1 < kv.length; i += 2) head[kv[i]] = kv[i + 1];
    }
    const objects = [];
    let minx = 1e18, maxx = -1e18;
    for (let pi = 1; pi < parts.length; pi++) {
      const p = parts[pi];
      if (!p) continue;
      const a = p.split(',');
      const rec = { i: null, x: 0, y: 0 };
      const extra = {};
      let hasExtra = false;
      for (let j = 0; j + 1 < a.length; j += 2) {
        const k = parseInt(a[j], 10);
        if (!isFinite(k)) continue;
        const v = a[j + 1];
        if (k === 1) rec.i = parseFloat(v);
        else if (k === 2) rec.x = parseFloat(v) || 0;
        else if (k === 3) rec.y = parseFloat(v) || 0;
        else if (k === 4) { if (parseFloat(v)) rec.fx = 1; }
        else if (k === 5) { if (parseFloat(v)) rec.fy = 1; }
        else if (k === 6) { if (parseFloat(v)) rec.r = parseFloat(v); }
        else if (k > 6) { extra[String(k)] = v; hasExtra = true; }
      }
      if (rec.i == null || !isFinite(rec.i)) continue;
      if (hasExtra) rec.p = extra;
      objects.push(rec);
      const id = rec.i;
      if (id !== 31 && id !== 32 && id !== 33 && id !== 34) {
        if (rec.x < minx) minx = rec.x;
        if (rec.x > maxx) maxx = rec.x;
      }
    }
    if (maxx === -1e18) maxx = 0;
    let name = 'Custom Level';
    if (head.k2) {
      try { name = decodeURIComponent(escape(atob(head.k2))); } catch (e) { name = String(head.k2); }
    }
    return {
      id: 'custom',
      name: name,
      difficulty: 'Normal',
      stars: 0,
      song: null,
      artist: '',
      header: head,
      startX: 0,
      endX: Math.round(maxx + 210),
      objects: objects,
    };
  }

  async function decodeGDString(str) {
    str = String(str).trim();
    if (!str) throw new Error('empty level string');
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const text = await gunzipBytes(bytes);
    return parseGDText(text);
  }

  // ------------------------------------------------------------------
  // App
  // ------------------------------------------------------------------
  const App = {
    ready: false,
    inGame: false,
    paused: false,
    holding: false,
    pressedEdge: false,
    atlas: null,
    renderer: null,
    game: null,
    curMeta: null,
    curId: null,

    async startLevel(idOrMeta) {
      if (!this.ready) return;
      let meta;
      if (idOrMeta && typeof idOrMeta === 'object') {
        meta = idOrMeta;
        this.curId = meta.id === 'custom' ? null : meta.id;
      } else {
        try {
          meta = await cachedFetch('levels/' + idOrMeta + '.json', false);
        } catch (e) {
          console.warn(e);
          alert('Failed to load level ' + idOrMeta);
          return;
        }
        this.curId = meta.id;
      }
      this.curMeta = meta;
      this.inGame = true;
      this.paused = false;
      this.holding = false;
      this.pressedEdge = false;
      GDR.UI.showScreen('game');
      layoutGame();
      this.game.load(meta);
      GDR.UI.onLevelStart(meta, this.game.attempts);
      GDR.UI.setCoins(this.game.coinsGot);
      GDR.UI.setProgress(0);
      GDR.Audio.stopMusic();
      if (meta.song) GDR.Audio.playMusic('assets/' + meta.song, { vol: 0.55 });
      GDR.UI.layout();
    },

    restart() {
      if (!this.curMeta || !this.game) return;
      this.paused = false;
      this.holding = false;
      this.pressedEdge = false;
      GDR.UI.setPaused(false);
      GDR.Audio.resumeAll();
      this.game.resetRun(false);
      GDR.UI.onLevelStart(this.curMeta, this.game.attempts);
      GDR.UI.setCoins(this.game.coinsGot);
      if (this.curMeta.song) GDR.Audio.playMusic('assets/' + this.curMeta.song, { vol: 0.55 });
    },

    quitToLevels() {
      this.inGame = false;
      this.paused = false;
      this.holding = false;
      this.pressedEdge = false;
      if (this.game) this.game.state = 'idle';
      GDR.Audio.resumeAll();
      GDR.Audio.stopMusic();
      GDR.UI.setPaused(false);
      GDR.UI.showScreen('levels');
    },

    togglePause() {
      if (!this.inGame || !this.game || this.game.state !== 'play') return;
      if (this.paused) this.resume();
      else this.pause();
    },

    pause() {
      this.paused = true;
      this.holding = false;
      GDR.UI.setPaused(true);
      GDR.Audio.pauseAll();
    },

    resume() {
      this.paused = false;
      GDR.UI.setPaused(false);
      GDR.Audio.resumeAll();
    },

    async loadCommunity(meta) {
      try {
        const m0 = (meta && typeof meta === 'object') ? meta : { id: String(meta) };
        const id = String(m0.id != null ? m0.id : m0.levelID != null ? m0.levelID : '');
        if (!/^\d+$/.test(id)) throw new Error('Invalid level ID');
        const UI = GDR.UI;
        const gp = 'https://gdbrowser.com/api/level/' + id;
        const urls = [
          gp,
          gp + '?download=true',
          gp + '?data=true',
          gp + '?download=1',
          gp + '?data=1',
          'https://api.allorigins.win/raw?url=' + encodeURIComponent(gp),
          'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(gp),
        ];
        let j = null, data = null;
        for (const u of urls) {
          try {
            const jj = await UI.fetchJSONTimeout(u, 12000);
            if (!jj) continue;
            const cand = jj.data || jj.levelString || jj.level || jj.levelData || jj.raw ||
              (jj.data && typeof jj.data === 'object' ? (jj.data.levelString || jj.data.level || jj.data.raw) : null);
            if (!j) j = jj;
            if (typeof cand === 'string' && cand.length > 20) { j = jj; data = cand; break; }
          } catch (e) { /* next candidate */ }
        }
        if (!data) throw new Error('No level data returned. You can paste the level string in CUSTOM instead.');
        const m2 = await decodeGDString(data);
        m2.name = m0.name || (j && j.name) || m2.name || ('Level ' + id);
        m2.artist = m0.author || (j && (j.author || j.creator)) || m2.artist || '';
        if (j && j.difficulty) m2.difficulty = j.difficulty;
        if (j && (j.stars || j.starsCount)) m2.stars = parseInt(j.stars || j.starsCount, 10) || 0;
        m2.id = 'custom';
        m2.communityId = id;
        await this.startLevel(m2);
      } catch (e) {
        console.warn(e);
        alert('Failed to load community level: ' + (e && e.message ? e.message : e));
      }
    },

    async applyIcons() {
      if (!this.game || !this.atlas || !GDR.UI || !GDR.UI.getIconSel || !GDR.ICON_CATS) return;
      const sel = GDR.UI.getIconSel();
      const prev = this.game.iconFrames || {};
      const next = Object.assign({}, prev);
      for (const c of GDR.ICON_CATS) {
        const n = sel[c.key];
        if (n == null) continue;
        const sheet = c.prefix + '_' + (n < 10 ? '0' + n : String(n));
        const fr = c.frame(n);
        if (!this.atlas.frames[fr]) {
          try { await GDR.loadIconSheet(this.atlas, sheet); } catch (e) {}
        }
        if (this.atlas.frames[fr]) next[c.key] = fr;
      }
      this.game.iconFrames = next;
    },

    async loadCustom(val) {
      try {
        let text = String(val || '').trim();
        if (!text) return;
        if (/^https?:\/\//i.test(text)) {
          const r = await fetch(text);
          if (!r.ok) throw new Error('HTTP ' + r.status);
          text = await r.text();
        }
        let meta;
        if (text.trim().startsWith('{')) meta = JSON.parse(text);
        else meta = await decodeGDString(text);
        await this.startLevel(meta);
      } catch (e) {
        console.warn(e);
        alert('Failed to load level: ' + (e && e.message ? e.message : e));
      }
    },
  };

  function wireHooks(game) {
    const Stats = GDR.Stats, UI = GDR.UI, A = GDR.Audio;
    game.hooks.onProgress = (pct) => { UI.setProgress(pct); };
    game.hooks.onAttempt = (n) => {
      UI.setAttempts(n);
      UI.setCoins(game.coinsGot);
      if (App.curMeta && App.curMeta.song) A.restartMusic();
    };
    game.hooks.onCoins = (arr) => {
      UI.setCoins(arr);
      A.sfx('coin');
    };
    game.hooks.onDeath = (pct) => {
      A.sfx('death');
      if (App.curId != null) {
        const rec = Stats.get(App.curId);
        if (pct > rec.best) {
          Stats.save(App.curId, { best: pct });
          UI.updateCard(App.curId);
        }
      }
    };
    game.hooks.onComplete = (pct, coins) => {
      A.stopMusic();
      A.sfx('complete');
      let mask = 0;
      for (let i = 0; i < 3; i++) if (coins && coins[i]) mask |= (1 << i);
      let rec;
      if (App.curId != null) {
        rec = Stats.save(App.curId, { best: 100, coins: mask, attempts: game.attempts });
        UI.updateCard(App.curId);
      } else {
        rec = { best: 100, coins: mask, attempts: game.attempts };
      }
      UI.setProgress(100);
      UI.showComplete(App.curMeta, rec);
    };
  }

  // ------------------------------------------------------------------
  // Layout / resize (portrait → 16:9 letterbox)
  // ------------------------------------------------------------------
  function layoutGame() {
    if (!App.renderer || !App.game) return;
    const c = $('game');
    const ww = window.innerWidth, wh = window.innerHeight;
    let w = ww, h = wh, top = 0;
    const portrait = wh > ww * 1.05;
    if (portrait) {
      w = ww;
      h = Math.max(1, Math.round(ww * 9 / 16));
      top = Math.round((wh - h) / 2);
    }
    c.style.left = '0px';
    c.style.top = top + 'px';
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    c.style.right = 'auto';
    c.style.bottom = 'auto';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    App.renderer.resize(w, h, dpr);
    App.game.viewW = 320 * (w / h);
    GDR.UI.setRotHint(portrait);
  }

  // ------------------------------------------------------------------
  // Input
  // ------------------------------------------------------------------
  const JUMP_KEYS = { Space: 1, ArrowUp: 1, KeyW: 1 };

  function wireInput() {
    const pressDown = () => {
      if (!App.inGame || App.paused) return;
      App.holding = true;
      App.pressedEdge = true;
    };

    window.addEventListener('keydown', (e) => {
      const tg = e.target;
      if (tg && tg.tagName && /INPUT|TEXTAREA|SELECT/.test(tg.tagName)) return;
      if (JUMP_KEYS[e.code]) {
        e.preventDefault();
        if (e.repeat) return;
        GDR.Audio.unlock();
        pressDown();
        return;
      }
      if (e.code === 'KeyR' && App.inGame) {
        GDR.Audio.unlock();
        App.restart();
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (App.inGame) App.togglePause();
        return;
      }
      if (e.code === 'Enter' && App.inGame) {
        const comp = $('complete');
        if (comp && !comp.classList.contains('hidden')) App.restart();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (JUMP_KEYS[e.code]) App.holding = false;
    });

    window.addEventListener('blur', () => { App.holding = false; });

    const wrap = $('gamewrap');
    wrap.addEventListener('pointerdown', (e) => {
      const tg = e.target;
      if (tg && tg.closest && tg.closest('.overlay, #pause-btn')) return;
      if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
      e.preventDefault();
      GDR.Audio.unlock();
      pressDown();
    }, { passive: false });

    window.addEventListener('pointerup', () => { App.holding = false; });
    window.addEventListener('pointercancel', () => { App.holding = false; });

    // right-click on game = jump like GD's mouse-hold
    wrap.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ------------------------------------------------------------------
  // Main loop
  // ------------------------------------------------------------------
  let acc = 0, last = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const game = App.game, r = App.renderer;
    if (!App.ready || !game || !r) { last = 0; return; }
    if (!last) { last = t; return; }
    let dt = (t - last) / 1000;
    last = t;
    if (dt > 0.25) dt = 0.25;
    if (App.inGame && game.lvl) {
      if (!App.paused) {
        acc += dt;
        const STEP = 1 / 60;
        let steps = 0;
        while (acc >= STEP && steps < 8) {
          if (game.state === 'play') {
            game.step({ holding: App.holding, pressed: App.pressedEdge });
          }
          App.pressedEdge = false;
          acc -= STEP;
          steps++;
          if (game.state === 'complete') { acc = 0; break; }
        }
        if (steps >= 8) acc = 0;
      } else {
        acc = 0;
      }
      game.render(r, dt);
    }
    if (GDR.UI && GDR.UI.tickMenu) GDR.UI.tickMenu(t);
    if (GDR.UI && GDR.UI.tickLevels) GDR.UI.tickLevels(t);
    if (GDR.UI && GDR.UI.tickEditor) GDR.UI.tickEditor(t);
  }

  // ------------------------------------------------------------------
  // Boot
  // ------------------------------------------------------------------
  async function boot() {
    const UI = GDR.UI, A = GDR.Audio, Loader = GDR.Loader;
    UI.showScreen('loading');
    try {
      const atlas = new GDR.Atlas();
      App.atlas = atlas;
      await atlas.load('assets/atlas.json', 'assets/');
      UI.atlas = atlas;
      UI.paintFrame($('load-logo'), 'GJ_logo_001.png', Math.min(window.innerWidth * 0.72, 560), Math.min(window.innerWidth * 0.72, 560) * 50 / 427);

      UI.setLoadingText('Caching assets...');
      const manifest = await cachedFetch('assets/manifest.json', false);
      const files = Array.isArray(manifest) ? manifest : manifest.files;
      try {
        const cache = await Loader.openCache();
        if (cache && !(await cache.match('assets/manifest.json'))) {
          await cache.put('assets/manifest.json', new Response(JSON.stringify(manifest), { headers: { 'Content-Type': 'application/json' } }));
        }
      } catch (e) {}
      await Loader.ensureCached(files, (d, t, b) => UI.setLoading(d, t, b), 12);

      UI.setLoadingText('Loading fonts...');
      await GDR.Fonts.load(atlas, 'assets/');

      UI.setLoadingText('Loading icons...');
      for (const sheet of GDR.iconSheets) {
        try { await GDR.loadIconSheet(atlas, sheet); } catch (e) { console.warn('icon sheet', sheet, e); }
      }

      UI.setLoadingText('Loading objects...');
      const idFrames = await cachedFetch('assets/objects.json', false);
      await UI.preload(atlas);

      UI.setLoadingText('Building renderer...');
      const canvas = $('game');
      const renderer = new GDR.Renderer(canvas, atlas);
      const game = new GDR.Game(atlas, idFrames);
      App.renderer = renderer;
      App.game = game;
      wireHooks(game);
      wireInput();
      UI.init(atlas);
      UI.setLoadingText('Applying icons...');
      await App.applyIcons();

      window.addEventListener('resize', layoutGame);
      window.addEventListener('orientationchange', () => setTimeout(layoutGame, 120));
      layoutGame();

      $('load-fill').style.width = '100%';
      UI.setLoadingText('Ready! ' + files.length + ' files');
      await new Promise((res) => setTimeout(res, 150));

      App.ready = true;
      UI.showScreen('menu');
      UI.layout();
      requestAnimationFrame(frame);
    } catch (e) {
      console.error(e);
      UI.setLoadingText('Load error: ' + (e && e.message ? e.message : e));
    }
  }

  let _bootStarted = false;
  function startBoot() {
    if (_bootStarted) return;
    _bootStarted = true;
    boot();
  }
  GDR.App = App;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startBoot);
  else startBoot();
})();
