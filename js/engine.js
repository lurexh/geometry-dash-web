(function () {
  'use strict';
  const GDR = (window.GDR = window.GDR || {});

  // ---- physics constants (units: 30 per block, y up) ----
  // Verified against libcocos2dcpp.so PlayerObject::updateTimeMod @0x62e048
  // [speedIndex]: timeMod, base speed, gravity, jump velocity (per frame @60fps)
  const SPEED_DATA = [
    { mult: 0.7, base: 5.980002, grav: 0.940199, jump: 10.620032 }, // slow
    { mult: 0.9, base: 5.7700019, grav: 0.958199, jump: 11.180032 }, // normal
    { mult: 1.1, base: 5.870002, grav: 0.957199, jump: 11.420032 }, // fast
    { mult: 1.3, base: 6.000002, grav: 0.961199, jump: 11.230032 }, // faster
    { mult: 1.6, base: 6.000002, grav: 0.961199, jump: 11.230032 }, // fastest
  ];
  const GRAV = 0.958199;      // normal-speed gravity per frame^2 at 60Hz
  const JUMP = 11.180032;     // normal-speed jump velocity
  const TERM = 15;            // terminal velocity +/-15 (updateJump @0x634c40)
  const SPEEDS = SPEED_DATA.map((d) => +(d.mult * d.base).toFixed(6));
  const SIZE_MINI = 0.6;
  const VIEW_H = 320;
  const ANCHOR_X = 0.30;
  const CAM_OFF = 110;
  const DEG = Math.PI / 180;

  function parseHdrColor(v) {
    if (!v) return null;
    if (Array.isArray(v)) return v;
    const a = String(v).split('_');
    const m = {};
    for (let i = 0; i + 1 < a.length; i += 2) m[a[i]] = parseFloat(a[i + 1]);
    if (m[1] === undefined || m[2] === undefined || m[3] === undefined) return null;
    return [m[1] / 255, m[2] / 255, m[3] / 255];
  }

  const PORTALS = {
    10: ['grav', 1], 11: ['grav', -1], 45: ['grav', -1], 46: ['grav', 1],
    12: ['mode', 'cube'], 13: ['mode', 'ship'], 47: ['mode', 'ball'], 111: ['mode', 'ufo'],
    660: ['mode', 'wave'], 745: ['mode', 'robot'], 1331: ['mode', 'spider'], 1933: ['mode', 'swing'],
    99: ['size', SIZE_MINI], 101: ['size', 1.0],
    286: ['dual', 1], 287: ['dual', 0],
    747: ['teleport', 0], 2902: ['teleport', 0],
  };
  const ORBS = { 36: 'yellow', 141: 'pink', 84: 'blue', 1333: 'red', 1704: 'dash', 1751: 'dash', 3004: 'spider', 1594: 'yellow' };
  const PADS = { 35: 'yellow', 140: 'pink', 67: 'blue', 1332: 'red' };
  const SPEEDP = { 200: 0, 201: 1, 202: 2, 203: 3, 1334: 4 };
  const BGCOL = { 29: 1, 899: 1 };
  const GRCOL = { 30: 1, 900: 1 };

  const RE_HAZ = /^(spike_\d|iceSpike|colorSpike|invis_spike|sawblade|blade|darkblade|lightBlade|spinBlade|fireball|fire_b|dA_blackSludge)/;
  const RE_SPIKE = /^(spike_|iceSpike|colorSpike|invis_spike)/;
  const RE_SLOPE = /slope|^triangle|^invis_triangle/;
  const RE_BGLAYER = /^(pit|persp_outline|pixelart|d_gradient|d_pixelArt|d_waveBG|d_animWave|d_cloud|dA_|gridLine)/;
  const RE_GLOW = /^(lightsquare|lighttriangle|d_glow|d_flashRing)/;
  const RE_DECOR_BLOCK = /(^blockOutline(Thick|b)|^block.*(_color|_edge|_light|_detail|_bgcolor|_topcolor|piece)|^square_f_brick|^blockPiece)/;

  function classify(oid, fname) {
    if (!fname) return 'skip';
    if (PORTALS[oid] || /^portal_/.test(fname)) return 'portal';
    if (ORBS[oid] || /^(ring_0|gravring|dashRing|spiderRing|ring_custom)/.test(fname)) return 'orb';
    if (PADS[oid] || /^(bump_0|gravbump)/.test(fname)) return 'pad';
    if (SPEEDP[oid] !== undefined || /^boost_0/.test(fname)) return 'speed';
    if (oid === 142 || /^(smallCoin|secretCoin)/.test(fname)) return 'coin';
    if (/^edit_e/.test(fname)) {
      if (/edit_eCollisionBlock|edit_eForceBlock/.test(fname)) return 'solid';
      if (/edit_eDamage/.test(fname)) return 'hazard';
      return 'trigger';
    }
    if (fname === 'emptyFrame.png' || /^(gridLine|keyframeIcon|checkpoint_d)/.test(fname)) return 'skip';
    if (RE_HAZ.test(fname)) return 'hazard';
    if (RE_BGLAYER.test(fname)) return 'decor';
    if (RE_SLOPE.test(fname)) return 'slope';
    if (/^(invis_square)/.test(fname)) return 'solid';
    if (/^(blockOutline_)/.test(fname)) {
      if (/^blockOutline_(01|03|04)_/.test(fname)) return 'solid';
      return 'decor';
    }
    if (RE_DECOR_BLOCK.test(fname)) return 'decor';
    if (/^(block\d)/.test(fname)) return 'solid'; // size threshold applied by caller
    if (/^(square_|plank|colorPlank|brick|colorBrick|colorSquare)/.test(fname)) return 'solid';
    if (/^(blockPiece)/.test(fname)) return 'decor';
    return 'decor';
  }

  function mkBox(x, y, w, h, rotDeg) {
    const a = ((rotDeg || 0) % 360 + 360) % 360;
    if (Math.abs(a) < 0.01 || Math.abs(a - 180) < 0.01) return { x, y, hw: w / 2, hh: h / 2 };
    if (Math.abs(a - 90) < 0.01 || Math.abs(a - 270) < 0.01) return { x, y, hw: h / 2, hh: w / 2 };
    const c = Math.abs(Math.cos(a * DEG)), s = Math.abs(Math.sin(a * DEG));
    return { x, y, hw: (w * c + h * s) / 2, hh: (w * s + h * c) / 2 };
  }

  class Game {
    constructor(atlas, idFrames) {
      this.atlas = atlas;
      this.idFrames = idFrames;
      this.viewW = 570;
      this.state = 'idle';
      this.hooks = {};
      this.iconFrames = {};
      this.bg = [40 / 255, 62 / 255, 1];
      this.ground = [0, 19 / 255, 200 / 255];
      this.bgTarget = this.bg.slice();
      this.groundTarget = this.ground.slice();
      this.bgStart = this.bg.slice();
      this.grStart = this.ground.slice();
      this.fadeT = 0; this.fadeDur = 0;
      this._pickIcons();
    }

    _pickIcons() {
      const fr = this.atlas.frames;
      const pick = (sheet, prefs) => {
        for (const p of prefs) if (fr[p]) return p;
        let best = null;
        for (const k in fr) {
          if (k.indexOf(sheet + '_') === 0 && /_001\.png$/.test(k) && k.indexOf('_glow_') < 0 && /_2_/.test(k) === false) {
            if (!best || k.length < best.length) best = k;
          }
        }
        return best;
      };
      this.iconFrames = {
        cube: pick('player_01', ['player_01_001.png']),
        ship: pick('ship_01', ['ship_01_001.png']),
        ufo: pick('bird_01', ['bird_01_001.png']),
        wave: pick('dart_01', ['dart_01_001.png']),
        robot: pick('robot_01', ['robot_01_01_001.png', 'robot_01_001.png']),
        spider: pick('spider_01', ['spider_01_01_001.png', 'spider_01_001.png']),
        swing: pick('swing_01', ['swing_01_001.png']),
        ball: pick('player_ball_01', ['player_ball_01_001.png', 'player_01_001.png']),
      };
    }

    // ---------- level loading ----------
    load(levelJson) {
      const atlas = this.atlas, fr = atlas.frames, idf = this.idFrames;
      const meta = levelJson;
      this.meta = meta;
      const objs = meta.objects || [];
      const solids = [], hazards = [], events = [], coins = [];
      const layers = [[], [], []]; // draws by layer (bg, main, glow)
      const cols = new Map(); // col index -> {s:[], h:[]}
      const addCol = (b, kind) => {
        const c0 = Math.floor((b.x - b.hw) / 30), c1 = Math.floor((b.x + b.hw) / 30);
        for (let c = c0; c <= c1; c++) {
          let e = cols.get(c); if (!e) { e = { s: [], h: [] }; cols.set(c, e); }
          e[kind].push(b);
        }
      };
      const newId = (() => { let n = 1; return () => n++; })();

      this.dual = null;
      for (let idx = 0; idx < objs.length; idx++) {
        const o = objs[idx];
        const oid = o.i;
        const fname = idf[oid];
        if (!fname) continue;
        const frame = fr[fname];
        if (!frame) continue;
        const kind = classify(oid, fname);
        if (kind === 'skip') continue;
        const p = o.p || {};
        const sx = p[128] !== undefined ? parseFloat(p[128]) : 1;
        const sy = p[129] !== undefined ? parseFloat(p[129]) : 1;
        const w = frame.w * (isFinite(sx) && sx > 0 ? sx : 1);
        const h = frame.h * (isFinite(sy) && sy > 0 ? sy : 1);
        const x = o.x, y = o.y, r = -(o.r || 0), fx = !!o.fx, fy = !!o.fy;
        const base = { x, y, w, h, r, fx, fy };

        let layer = 1;
        if (RE_BGLAYER.test(fname)) layer = 0;
        else if (RE_GLOW.test(fname)) layer = 2;
        const draw = { f: fname, x, y, w: frame.w, h: frame.h, r, fx, fy, sx: (sx > 0 ? sx : 1), sy: (sy > 0 ? sy : 1), hidden: false, idx };
        if (kind !== 'trigger' && !/^(edit_e)/.test(fname)) layers[layer].push(draw);
        else if (kind === 'solid') layers[1].push(draw);

        if (kind === 'solid' || kind === 'slope') {
          // block\d* only solid if big enough
          if (/^block\d/.test(fname) && !(frame.w >= 28 && frame.h >= 27)) continue;
          const b = mkBox(x, y, w, h, r);
          b.id = newId(); b.kind = kind; b.f = fname; b.r = r; b.fx = fx; b.fy = fy; b.w = w; b.h = h;
          solids.push(b); addCol(b, 's');
        } else if (kind === 'hazard') {
          let b;
          if (RE_SPIKE.test(fname)) {
            const hw0 = w * 0.27, hh0 = h * 0.27, cx0 = 0, cy0 = -h * 0.22;
            const fx0 = fx ? -1 : 1, fy0 = fy ? -1 : 1;
            const lx = cx0 * fx0, ly = cy0 * fy0;
            const th = -r * DEG, cs = Math.cos(th), sn = Math.sin(th);
            b = { x: x + lx * cs - ly * sn, y: y + lx * sn + ly * cs, hw: hw0, hh: hh0 };
          } else {
            b = { x, y, hw: w * 0.36, hh: h * 0.36 };
          }
          b.id = newId(); b.f = fname;
          hazards.push(b); addCol(b, 'h');
        } else if (kind === 'portal') {
          const b = mkBox(x, y, w - 4, h - 4, r);
          const def = PORTALS[oid] || null;
          let nm = null, val = 0;
          if (def) { nm = def[0]; val = def[1]; }
          const ev = { k: 'portal', fname, x, y, hw: b.hw, hh: b.hh, nm, val, used: false, oid };
          events.push(ev);
        } else if (kind === 'orb') {
          let type = ORBS[oid];
          if (!type) {
            if (/gravring/.test(fname)) type = 'blue'; else if (/ring_02|red/.test(fname)) type = 'red';
            else if (/dashRing/.test(fname)) type = 'dash'; else if (/spiderRing/.test(fname)) type = 'spider';
            else if (/ring_03|pink/.test(fname)) type = 'pink'; else type = 'yellow';
          }
          events.push({ k: 'orb', type, x, y, hw: 15, hh: 15, used: false });
        } else if (kind === 'pad') {
          let type = PADS[oid];
          if (!type) { if (/gravbump/.test(fname)) type = 'blue'; else if (/bump_02/.test(fname)) type = 'red'; else if (/bump_03/.test(fname)) type = 'pink'; else type = 'yellow'; }
          const b = mkBox(x, y, w, h, r);
          events.push({ k: 'pad', type, x, y, hw: b.hw, hh: b.hh, used: false });
        } else if (kind === 'speed') {
          const sp = SPEEDP[oid] !== undefined ? SPEEDP[oid] : (/boost_05/.test(fname) ? 4 : /boost_04/.test(fname) ? 3 : /boost_03/.test(fname) ? 2 : /boost_02/.test(fname) ? 1 : 0);
          const b = mkBox(x, y, w, h, r);
          events.push({ k: 'speed', sp, x, y, hw: b.hw, hh: b.hh, used: false });
        } else if (kind === 'coin') {
          const drawCoin = draw; drawCoin.idx = -1;
          const ci = coins.length;
          events.push({ k: 'coin', ci, x, y, hw: 17, hh: 17, used: false, draw: drawCoin });
          coins.push(x);
        } else if (kind === 'trigger') {
          // color triggers 29/30/899/900
          let ch = null;
          if (BGCOL[oid] && p[7] !== undefined && p[8] !== undefined && p[9] !== undefined) ch = 'bg';
          else if (GRCOL[oid] && p[7] !== undefined && p[8] !== undefined && p[9] !== undefined) ch = 'ground';
          if (ch) {
            const dur = p[10] !== undefined ? parseFloat(p[10]) : 0;
            events.push({ k: 'color', ch, x, col: [parseFloat(p[7]) / 255, parseFloat(p[8]) / 255, parseFloat(p[9]) / 255], dur: isFinite(dur) ? dur : 0, used: false });
          }
        }
      }

      // teleport partner linking
      const tps = events.filter((e) => e.k === 'portal' && (e.oid === 747 || e.oid === 2902 || /portal_15/.test(e.fname || '')));
      for (const a of tps) {
        let best = null, bd = 1e9;
        for (const b of tps) {
          if (a === b) continue;
          if (Math.abs(a.x - b.x) > 4) continue;
          if (Math.abs(a.y - b.y) < 1) continue;
          if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < bd) { bd = Math.abs(a.x - b.x) + Math.abs(a.y - b.y); best = b; }
        }
        a.partner = best;
      }

      events.sort((a, b) => a.x - b.x);
      for (const l of layers) l.sort((a, b) => a.x - b.x);
      const ssort = (a, b) => a.x - b.x;
      solids.sort(ssort); hazards.sort(ssort);

      let maxx = 0, minx = 0;
      for (const o of objs) { if (o.x > maxx) maxx = o.x; if (o.x < minx) minx = o.x; }
      this.lvl = {
        name: meta.name || 'Level',
        endX: meta.endX || Math.max(300, maxx + 210),
        startX: meta.startX || 15,
        objects: objs,
        solids, hazards, events, coins,
        layers, cols,
      };
      this.startPos = { x: this.lvl.startX, y: 15 };
      // custom startpos object (31)
      for (const o of objs) {
        if (o.i === 31) { this.startPos = { x: o.x, y: o.y }; break; }
      }

      // initial colors from header (kS29/kS30)
      this.hdrBg = meta.header ? parseHdrColor(meta.header.kS29) : null;
      this.hdrGround = meta.header ? parseHdrColor(meta.header.kS30) : null;
      if (this.hdrBg) this.bg = this.hdrBg.slice();
      if (this.hdrGround) this.ground = this.hdrGround.slice();
      this.bgTarget = this.bg.slice(); this.groundTarget = this.ground.slice();

      this.attempts = 0;
      this.best = 0;
      this.resetRun(true);
    }

    resetRun(first) {
      const sp = this.startPos || { x: 15, y: 15 };
      this.x = sp.x; this.y = sp.y;
      this.vy = 0; this.gdir = 1; this.size = 1.0; this.mode = 'cube'; this.speed = 1;
      this.grounded = false; this.rot = 0; this.holding = false; this.pressed = false;
      this.dead = false; this.deadT = 0; this.coinsGot = [false, false, false];
      this.trail = [];
      this.particles = [];
      this.evIdx = 0;
      this.dualOn = 0;
      this.time = 0;
      this.finishT = 0;
      this.pct = 0;
      if (!first) this.attempts++;
      else this.attempts = Math.max(this.attempts || 0, 1);
      // reset used flags
      const evs = this.lvl.events;
      for (let i = 0; i < evs.length; i++) if (evs[i].used) evs[i].used = false;
      // reset coins hidden
      for (const e of evs) if (e.k === 'coin') { e.used = false; if (e.draw) e.draw.hidden = false; }
      // restore header colors
      if (this.hdrBg) this.bg = this.hdrBg.slice();
      if (this.hdrGround) this.ground = this.hdrGround.slice();
      this.bgTarget = this.bg.slice(); this.groundTarget = this.ground.slice();
      this.fadeDur = 0;
      this.camX = this.x - this.viewW * ANCHOR_X;
      this.camY = Math.max(-30, this.y - CAM_OFF);
      this.tick = 0;
      this.state = 'play';
    }

    // ---------- stepping ----------
    step(input) {
      if (this.state !== 'play') return;
      this.tick++;
      this.pressed = input.pressed;
      this.holding = input.holding;
      this.time += 1 / 60;
      if (this.dead) {
        this.deadT++;
        this._updateParticles();
        if (this.deadT > 26) {
          this.resetRun(false);
          if (this.hooks.onAttempt) this.hooks.onAttempt(this.attempts);
        }
        return;
      }
      this._updateColors();
      const lvl = this.lvl;
      const oldX = this.x;
      this._handleEvents(oldX);
      if (this.dead) return;

      const sd = SPEED_DATA[this.speed] || SPEED_DATA[1];
      const GRAV = sd.grav, JUMP = sd.jump;
      const spd = +(sd.mult * sd.base).toFixed(6);
      let vx = spd, vy = this.vy;
      const g = this.gdir;
      const sz = this.size;
      let grounded = false;
      switch (this.mode) {
        case 'cube': {
          if (this.holding && this.grounded) { vy = g * JUMP; }
          vy -= g * GRAV;
          if (g > 0) vy = Math.max(vy, -TERM); else vy = Math.min(vy, TERM);
          break;
        }
        case 'robot': {
          if (this.holding && this.grounded) { vy = g * JUMP; }
          let acc = -g * GRAV;
          if (this.holding && vy * g > 0) acc *= 0.5;
          vy += acc;
          if (g > 0) vy = Math.max(vy, -TERM); else vy = Math.min(vy, TERM);
          break;
        }
        case 'ball': {
          if (this.pressed) { this.gdir = -this.gdir; }
          const gg = this.gdir;
          vy -= gg * GRAV;
          if (gg > 0) vy = Math.max(vy, -TERM); else vy = Math.min(vy, TERM);
          break;
        }
        case 'ufo': {
          vy -= g * GRAV * 0.95;
          if (this.pressed) vy = g * JUMP * 0.93;
          if (g > 0) vy = Math.max(vy, -TERM); else vy = Math.min(vy, TERM);
          break;
        }
        case 'ship': {
          vy += (this.holding ? -g : g) * GRAV;
          if (g > 0) vy = Math.max(-7.53, Math.min(9.41, vy));
          else vy = Math.max(-9.41, Math.min(7.53, vy));
          break;
        }
        case 'wave': {
          vy = (this.holding ? 1 : -1) * spd * g;
          break;
        }
        case 'swing': {
          if (this.pressed) this.gdir = -this.gdir;
          vy += (this.holding ? -this.gdir : this.gdir) * GRAV * 1.15;
          vy = Math.max(-8.2, Math.min(8.2, vy));
          break;
        }
        case 'spider': {
          if (this.pressed) { this.gdir = -this.gdir; vy = 0; }
          const gg = this.gdir;
          vy -= gg * GRAV;
          if (gg > 0) vy = Math.max(vy, -TERM); else vy = Math.min(vy, TERM);
          break;
        }
      }
      // setYVelocity @0x622ad0 rounds Y velocity to the nearest 0.001
      this.vy = Math.round(vy * 1000) / 1000;

      const half = 15 * sz;
      const isWave = this.mode === 'wave';
      const colHalf = isWave ? 6 * sz : half;

      // ---- horizontal move ----
      this.x += vx;
      if (this._checkSolidsX(colHalf)) return;

      // ---- vertical move ----
      this.y += vy;
      const res = this._checkSolidsY(colHalf);
      if (res === 'dead') return;
      if (res === 'landed') grounded = true;
      this.grounded = grounded;

      // ---- ground plane ----
      if (!this.dead && this.gdir > 0) {
        // standing on ground at y=0 (surface)
        if (this.y - half < 0 && this.vy <= 0) {
          this.y = half; this.vy = 0; this.grounded = true;
        }
      }

      // ---- hazards ----
      if (!this.dead && this._checkHazards(isWave ? 5 * sz : 13 * sz)) return;

      // ---- progress / finish ----
      const pct = Math.max(0, Math.min(100, this.x / this.lvl.endX * 100));
      if (pct > this.pct) this.pct = pct;
      if (!this.dead && this.x >= this.lvl.endX) {
        this.state = 'complete';
        this.vy = 0;
        if (this.hooks.onComplete) this.hooks.onComplete(100, this.coinsGot.slice());
        return;
      }

      // ---- visuals ----
      this._updateRotation();
      this._spawnTrail();
      this._updateParticles();
      // camera
      this.camX = this.x - this.viewW * ANCHOR_X;
      const targetY = Math.max(-30, this.y - CAM_OFF);
      this.camY += (targetY - this.camY) * 0.12;
      if (Math.abs(targetY - this.camY) > 200) this.camY = targetY;
      if (this.hooks.onProgress) this.hooks.onProgress(this.pct);
    }

    _updateColors() {
      if (this.fadeDur > 0) {
        this.fadeT += 1 / 60;
        let t = Math.min(1, this.fadeT / this.fadeDur);
        for (let i = 0; i < 3; i++) {
          this.bg[i] = this.bgStart[i] + (this.bgTarget[i] - this.bgStart[i]) * t;
          this.ground[i] = this.grStart[i] + (this.groundTarget[i] - this.grStart[i]) * t;
        }
        if (t >= 1) this.fadeDur = 0;
      }
    }
    _setColor(ch, col, dur) {
      if (dur >= 5 || dur <= 0) dur = 0;
      if (ch === 'bg') {
        this.bgStart = this.bg.slice(); this.bgTarget = col.slice();
      } else {
        this.grStart = this.ground.slice(); this.groundTarget = col.slice();
      }
      this.fadeT = 0; this.fadeDur = dur;
      if (dur === 0) {
        if (ch === 'bg') this.bg = col.slice(); else this.ground = col.slice();
      }
    }

    _die() {
      if (this.dead) return;
      this.dead = true; this.deadT = 0;
      this._explode();
      if (this.hooks.onDeath) this.hooks.onDeath(this.pct);
    }

    _checkSolidsX(half) {
      const cols = this.lvl.cols;
      const c0 = Math.floor((this.x - half - 20) / 30), c1 = Math.floor((this.x + half + 20) / 30);
      for (let c = c0; c <= c1; c++) {
        const e = cols.get(c); if (!e) continue;
        for (let i = 0; i < e.s.length; i++) {
          const s = e.s[i];
          const ovx = Math.min(this.x + half, s.x + s.hw) - Math.max(this.x - half, s.x - s.hw);
          const ovy = Math.min(this.y + half, s.y + s.hh) - Math.max(this.y - half, s.y - s.hh);
          if (ovx > 0.01 && ovy > 0.6) {
            // side collision
            if (this.mode === 'wave') { this._die(); return true; }
            this._die(); return true;
          }
        }
      }
      return false;
    }

    _checkSolidsY(half) {
      const cols = this.lvl.cols;
      const c0 = Math.floor((this.x - half - 20) / 30), c1 = Math.floor((this.x + half + 20) / 30);
      const g = this.gdir;
      const falling = this.vy * g <= 0;
      const maxSnap = Math.abs(this.vy) + 8;
      let landed = false, hit = false;
      // gather all overlapping
      for (let pass = 0; pass < 3; pass++) {
        let any = false;
        for (let c = c0; c <= c1; c++) {
          const e = cols.get(c); if (!e) continue;
          for (let i = 0; i < e.s.length; i++) {
            const s = e.s[i];
            const ovx = Math.min(this.x + half, s.x + s.hw) - Math.max(this.x - half, s.x - s.hw);
            const ovy = Math.min(this.y + half, s.y + s.hh) - Math.max(this.y - half, s.y - s.hh);
            if (ovx > 0.01 && ovy > 0.01) {
              if (this.mode === 'wave') { this._die(); return 'dead'; }
              if (ovy > maxSnap) { this._die(); return 'dead'; }
              any = true; hit = true;
              if (g > 0) {
                if (falling) {
                  const top = s.y + s.hh;
                  const ny = top + half;
                  if (ny > this.y) { this.y = ny; }
                  this.vy = 0; landed = true;
                } else {
                  const bot = s.y - s.hh;
                  const ny = bot - half;
                  if (ny < this.y) { this.y = ny; }
                  this.vy = 0;
                }
              } else {
                if (falling) {
                  const bot = s.y - s.hh;
                  const ny = bot - half;
                  if (ny < this.y) { this.y = ny; }
                  this.vy = 0; landed = true;
                } else {
                  const top = s.y + s.hh;
                  const ny = top + half;
                  if (ny > this.y) { this.y = ny; }
                  this.vy = 0;
                }
              }
            }
          }
        }
        if (!any) break;
      }
      if (hit && landed) return 'landed';
      return hit ? 'hit' : 'none';
    }

    _checkHazards(half) {
      const cols = this.lvl.cols;
      const c0 = Math.floor((this.x - half - 30) / 30), c1 = Math.floor((this.x + half + 30) / 30);
      for (let c = c0; c <= c1; c++) {
        const e = cols.get(c); if (!e) continue;
        for (let i = 0; i < e.h.length; i++) {
          const s = e.h[i];
          const ovx = Math.min(this.x + half, s.x + s.hw) - Math.max(this.x - half, s.x - s.hw);
          const ovy = Math.min(this.y + half, s.y + s.hh) - Math.max(this.y - half, s.y - s.hh);
          if (ovx > 0.01 && ovy > 0.01) { this._die(); return true; }
        }
      }
      return false;
    }

    _handleEvents(oldX) {
      const evs = this.lvl.events;
      const x = this.x;
      const half = 13 * this.size;
      let i = this.evIdx;
      while (i < evs.length && evs[i].x < x - 120) i++;
      this.evIdx = i;
      for (; i < evs.length && evs[i].x <= x + 90; i++) {
        const e = evs[i];
        if (e.k === 'trigger-color' || e.k === 'color') {
          if (!e.used && oldX < e.x && x >= e.x) {
            e.used = true;
            this._setColor(e.ch, e.col, e.dur);
          }
          continue;
        }
        if (e.used) continue;
        if (Math.abs(x - e.x) > e.hw + half || Math.abs(this.y - e.y) > e.hh + half) continue;
        // touched
        if (e.k === 'portal') this._usePortal(e);
        else if (e.k === 'pad') this._usePad(e);
        else if (e.k === 'orb') {
          if (this.holding || this.pressed) this._useOrb(e);
        } else if (e.k === 'speed') {
          e.used = true; this.speed = e.sp;
        } else if (e.k === 'coin') {
          e.used = true;
          if (e.ci >= 0 && e.ci < 3 && !this.coinsGot[e.ci]) {
            this.coinsGot[e.ci] = true;
            if (e.draw) e.draw.hidden = true;
            if (this.hooks.onCoins) this.hooks.onCoins(this.coinsGot.slice());
          }
        }
      }
    }

    _usePortal(e) {
      if (e.nm === 'teleport') {
        e.used = true;
        if (e.partner) { this.y = e.partner.y; e.partner.used = true; }
        return;
      }
      e.used = true;
      if (!e.nm) return;
      if (e.nm === 'grav') {
        this.gdir = e.val;
        if (this.mode === 'cube' || this.mode === 'robot' || this.mode === 'ball') { /* keep vy */ }
      } else if (e.nm === 'mode') {
        if (this.mode !== e.val) {
          this.mode = e.val;
          if (e.val === 'ship' || e.val === 'swing') this.vy = Math.max(-7.5, Math.min(9.4, this.vy));
          if (e.val === 'wave') this.vy = (this.holding ? 1 : -1) * SPEEDS[this.speed] * this.gdir;
        }
      } else if (e.nm === 'size') {
        this.size = e.val;
      } else if (e.nm === 'dual') {
        this.dualOn = e.val;
      }
    }

    _usePad(e) {
      e.used = true;
      const g = this.gdir, J = JUMP;
      this.grounded = false;
      if (e.type === 'yellow') this.vy = g * J * 1.2;
      else if (e.type === 'pink') this.vy = g * J * 0.95;
      else if (e.type === 'red') this.vy = g * J * 1.45;
      else if (e.type === 'blue') { this.gdir = -this.gdir; this.vy = this.gdir * J * 1.2; }
      if (this.mode === 'cube' || this.mode === 'ball' || this.mode === 'robot' || this.mode === 'spider') this.grounded = false;
    }

    _useOrb(e) {
      e.used = true;
      const g = this.gdir, J = JUMP;
      if (e.type === 'yellow' || e.type === 'dash') this.vy = g * J * (e.type === 'dash' ? 1.15 : 1.0);
      else if (e.type === 'pink') this.vy = g * J * 0.78;
      else if (e.type === 'red') this.vy = g * J * 1.4;
      else if (e.type === 'blue') { this.gdir = -this.gdir; this.vy = this.gdir * J; }
      else if (e.type === 'spider') { if (this.mode === 'spider') { this.gdir = -this.gdir; this.vy = 0; } else this.vy = g * J; }
      this.grounded = false;
    }

    _updateRotation() {
      const g = this.gdir;
      const m = this.mode;
      if (m === 'ship' || m === 'swing') {
        const tilt = Math.max(-38, Math.min(38, -this.vy * 3.6 * g * (g > 0 ? 1 : -1)));
        this.rot = tilt;
      } else if (m === 'wave') {
        this.rot = (this.holding ? -1 : 1) * 45 * g;
      } else if (m === 'ufo' || m === 'robot' || m === 'spider' || m === 'cube' || m === 'ball') {
        if (this.grounded) {
          // snap to nearest 90
          const q = Math.round(this.rot / 90) * 90;
          this.rot += (q - this.rot) * 0.45;
          if (Math.abs(q - this.rot) < 1) this.rot = q;
        } else {
          const rate = m === 'ball' ? 9 : m === 'robot' ? 6 : 5.2;
          this.rot += rate * g;
        }
      }
    }

    _spawnTrail() {
      if (this.mode === 'wave') return;
      if (this.tick % 2 !== 0) return;
      const t = this.trail;
      if (t.length > 60) return;
      t.push({
        x: this.x - 12 * this.size, y: this.y, vy: 0,
        life: 1, max: 0.45, size: (this.mode === 'ship' ? 16 : 20) * this.size,
      });
    }
    _updateParticles() {
      for (let i = this.trail.length - 1; i >= 0; i--) {
        const p = this.trail[i];
        p.life -= 1 / 60 / p.max;
        if (p.life <= 0) this.trail.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx; p.y += p.vy; p.vy -= 0.5; p.life -= 1 / 60;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }
    _explode() {
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 6;
        this.particles.push({
          x: this.x, y: this.y, vx: Math.cos(a) * sp, vy: Math.abs(Math.sin(a)) * sp * 0.8,
          life: 0.5 + Math.random() * 0.35, size: 6 + Math.random() * 9,
        });
      }
      if (this.hooks.onDeath) { /* handled in _die */ }
    }

    // ---------- rendering ----------
    render(r, dt) {
      const lvl = this.lvl;
      if (!lvl) return;
      const camX = this.camX, camY = this.camY;
      const vw = this.viewW, vh = VIEW_H;
      r.setView(camX, camY, vw, vh);
      r.clear(this.bg[0], this.bg[1], this.bg[2]);

      // ground fill
      const gy0 = Math.max(camY, -4000), gy1 = Math.min(camY + vh, 0);
      if (gy1 > gy0) {
        r.rect(camX - 10, gy0, camX + vw + 10, gy1, this.ground[0], this.ground[1], this.ground[2], 1);
      }
      // ground line
      if (camY < 6 && camY + vh > -6) {
        r.rect(camX - 10, -2.5, camX + vw + 10, 2.5, 1, 1, 1, 1);
      }

      const x0 = camX - 70, x1 = camX + vw + 70;
      const y0 = camY - 90, y1 = camY + vh + 90;

      // draw layers
      for (let L = 0; L < 3; L++) {
        const arr = lvl.layers[L];
        // binary search first with x >= x0
        let lo = 0, hi = arr.length;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid].x < x0) lo = mid + 1; else hi = mid; }
        for (let i = lo; i < arr.length; i++) {
          const d = arr[i];
          if (d.x > x1) break;
          if (d.hidden) continue;
          if (d.y < y0 - 120 || d.y > y1 + 120) continue;
          r.sprite(d.f, d.x, d.y, d.w * d.sx, d.h * d.sy, d.r, d.fx, d.fy, 1, 1, 1, 1);
        }
        // player & particles drawn after layer 1 (above main objects but below glow)
        if (L === 1) {
          this._renderPlayer(r);
          this._renderParticles(r);
        }
      }
      r.end();
    }

    _renderPlayer(r) {
      if (this.dead) return;
      const sz = this.size;
      const m = this.mode;
      let key = this.iconFrames[m] || this.iconFrames.cube;
      if (!key) return;
      const fr = this.atlas.frames[key];
      let sc = sz;
      let rot = this.rot;
      if (m === 'ship') sc = sz * 1.15;
      else if (m === 'ufo') sc = sz * 1.1;
      else if (m === 'wave') sc = sz * 1.0;
      else if (m === 'ball') { rot = this.rot * 1.0; }
      // trail (ship flame / wave laser / cube dust)
      const col = [0.12, 0.98, 0.18];
      // ship/wave flame trail
      if (m === 'ship' || m === 'wave' || m === 'swing') {
        for (let i = 0; i < 3; i++) {
          const off = 10 + i * 9;
          const tx = this.x - off * (m === 'wave' ? 1 : 1);
          const ty = this.y - (m === 'wave' ? this.vy * (off / 6) * 0.6 : 0);
          r.rect(tx - 5, ty - 5, tx + 5, ty + 5, col[0], col[1], col[2], 0.45 - i * 0.12);
        }
      }
      r.sprite(key, this.x, this.y, fr.w * sc, fr.h * sc, rot, false, false, col[0], col[1], col[2], 1);
    }

    _renderParticles(r) {
      // trail
      for (let i = 0; i < this.trail.length; i++) {
        const p = this.trail[i];
        const s = p.size * (0.4 + 0.6 * p.life) / 2;
        r.rect(p.x - s, p.y - s, p.x + s, p.y + s, 0.85, 1, 0.85, p.life * 0.5);
      }
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const s = p.size / 2;
        r.rect(p.x - s, p.y - s, p.x + s, p.y + s, 0.9, 0.95, 1, Math.min(1, p.life * 2));
      }
    }
  }

  GDR.Game = Game;
  GDR.PHYS = { GRAV, JUMP, TERM, SPEEDS, SPEED_DATA };
})();
