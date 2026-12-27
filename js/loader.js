(function () {
  'use strict';
  const GDR = (window.GDR = window.GDR || {});
  const CACHE_NAME = 'gd-web-assets-v1';

  function guessType(f) {
    const s = f.toLowerCase();
    if (s.endsWith('.json') || s.endsWith('.plist')) return 'application/json';
    if (s.endsWith('.png') || s.endsWith('.jpg')) return 'image/png';
    if (s.endsWith('.mp3')) return 'audio/mpeg';
    if (s.endsWith('.ogg')) return 'audio/ogg';
    if (s.endsWith('.fnt') || s.endsWith('.txt') || s.endsWith('.xml')) return 'text/plain';
    return 'application/octet-stream';
  }

  const Loader = {
    cacheName: CACHE_NAME,
    cache: null,

    async openCache() {
      if (this.cache) return this.cache;
      if (!('caches' in window)) return null;
      try {
        this.cache = await caches.open(CACHE_NAME);
        return this.cache;
      } catch (e) {
        return null;
      }
    },

    // Download + store every url in list into Cache API, with progress callback.
    async ensureCached(list, onProgress, concurrency) {
      const total = list.length;
      let done = 0, bytes = 0;
      const cache = await this.openCache();
      const queue = list.slice();
      const N = concurrency || 12;
      let lastEmit = 0;

      const emit = (force) => {
        if (!onProgress) return;
        const now = (performance && performance.now) ? performance.now() : Date.now();
        if (force || now - lastEmit > 40 || done === total) {
          lastEmit = now;
          try { onProgress(done, total, bytes); } catch (e) {}
        }
      };

      const worker = async () => {
        while (queue.length) {
          const f = queue.shift();
          try {
            let hit = null;
            if (cache) {
              try { hit = await cache.match(f); } catch (e) {}
            }
            if (hit) {
              try {
                const b = await hit.arrayBuffer();
                bytes += b.byteLength;
              } catch (e) {}
            } else {
              const r = await fetch(f, { cache: 'force-cache' });
              if (r.ok) {
                const buf = await r.arrayBuffer();
                bytes += buf.byteLength;
                if (cache) {
                  const ct = r.headers.get('content-type') || guessType(f);
                  try {
                    await cache.put(f, new Response(buf, { headers: { 'Content-Type': ct } }));
                  } catch (e) {}
                }
              }
            }
          } catch (e) {
            console.warn('load fail', f, e);
          }
          done++;
          emit(false);
        }
      };

      const ws = [];
      for (let i = 0; i < N; i++) ws.push(worker());
      await Promise.all(ws);
      emit(true);
      return { total, bytes };
    },

    async loadAll(onProgress) {
      const manifest = await fetch('assets/manifest.json').then((r) => r.json());
      const files = Array.isArray(manifest) ? manifest : manifest.files;
      return this.ensureCached(files, onProgress, 12);
    },
  };

  GDR.Loader = Loader;
})();
