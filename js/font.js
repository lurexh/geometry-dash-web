(function () {
  'use strict';
  const GDR = (window.GDR = window.GDR || {});

  function parseFnt(txt) {
    const font = { lineH: 32, base: 0, page: null, chars: {} };
    for (const raw of txt.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      const sp = line.indexOf(' ');
      const tag = sp < 0 ? line : line.slice(0, sp);
      const kv = {};
      if (sp > 0) {
        const re = /(\w+)=("[^"]*"|\S+)/g;
        let m;
        while ((m = re.exec(line.slice(sp + 1)))) {
          let v = m[2];
          if (v[0] === '"') v = v.slice(1, -1);
          kv[m[1]] = v;
        }
      }
      if (tag === 'common') {
        font.lineH = parseFloat(kv.lineHeight) || 32;
        font.base = parseFloat(kv.base) || font.lineH;
      } else if (tag === 'page') {
        font.page = kv.file;
      } else if (tag === 'char') {
        font.chars[parseInt(kv.id, 10)] = {
          x: +kv.x, y: +kv.y, w: +kv.width, h: +kv.height,
          xoff: +kv.xoffset, yoff: +kv.yoffset, adv: +kv.xadvance,
        };
      }
    }
    return font;
  }

  class BMFont {
    constructor(name, at, font, scale) {
      this.name = name;
      this.at = at;
      this.f = font;
      this.scale = scale;
      this.logicalLineH = font.lineH / scale;
      this.base = font.base / scale;
      this.imgPath = at.base + font.page;
    }

    measure(text, size) {
      const s = size / this.logicalLineH;
      let maxW = 0;
      for (const line of String(text).split('\n')) {
        let w = 0;
        for (const ch of line) {
          const c = this.f.chars[ch.codePointAt(0)] || this.f.chars[63];
          if (c) w += c.adv / this.scale;
        }
        maxW = Math.max(maxW, w * s);
      }
      return maxW;
    }

    // Returns {canvas, ready} ; canvas is drawn immediately if image is loaded.
    render(text, opts) {
      opts = opts || {};
      const size = opts.size || 32;
      const s = size / this.logicalLineH;
      const IS = opts.ss || 2;
      const k = s * IS;                       // font px -> canvas px
      const lines = String(text).split('\n');
      const lineHcss = size * 1.2;
      const maxW = this.measure(text, size);
      const pad = Math.max(2, Math.ceil(size * 0.1));
      const cssW = Math.max(1, Math.ceil(maxW + pad * 2));
      const cssH = Math.ceil(lineHcss * lines.length + pad * 2);
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.ceil(cssW * IS));
      cv.height = Math.max(1, Math.ceil(cssH * IS));
      cv.style.width = cssW + 'px';
      cv.style.height = cssH + 'px';
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      const e = this.at.img(this.imgPath);

      const paint = () => {
        ctx.clearRect(0, 0, cv.width, cv.height);
        if (!e.ready) return;
        const img = e.img;
        let top = pad * IS;
        for (const line of lines) {
          let lw = 0;
          const chars = [];
          for (const ch of line) {
            const c = this.f.chars[ch.codePointAt(0)] || this.f.chars[63];
            if (c) { chars.push(c); lw += c.adv / this.scale; }
          }
          let x = pad * IS;
          if (opts.align === 'center') x += ((maxW - lw) * s * IS) / 2;
          else if (opts.align === 'right') x += (maxW - lw) * s * IS;
          for (const c of chars) {
            if (c.w > 0 && c.h > 0) {
              ctx.drawImage(img, c.x, c.y, c.w, c.h,
                x + (c.xoff / this.scale) * k, top + (c.yoff / this.scale) * k,
                c.w * k, c.h * k);
            }
            x += (c.adv / this.scale) * k;
          }
          top += lineHcss * IS;
        }
        cv.dataset.ready = '1';
      };
      if (e.ready) paint();
      else if (!e.failed) e.cbs.push(paint);
      return cv;
    }
  }

  const Fonts = {
    cache: {},
    async load(atlas, base) {
      base = base || 'assets/';
      const names = ['bigFont', 'goldFont', 'chatFont'];
      await Promise.all(names.map(async (name) => {
        let txt = null, scale = 2;
        try {
          const r = await fetch(base + name + '-hd.fnt');
          if (r.ok) { txt = await r.text(); scale = 2; }
        } catch (e) {}
        if (!txt) {
          try {
            const r = await fetch(base + name + '.fnt');
            if (r.ok) { txt = await r.text(); scale = 1; }
          } catch (e) {}
        }
        if (!txt) return;
        const f = parseFnt(txt);
        if (!f.page) return;
        const bm = new BMFont(name, atlas, f, scale);
        Fonts.cache[name] = bm;
        await new Promise((res) => {
          const e = atlas.img(bm.imgPath);
          if (e.ready || e.failed) return res();
          e.cbs.push(() => res());
          setTimeout(res, 5000);
          const t = setInterval(() => { if (e.ready || e.failed) { clearInterval(t); res(); } }, 100);
        });
      }));
    },

    draw(text, opts) {
      opts = opts || {};
      const bm = Fonts.cache[opts.font || 'bigFont'];
      if (bm) return bm.render(text, opts);
      const cv = document.createElement('canvas');
      const size = opts.size || 32;
      cv.width = 600; cv.height = Math.ceil(size * 1.4);
      const ctx = cv.getContext('2d');
      ctx.font = 'bold ' + size + 'px sans-serif';
      ctx.fillStyle = opts.color || '#fff';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 4, cv.height / 2);
      const w = Math.min(600, ctx.measureText(text).width + 8);
      cv.style.width = w + 'px';
      return cv;
    },

    // draw text into an existing canvas element (in place)
    setText(canvasEl, text, opts) {
      opts = opts || {};
      const bm = Fonts.cache[opts.font || 'bigFont'];
      const sz = opts.size || 32;
      if (!bm) return canvasEl;
      const maxW = bm.measure(text, sz);
      const lines = String(text).split('\n');
      const lineH = sz * 1.2;
      const pad = Math.max(2, Math.ceil(sz * 0.1));
      const cssW = Math.ceil(maxW + pad * 2), cssH = Math.ceil(lineH * lines.length + pad * 2);
      const IS = 2, k = (sz / bm.logicalLineH) * IS;
      canvasEl.width = Math.ceil(cssW * IS);
      canvasEl.height = Math.ceil(cssH * IS);
      canvasEl.style.width = cssW + 'px';
      canvasEl.style.height = cssH + 'px';
      const ctx = canvasEl.getContext('2d');
      const paint = () => {
        ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
        const e = bm.at.img(bm.imgPath);
        if (!e.ready) return;
        const img = e.img;
        let top = pad * IS;
        for (const line of lines) {
          let lw = 0;
          const chars = [];
          for (const ch of line) {
            const c = bm.f.chars[ch.codePointAt(0)] || bm.f.chars[63];
            if (c) { chars.push(c); lw += c.adv / bm.scale; }
          }
          let x = pad * IS;
          if (opts.align === 'center') x += ((maxW - lw) * (sz / bm.logicalLineH) * IS) / 2;
          else if (opts.align === 'right') x += (maxW - lw) * (sz / bm.logicalLineH) * IS;
          for (const c of chars) {
            if (c.w > 0 && c.h > 0) {
              ctx.drawImage(img, c.x, c.y, c.w, c.h,
                x + (c.xoff / bm.scale) * k, top + (c.yoff / bm.scale) * k,
                c.w * k, c.h * k);
            }
            x += (c.adv / bm.scale) * k;
          }
          top += lineH * IS;
        }
      };
      paint();
      const e = bm.at.img(bm.imgPath);
      if (!e.ready && !e.failed) e.cbs.push(paint);
      return canvasEl;
    },

    el(text, opts) {
      const cv = Fonts.draw(text, opts || {});
      cv.className = 'bm' + (opts && opts.cls ? ' ' + opts.cls : '');
      return cv;
    },
  };

  GDR.Fonts = Fonts;
})();
