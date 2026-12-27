(function () {
  'use strict';
  const GDR = (window.GDR = window.GDR || {});

  const Audio = {
    ctx: null,
    master: null,
    musicGain: null,
    sfxGain: null,
    unlocked: false,
    _bufs: new Map(),      // url -> Promise<AudioBuffer>  (small sfx only)
    _cur: null,            // current music source
    _curUrl: null,
    _curBuf: null,
    _token: 0,

    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { return; }
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.62;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(this.master);
    },

    async unlock() {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state !== 'running') {
        try { await this.ctx.resume(); } catch (e) {}
      }
      this.unlocked = true;
    },

    pauseAll() {
      this.init();
      if (this.ctx && this.ctx.state === 'running') {
        try { this.ctx.suspend(); } catch (e) {}
      }
    },

    resumeAll() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        try { this.ctx.resume(); } catch (e) {}
      }
    },

    _decodeRaw(ab) {
      return new Promise((res, rej) => {
        let done = false;
        const ok = (b) => { if (!done) { done = true; res(b); } };
        const bad = (e) => { if (!done) { done = true; rej(e); } };
        try {
          const pr = this.ctx.decodeAudioData(ab, ok, bad);
          if (pr && pr.then) pr.then(ok, bad);
        } catch (e) { bad(e); }
      });
    },

    async _fetchDecode(url) {
      try {
        const r = await fetch(url);
        if (!r.ok) throw new Error('http ' + r.status);
        const ab = await r.arrayBuffer();
        return await this._decodeRaw(ab);
      } catch (e) {
        console.warn('audio decode fail', url, e);
        return null;
      }
    },

    // small sfx buffered in map
    decode(url) {
      let p = this._bufs.get(url);
      if (!p) {
        p = this._fetchDecode(url);
        this._bufs.set(url, p);
      }
      return p;
    },

    // ---------- music ----------
    _startSource(buf, opts) {
      opts = opts || {};
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = opts.loop !== false;
      if (this.musicGain) {
        this.musicGain.gain.value = (opts.vol != null ? opts.vol : 0.62);
        src.connect(this.musicGain);
      } else {
        src.connect(this.ctx.destination);
      }
      try { src.start(0); } catch (e) {}
      this._cur = src;
    },

    _stopSource() {
      if (this._cur) {
        try { this._cur.onended = null; this._cur.stop(); } catch (e) {}
        try { this._cur.disconnect(); } catch (e) {}
        this._cur = null;
      }
    },

    async playMusic(url, opts) {
      opts = opts || {};
      this.init();
      if (!this.ctx) return;
      if (!this.unlocked) { try { await this.unlock(); } catch (e) {} }
      this._stopSource();
      const token = ++this._token;
      let buf = null;
      if (this._curUrl === url && this._curBuf) buf = this._curBuf;
      else buf = await this._fetchDecode(url);
      if (token !== this._token) return;
      if (!buf) return;
      this._curUrl = url;
      this._curBuf = buf;
      this._startSource(buf, opts);
    },

    restartMusic() {
      if (!this.ctx || !this._curBuf) return;
      this._stopSource();
      this._startSource(this._curBuf, {});
    },

    stopMusic() {
      this._token++;
      this._stopSource();
      this._curUrl = null;
      this._curBuf = null;
    },

    // ---------- sfx ----------
    async playFile(url, opts) {
      opts = opts || {};
      this.init();
      if (!this.ctx) return;
      if (!this.unlocked) { try { await this.unlock(); } catch (e) {} }
      const buf = await this.decode(url);
      if (!buf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      if (opts.rate) src.playbackRate.value = opts.rate;
      const g = this.ctx.createGain();
      g.gain.value = opts.vol != null ? opts.vol : 1;
      src.connect(g);
      g.connect(this.sfxGain || this.ctx.destination);
      try { src.start(0); } catch (e) {}
      return src;
    },

    blip(f0, f1, dur, vol, type) {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'triangle';
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.22, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.sfxGain || this.ctx.destination);
      try { o.start(t); o.stop(t + dur + 0.02); } catch (e) {}
    },

    sfx(name) {
      switch (name) {
        case 'death': return this.playFile('assets/explode_11.ogg', { vol: 0.85 });
        case 'coin': return this.playFile('assets/crystal01.ogg', { vol: 0.8 });
        case 'complete': return this.playFile('assets/achievement_01.ogg', { vol: 0.9 });
        case 'click': return this.playFile('assets/playSound_01.ogg', { vol: 0.6 });
        case 'back': return this.playFile('assets/quitSound_01.ogg', { vol: 0.5 });
        case 'orb': return this.blip(760, 980, 0.09, 0.2);
        case 'pad': return this.blip(420, 620, 0.11, 0.22);
        case 'portal': return this.blip(300, 720, 0.14, 0.18, 'sine');
        default: return null;
      }
    },
  };

  GDR.Audio = Audio;
})();
