(function () {
  'use strict';
  const GDR = (window.GDR = window.GDR || {});

  // ---------------- Atlas: frame table + image loader ----------------
  class Atlas {
    constructor() {
      this.frames = {};        // name -> {w,h, sd:{sheet,x,y,w,h,rot}, hd:{...}}
      this.sheets = [];        // e.g. ["GJ_GameSheet.png", ...]
      this.base = '';
      this._img = new Map();   // path -> {img, ready, failed, cbs:[]}
    }

    async load(atlasUrl, baseUrl) {
      this.base = baseUrl || '';
      const a = await fetch(atlasUrl).then((r) => r.json());
      this.sheets = a.sheets.slice();
      this.frames = {};
      for (const k in a.frames) {
        const v = a.frames[k];
        this.frames[k] = {
          w: v[0], h: v[1],
          sd: v[2] >= 0 ? { sheet: v[2], x: v[3], y: v[4], w: v[5], h: v[6], rot: v[7] } : null,
          hd: v[8] >= 0 ? { sheet: v[8], x: v[9], y: v[10], w: v[11], h: v[12], rot: v[13] } : null,
        };
      }
    }

    // Register a frame manually (used for icon plist frames)
    addFrame(name, logicalW, logicalH, sheetPath, rect) {
      this.frames[name] = {
        w: logicalW, h: logicalH,
        sd: null,
        hd: { sheetPath, x: rect.x, y: rect.y, w: rect.w, h: rect.h, rot: rect.rot ? 1 : 0 },
      };
    }

    img(path) {
      let e = this._img.get(path);
      if (!e) {
        e = { img: new Image(), ready: false, failed: false, cbs: [] };
        this._img.set(path, e);
        e.img.onload = () => {
          e.ready = true;
          const cbs = e.cbs; e.cbs = [];
          for (const cb of cbs) { try { cb(e.img); } catch (err) { console.warn(err); } }
        };
        e.img.onerror = () => {
          e.failed = true;
          console.warn('img fail', path);
          e.cbs = [];
        };
        e.img.src = path;
      }
      return e;
    }

    imgWhen(path, cb) {
      const e = this.img(path);
      if (e.ready) { cb(e.img); return; }
      if (!e.failed) e.cbs.push(cb);
    }

    // Best source for drawing: HD if present else SD
    src(frame) {
      if (!frame) return null;
      if (frame.hd) {
        const r = frame.hd;
        const path = r.sheetPath || (this.base + this.sheets[r.sheet]);
        return { path, x: r.x, y: r.y, w: r.w, h: r.h, rot: r.rot, lw: frame.w, lh: frame.h };
      }
      if (frame.sd) {
        const r = frame.sd;
        const path = this.base + this.sheets[r.sheet];
        return { path, x: r.x, y: r.y, w: r.w, h: r.h, rot: r.rot, lw: frame.w, lh: frame.h };
      }
      return null;
    }

    // Draw a sprite frame into a 2D canvas, scaled to dest rect (dx,dy,dw,dh), centered fit.
    // Returns true if drawn immediately (image ready), false if waiting for load.
    draw2d(ctx, frameName, dx, dy, dw, dh) {
      const frame = this.frames[frameName];
      const s = this.src(frame);
      if (!s) return true;
      const e = this.img(s.path);
      if (!e.ready) {
        if (!e.failed) e.cbs.push(() => { try { this.draw2d(ctx, frameName, dx, dy, dw, dh); GDR.Atlas.onAsyncDraw && GDR.Atlas.onAsyncDraw(); } catch (err) {} });
        return false;
      }
      const im = e.img;
      ctx.save();
      // Fit frame's logical aspect into dest rect
      const sc = Math.min(dw / s.lw, dh / s.lh);
      const w = s.lw * sc, h = s.lh * sc;
      const cx = dx + dw / 2, cy = dy + dh / 2;
      ctx.translate(cx, cy);
      ctx.imageSmoothingEnabled = true;
      if (s.rot) {
        // TexturePacker/cocos rotated frame: logical size is (s.w, s.h); the physical
        // atlas region is stored rotated 90deg clockwise, i.e. width=s.h, height=s.w.
        // Rotate canvas CCW by 90deg so the region renders upright.
        ctx.rotate(-Math.PI / 2);
        // local +x maps to screen up (display height h), local +y maps to screen right (display width w)
        ctx.drawImage(im, s.x, s.y, s.h, s.w, -h / 2, -w / 2, h, w);
      } else {
        ctx.drawImage(im, s.x, s.y, s.w, s.h, -w / 2, -h / 2, w, h);
      }
      ctx.restore();
      return true;
    }
  }

  // ---------------- Simple XML plist parser for icon sheets ----------------
  function parsePlistFrames(xmlText) {
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    const out = {};
    const dicts = doc.querySelectorAll('plist > dict > key');
    // find top-level "frames" dict
    let framesDict = null;
    for (const k of dicts) {
      if (k.textContent.trim() === 'frames') { framesDict = k.nextElementSibling; break; }
    }
    if (!framesDict) return out;
    const kids = framesDict.children;
    for (let i = 0; i < kids.length; i += 2) {
      const name = kids[i].textContent.trim();
      const d = kids[i + 1];
      const rec = {};
      const dk = d.children;
      for (let j = 0; j < dk.length; j += 2) {
        const key = dk[j].textContent.trim();
        let val = dk[j + 1];
        if (val.tagName === 'string') rec[key] = val.textContent;
        else if (val.tagName === 'true' || val.tagName === 'false') rec[key] = val.tagName === 'true';
        else rec[key] = val.textContent;
      }
      out[name] = rec;
    }
    return out;
  }
  function parseNums(s) {
    const m = String(s).match(/-?\d+(\.\d+)?/g);
    return m ? m.map(Number) : [];
  }

  // Load an icon spritesheet (HD plist) and register its frames
  async function loadIconSheet(atlas, name) {
    const url = atlas.base + 'icons/' + name + '-hd.plist';
    let txt;
    try {
      const r = await fetch(url);
      if (!r.ok) throw 0;
      txt = await r.text();
    } catch (e) {
      // fallback to SD plist
      try {
        const r = await fetch(atlas.base + 'icons/' + name + '.plist');
        txt = await r.text();
        const fr = parsePlistFrames(txt);
        for (const k in fr) {
          if (atlas.frames[k]) continue;
          const tr = parseNums(fr[k].textureRect);
          const ss = parseNums(fr[k].spriteSize);
          atlas.addFrame(k, ss[0], ss[1], atlas.base + 'icons/' + name + '.png',
            { x: tr[0], y: tr[1], w: tr[2], h: tr[3], rot: fr[k].textureRotated });
        }
      } catch (e2) { console.warn('icon sheet missing', name); }
      return;
    }
    const fr = parsePlistFrames(txt);
    for (const k in fr) {
      if (atlas.frames[k]) continue;
      const tr = parseNums(fr[k].textureRect);
      const ss = parseNums(fr[k].spriteSize);
      atlas.addFrame(k, Math.round(ss[0] / 2), Math.round(ss[1] / 2), atlas.base + 'icons/' + name + '-hd.png',
        { x: tr[0], y: tr[1], w: tr[2], h: tr[3], rot: fr[k].textureRotated });
    }
  }

  GDR.Atlas = Atlas;
  GDR.loadIconSheet = loadIconSheet;
  GDR.iconSheets = ['player_01', 'ship_01', 'bird_01', 'dart_01', 'robot_01', 'spider_01', 'swing_01', 'player_ball_01'];

  // ---------------- WebGL Sprite Renderer ----------------
  const VS = `
    attribute vec2 a_pos; attribute vec2 a_uv; attribute vec4 a_col;
    uniform vec4 u_view;
    varying vec2 v_uv; varying vec4 v_col;
    void main(){
      vec2 n = (a_pos - u_view.xy) / u_view.zw * 2.0 - 1.0;
      gl_Position = vec4(n, 0.0, 1.0);
      v_uv = a_uv; v_col = a_col;
    }`;
  const FS = `
    precision mediump float;
    varying vec2 v_uv; varying vec4 v_col;
    uniform sampler2D u_tex;
    void main(){
      vec4 c = texture2D(u_tex, v_uv);
      gl_FragColor = vec4(c.rgb * v_col.rgb * v_col.a, c.a * v_col.a);
    }`;

  class Renderer {
    constructor(canvas, atlas) {
      this.canvas = canvas;
      this.atlas = atlas;
      this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' })
        || canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false });
      this.gl2 = !!(window.WebGL2RenderingContext && this.gl instanceof WebGL2RenderingContext);
      this.tex = new Map(); // path -> {tex,w,h,ready,failed}
      this._init();
    }

    _init() {
      const gl = this.gl;
      const mk = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
        return s;
      };
      const p = gl.createProgram();
      gl.attachShader(p, mk(gl.VERTEX_SHADER, VS));
      gl.attachShader(p, mk(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
      this.prog = p;
      this.aPos = gl.getAttribLocation(p, 'a_pos');
      this.aUv = gl.getAttribLocation(p, 'a_uv');
      this.aCol = gl.getAttribLocation(p, 'a_col');
      this.uView = gl.getUniformLocation(p, 'u_view');
      this.uTex = gl.getUniformLocation(p, 'u_tex');

      this.buf = gl.createBuffer();
      this.stride = 8;
      this.maxQuads = 8000;
      this.verts = new Float32Array(this.maxQuads * 6 * 8);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      gl.bufferData(gl.ARRAY_BUFFER, this.verts.byteLength, gl.DYNAMIC_DRAW);

      this.curTex = null;
      this.nverts = 0;
      this.batches = 0;
      this.sprites = 0;
      this.view = { x: 0, y: 0, w: 640, h: 320 };
    }

    resize(w, h, dpr) {
      const c = this.canvas;
      const pw = Math.max(1, Math.round(w * dpr)), ph = Math.max(1, Math.round(h * dpr));
      if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
      this.gl.viewport(0, 0, pw, ph);
    }

    setView(x, y, w, h) { this.view.x = x; this.view.y = y; this.view.w = w; this.view.h = h; }

    clear(r, g, b) {
      const gl = this.gl;
      gl.clearColor(r, g, b, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }

    _getTex(path) {
      let e = this.tex.get(path);
      if (!e) {
        e = { tex: null, ready: false, failed: false };
        this.tex.set(path, e);
        const im = this.atlas.img(path);
        const setup = (img) => {
          if (e.failed) return;
          e.imgW = img.naturalWidth || img.width;
          e.imgH = img.naturalHeight || img.height;
          const gl = this.gl;
          const t = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          if (this.gl2) {
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.generateMipmap(gl.TEXTURE_2D);
          } else {
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          }
          e.tex = t; e.ready = true;
        };
        if (im.ready) setup(im.img);
        else im.cbs.push(setup);
      }
      return e;
    }

    begin() {
      this.nverts = 0; this.curTex = null; this.batches = 0; this.sprites = 0;
      const gl = this.gl;
      gl.useProgram(this.prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(this.uTex, 0);
      gl.uniform4f(this.uView, this.view.x, this.view.y, this.view.w, this.view.h);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.DEPTH_TEST);
    }

    _flush() {
      if (this.nverts === 0) return;
      const gl = this.gl;
      if (!this.curTex) { this.nverts = 0; return; }
      gl.bindTexture(gl.TEXTURE_2D, this.curTex);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.verts.subarray(0, this.nverts * 8));
      gl.enableVertexAttribArray(this.aPos);
      gl.enableVertexAttribArray(this.aUv);
      gl.enableVertexAttribArray(this.aCol);
      gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, 32, 0);
      gl.vertexAttribPointer(this.aUv, 2, gl.FLOAT, false, 32, 8);
      gl.vertexAttribPointer(this.aCol, 4, gl.FLOAT, false, 32, 16);
      gl.drawArrays(gl.TRIANGLES, 0, this.nverts);
      this.batches++;
      this.nverts = 0;
    }

    // Draw sprite by frame name. cx,cy = center in world; w,h = display size (0 -> logical);
    // rotDeg = clockwise screen rotation; fx,fy flip booleans; color r,g,b (0..1) tint + alpha
    sprite(frameName, cx, cy, w, h, rotDeg, fx, fy, r, g, b, a) {
      const s = this.atlas.src(this.atlas.frames[frameName]);
      if (!s) return;
      const e = this._getTex(s.path);
      if (!e.ready) return;
      if (e.tex !== this.curTex) { this._flush(); this.curTex = e.tex; }
      if (!e.imgW) return;
      if (w == null || w <= 0) w = s.lw;
      if (h == null || h <= 0) h = s.lh;
      if (r == null) { r = 1; g = 1; b = 1; a = 1; }
      const hw = w / 2, hh = h / 2;
      const ang = -(rotDeg || 0) * Math.PI / 180;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const fxs = fx ? -1 : 1, fys = fy ? -1 : 1;
      const tw = e.imgW, th = e.imgH;
      const rw = s.w, rh = s.h;
      // texture-space inset to avoid bleeding
      const ins = 0.5;
      // corners in local unflipped coords: TL(-hw, +hh), TR(hw, +hh), BR(hw, -hh), BL(-hw, -hh)
      const uvs = this._uvTmp || (this._uvTmp = new Float32Array(8));
      const corners = [[-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh], [-hw, hh], [hw, -hh]];
      const v = this.verts;
      let n = this.nverts * 8;
      for (let i = 0; i < 6; i++) {
        const lx0 = corners[i][0], ly0 = corners[i][1];
        // texture qx (0..1 left->right), qy (0..1 top->bottom)
        const qx = (lx0 / hw + 1) / 2;
        const qy = (1 - ly0 / hh) / 2;
        let u, vv;
        if (s.rot) {
          // physical region at (x,y) has width=s.h, height=s.w, rotated 90deg CW
          u = (s.x + ins + (1 - qy) * (s.h - 2 * ins)) / tw;
          vv = (s.y + ins + qx * (s.w - 2 * ins)) / th;
        } else {
          u = (s.x + ins + qx * (rw - 2 * ins)) / tw;
          vv = (s.y + ins + qy * (rh - 2 * ins)) / th;
        }
        const lx = lx0 * fxs, ly = ly0 * fys;
        const wx = cx + lx * ca - ly * sa;
        const wy = cy + lx * sa + ly * ca;
        v[n++] = wx; v[n++] = wy; v[n++] = u; v[n++] = vv;
        v[n++] = r; v[n++] = g; v[n++] = b; v[n++] = a;
      }
      this.nverts += 6;
      this.sprites++;
      if (this.nverts + 6 > this.maxQuads * 6) this._flush();
    }

    _white() {
      if (this._wt) return this._wt;
      const gl = this.gl;
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      this._wt = t;
      return t;
    }

    rect(x0, y0, x1, y1, r, g, b, a) {
      const t = this._white();
      if (t !== this.curTex) { this._flush(); this.curTex = t; }
      const v = this.verts;
      let n = this.nverts * 8;
      const r0 = r == null ? 1 : r, g0 = g == null ? 1 : g, b0 = b == null ? 1 : b, a0 = a == null ? 1 : a;
      const pts = [[x0, y0, 0, 0], [x1, y0, 1, 0], [x1, y1, 1, 1], [x0, y0, 0, 0], [x1, y1, 1, 1], [x0, y1, 0, 1]];
      for (let i = 0; i < 6; i++) {
        v[n++] = pts[i][0]; v[n++] = pts[i][1]; v[n++] = pts[i][2]; v[n++] = pts[i][3];
        v[n++] = r0; v[n++] = g0; v[n++] = b0; v[n++] = a0;
      }
      this.nverts += 6;
      if (this.nverts + 6 > this.maxQuads * 6) this._flush();
    }

    end() { this._flush(); this.curTex = null; }
  }

  GDR.Renderer = Renderer;
})();
