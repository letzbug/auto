/* =========================================================================
   EAU DE PÉTROLE — Médias de la démo
   - Les fichiers déposés dans le Garage (photos, voix, logos) sont stockés
     localement dans IndexedDB du navigateur. En production : Supabase Storage.
   - Silhouettes vectorielles génériques quand aucune photo n'existe.
   - Piste audio synthétique pour démontrer le lecteur (pas la voix de Luca).
   ========================================================================= */
window.EDP = window.EDP || {};

(function (EDP) {
  'use strict';
  const U = EDP.util;
  const M = {};
  const DB = 'edp-maison-media-v5';
  const STORE = 'blobs';
  const urlCache = new Map();

  /* ---------------- IndexedDB ---------------- */
  let dbPromise = null;
  function db() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('indexedDB indisponible'));
    if (!dbPromise) {
      dbPromise = new Promise((res, rej) => {
        const r = indexedDB.open(DB, 1);
        r.onupgradeneeded = () => r.result.createObjectStore(STORE);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    }
    return dbPromise;
  }
  function tx(mode, fn) {
    return db().then((d) => new Promise((res, rej) => {
      const t = d.transaction(STORE, mode); const s = t.objectStore(STORE);
      const out = fn(s);
      t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
      t.onerror = () => rej(t.error);
    }));
  }
  M.put = async (blob) => { if(!DEMO)return EDP.cloud.upload(blob); const id = U.uid('m'); await tx('readwrite', (s) => s.put(blob, id)); return `idb:${id}`; };
  M.get = (ref) => tx('readonly', (s) => s.get(ref.slice(4)));
  M.remove = (ref) => (ref && ref.startsWith('idb:') ? tx('readwrite', (s) => s.delete(ref.slice(4))) : Promise.resolve());
  M.clearAll = () => tx('readwrite', (s) => s.clear()).catch(() => null);

  /* Résout une référence (idb:…, data:, https:) en URL utilisable */
  M.url = async (ref) => {
    if (!ref) return null;
    if (window.STOCK && Object.hasOwn(STOCK,ref)) return STOCK[ref];
    if(ref.startsWith('sbm:'))return EDP.cloud.url(ref);
    if (!ref.startsWith('idb:')) return (/^(?:data:(?:image|audio)\/|blob:|https:\/\/static\.wixstatic\.com\/)/.test(ref)?ref:null);
    if (urlCache.has(ref)) return urlCache.get(ref);
    try {
      const blob = await M.get(ref);
      if (!blob) return null;
      const u = URL.createObjectURL(blob); urlCache.set(ref, u); return u;
    } catch (e) { return null; }
  };

  /* Remplit les éléments marqués data-media="ref" (img, audio, source) */
  M.hydrate = (root = document) => {
    U.$$('[data-media]', root).forEach(async (el) => {
      const ref = el.dataset.media; el.removeAttribute('data-media');
      const u = await M.url(ref);
      if (u) el.src = u; else if (el.dataset.fallback) el.src = el.dataset.fallback;
    });
  };

  /* Plaque typographique : remplace toute voiture dessinée quand il n'y a pas encore de photo */
  const plateCache = new Map();
  M.plate = (v = {}) => {
    const key = `${v.make}|${v.model}`;
    if (plateCache.has(key)) return plateCache.get(key);
    const e = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const model = String(v.model || '').length > 22 ? `${String(v.model).slice(0, 21)}…` : v.model;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><defs>
<radialGradient id="g" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#1b3d60"/><stop offset=".7" stop-color="#162f4c"/><stop offset="1" stop-color="#0d2542"/></radialGradient></defs>
<rect width="600" height="400" fill="url(#g)"/>
<line x1="250" y1="140" x2="350" y2="140" stroke="#90bfaa" stroke-opacity=".6"/>
<text x="300" y="186" text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-size="20" fill="#b6aa94">${e(v.make)}</text>
<text x="300" y="232" text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-size="34" fill="#ece4d2">${e(model)}</text>
<text x="300" y="286" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="13" letter-spacing="1" fill="#c7d7e4">Photographie à venir</text></svg>`;
    const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg).replace(/'/g, '%27')}`;
    plateCache.set(key, uri); return uri;
  };

  /* Vraie photo (et non silhouette de démonstration) */
  M.isPhoto = (p) => !!(p && !p.placeholder);

  /* Image avec repli automatique sur la silhouette si le fichier distant échoue */
  M.imgAttrs = (photo, vehicle, size = 'web') => {
    const fb = M.plate(vehicle).replace(/'/g, '%27');
    if (!photo) return `src="${fb}"`;
    const src = size === 'thumb' ? (photo.thumb || photo.src) : photo.src;
    if(window.STOCK&&Object.hasOwn(STOCK,src))return `src="${STOCK[src]}"`;
    if (src.startsWith('idb:')||src.startsWith('sbm:')) return `src="${fb}" data-media="${U.esc(src)}" data-fallback="${fb}"`;
    return `src="${U.esc(src)}" data-fallback="${fb}"`;
  };

  /* ---------------- Silhouettes génériques ----------------
     Profils latéraux dessinés pour ce projet ; volontairement génériques,
     ils ne reproduisent aucun modèle. Gabarit : viewBox 400×150. */
  const W = { std: [[92, 118, 21], [308, 118, 21]], petite: [[134, 118, 18], [268, 118, 18]], tt: [[92, 114, 24], [310, 114, 24]] };
  const SHAPES = {
    coupe: {
      body: 'M30 116C24 106 26 93 40 89L70 85C98 73 128 60 158 56L204 55C222 56 238 70 252 83L330 88C356 90 371 97 374 108L373 116L334 116A26 26 0 0 0 282 116L118 116A26 26 0 0 0 66 116Z',
      glass: 'M102 82C126 69 146 62 166 61L202 60C214 61 226 70 236 82Z', pillars: [180], wheels: 'std',
    },
    cabriolet: {
      body: 'M30 116C24 106 26 95 40 91L120 86L236 85L330 89C356 91 371 98 374 108L373 116L334 116A26 26 0 0 0 282 116L118 116A26 26 0 0 0 66 116Z',
      glass: 'M222 64L236 85L243 85L229 63Z', extra: '<rect x="166" y="72" width="22" height="14" rx="5" fill="#1b1714"/><rect x="72" y="80" width="40" height="8" rx="4" fill="#1b1714"/>', wheels: 'std',
    },
    berline: {
      body: 'M30 116C26 106 27 95 38 92L96 88L126 60L214 58C226 60 240 72 252 84L332 88C356 90 370 97 373 108L372 116L334 116A26 26 0 0 0 282 116L118 116A26 26 0 0 0 66 116Z',
      glass: 'M106 86L130 64L210 63C220 65 230 74 238 85Z', pillars: [172], wheels: 'std',
    },
    break: {
      body: 'M30 116L32 92C33 72 38 62 50 59L214 57C226 59 240 72 252 84L332 88C356 90 370 97 373 108L372 116L334 116A26 26 0 0 0 282 116L118 116A26 26 0 0 0 66 116Z',
      glass: 'M50 84L54 66C56 63 58 62 62 62L210 62C220 64 230 74 238 85Z', pillars: [100, 172], wheels: 'std',
    },
    sport: {
      body: 'M28 114C26 104 30 95 44 93L110 86C140 72 168 66 196 65L214 65C238 67 270 82 300 92L360 100C370 102 376 106 376 110L375 116L334 116A26 26 0 0 0 282 116L118 116A26 26 0 0 0 66 116Z',
      glass: 'M120 86C146 74 170 70 196 69L212 69C232 71 252 80 268 88Z', wheels: 'std',
    },
    compacte: {
      body: 'M34 116C30 106 31 94 40 90L50 64C52 59 56 57 62 57L196 56C212 57 228 70 244 84L328 88C352 90 366 97 368 108L367 116L334 116A26 26 0 0 0 282 116L118 116A26 26 0 0 0 66 116Z',
      glass: 'M54 84L64 62L194 61C206 62 218 72 230 85Z', pillars: [130], wheels: 'std',
    },
    petite: {
      body: 'M96 116C90 106 92 92 104 88C110 70 130 56 170 54L230 54C262 56 282 72 292 88C304 90 310 98 310 108L309 116L290 116A22 22 0 0 0 246 116L156 116A22 22 0 0 0 112 116Z',
      glass: 'M120 88C128 72 144 62 168 60L228 60C252 62 268 74 278 88Z', pillars: [200], wheels: 'petite',
    },
    toutterrain: {
      body: 'M34 112L34 56C34 48 40 44 48 44L246 44C252 44 256 48 258 54L268 80L356 84C364 85 368 90 368 98L368 112L338 112A28 28 0 0 0 282 112L120 112A28 28 0 0 0 64 112Z',
      glass: 'M48 76L48 54C48 51 50 50 53 50L240 50C244 50 246 52 247 55L255 78Z', pillars: [110, 180], wheels: 'tt',
    },
  };
  M.BODIES = Object.keys(SHAPES);

  const hexToRgb = (h) => { const n = parseInt(String(h || '#777777').replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (h, t, k) => { const a = hexToRgb(h); const b = hexToRgb(t); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`; };
  const silCache = new Map();

  M.silhouette = (body, hex = '#7b7468') => {
    const key = `${body}|${hex}`;
    if (silCache.has(key)) return silCache.get(key);
    const s = SHAPES[body] || SHAPES.coupe;
    const id = `g${Math.abs([...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7))}`;
    const wheels = W[s.wheels].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#141210"/><circle cx="${x}" cy="${y}" r="${r * 0.6}" fill="url(#${id}r)"/><circle cx="${x}" cy="${y}" r="${r * 0.18}" fill="#2a2724"/>`).join('');
    const pillars = (s.pillars || []).map((x) => `<rect x="${x - 2}" y="40" width="4" height="60" fill="${mix(hex, '#000000', 0.2)}" clip-path="url(#${id}c)"/>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 150"><defs>
<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(hex, '#ffffff', 0.42)}"/><stop offset=".38" stop-color="${hex}"/><stop offset="1" stop-color="${mix(hex, '#000000', 0.55)}"/></linearGradient>
<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d6670"/><stop offset=".5" stop-color="#1d2228"/><stop offset="1" stop-color="#3b434b"/></linearGradient>
<radialGradient id="${id}r" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#e9e6df"/><stop offset=".6" stop-color="#8d8a84"/><stop offset="1" stop-color="#4a4743"/></radialGradient>
<radialGradient id="${id}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<clipPath id="${id}c"><path d="${s.glass}"/></clipPath></defs>
<ellipse cx="200" cy="138" rx="190" ry="9" fill="url(#${id}s)"/>
<path d="${s.body}" fill="url(#${id}b)"/>
<path d="${s.glass}" fill="url(#${id}g)"/>${pillars}${s.extra || ''}
<path d="${s.body}" fill="none" stroke="#ffffff" stroke-opacity=".14" stroke-width="1.2"/>${wheels}</svg>`;
    const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    silCache.set(key, uri);
    return uri;
  };

  /* Contour pour l'assistant photo (gabarit en surimpression) */
  M.guideOutline = (angle) => {
    const outlines = {
      front34: 'M60 220C60 170 90 140 140 128L200 96C230 82 300 80 340 92L410 120C460 132 500 160 500 210L500 250L60 250Z',
      side: 'M30 230C24 210 26 186 40 178L70 170C98 146 128 120 158 112L204 110C222 112 238 140 252 166L330 176C356 180 371 194 374 216L373 232L30 232Z',
      rear34: 'M500 220C500 170 470 140 420 128L360 96C330 82 260 80 220 92L150 120C100 132 60 160 60 210L60 250L500 250Z',
      interior: 'M80 240L80 120C80 100 100 80 140 80L420 80C460 80 480 100 480 120L480 240Z M200 200a50 50 0 1 0 100 0a50 50 0 1 0 -100 0',
      engine: 'M90 230L130 110L430 110L470 230Z M180 150h200v50h-200z',
      detail: 'M180 160a100 100 0 1 0 200 0a100 100 0 1 0 -200 0',
    };
    return outlines[angle] || outlines.side;
  };

  /* ---------------- Images : redimensionnement local ---------------- */
  function loadImage(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file); const img = new Image();
      img.onload = () => { res(img); URL.revokeObjectURL(url); };
      img.onerror = () => { rej(new Error('image illisible')); URL.revokeObjectURL(url); };
      img.src = url;
    });
  }
  /* Détecte une image détourée : coins transparents */
  function hasAlpha(img) {
    try {
      const c = document.createElement('canvas'); c.width = 64; c.height = 64;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, 64, 64);
      const d = x.getImageData(0, 0, 64, 64).data;
      const corner = (px, py) => d[(py * 64 + px) * 4 + 3];
      return [corner(0, 0), corner(63, 0), corner(0, 63), corner(63, 63)].filter((a) => a < 16).length >= 3;
    } catch (e) { return false; }
  }
  function toBlob(img, max, quality, type = 'image/jpeg') {
    const ratio = Math.min(1, max / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
    const w = Math.round((img.naturalWidth || img.width) * ratio); const h = Math.round((img.naturalHeight || img.height) * ratio);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    return new Promise((res) => c.toBlob((b) => res({ blob: b, w, h }), type, quality));
  }
  /* Produit une version web (1600 px) et une vignette (420 px), comme le fera le pipeline de production */
  M.prepareImage = async (file) => {
    if (!/^image\//.test(file.type)) throw new Error('type');
    if (file.size > 25 * 1024 * 1024) throw new Error('size');
    const img = await loadImage(file);
    const cutout = /png|webp/.test(file.type) && hasAlpha(img);
    const type = cutout ? 'image/png' : 'image/jpeg';
    const web = await toBlob(img, cutout ? 2000 : 1600, 0.82, type);
    const thumb = await toBlob(img, 420, 0.74, type);
    if(!web.blob||!thumb.blob)throw Error('image');
    return {web:web.blob,thumb:thumb.blob,w:web.w,h:web.h,cutout};
  };
  M.processImage = async file => {
    const p=await M.prepareImage(file);
    return {src:await M.put(p.web),thumb:await M.put(p.thumb),w:p.w,h:p.h,cutout:p.cutout};
  };

  /* ---------------- Piste audio synthétique ----------------
     Ralenti de moteur généré mathématiquement : sert uniquement à prouver
     que le lecteur fonctionne. Clairement étiqueté dans l'interface. */
  let demoAudio = null;
  M.demoAudioUrl = () => {
    if (demoAudio) return demoAudio;
    const rate = 22050; const secs = 22; const n = rate * secs;
    const data = new Int16Array(n);
    let seed = 1; const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 * 2 - 1; };
    let lp = 0;
    for (let i = 0; i < n; i += 1) {
      const t = i / rate;
      const fade = Math.min(1, t / 1.5) * Math.min(1, (secs - t) / 2.5);
      const lope = 0.65 + 0.35 * Math.sin(2 * Math.PI * 1.1 * t) * Math.sin(2 * Math.PI * 0.23 * t);
      const f = 38 + 3 * Math.sin(2 * Math.PI * 0.2 * t);
      const pulse = Math.pow(Math.max(0, Math.sin(2 * Math.PI * f * t)), 6);
      lp += (noise() - lp) * 0.06;
      const v = (0.55 * pulse + 0.25 * Math.sin(2 * Math.PI * f * 2 * t) + 0.35 * lp) * lope * fade * 0.42;
      data[i] = Math.max(-1, Math.min(1, v)) * 32767;
    }
    const buf = new ArrayBuffer(44 + n * 2); const dv = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i += 1) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true);
    dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 2, true);
    new Int16Array(buf, 44).set(data);
    demoAudio = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    return demoAudio;
  };

  /* ---------------- Enregistreur de voix (MediaRecorder) ---------------- */
  M.Recorder = class {
    constructor(onLevel) { this.onLevel = onLevel; this.chunks = []; }
    static supported() { return !!(navigator.mediaDevices && window.MediaRecorder); }
    async start() {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      this.rec = new MediaRecorder(this.stream);
      this.chunks = [];
      this.rec.ondataavailable = (e) => { if (e.data.size) this.chunks.push(e.data); };
      this.rec.start(250);
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        const src = this.ctx.createMediaStreamSource(this.stream);
        this.an = this.ctx.createAnalyser(); this.an.fftSize = 512; src.connect(this.an);
        const buf = new Uint8Array(this.an.fftSize);
        const loop = () => {
          if (!this.an) return;
          this.an.getByteTimeDomainData(buf);
          let peak = 0; for (let i = 0; i < buf.length; i += 1) peak = Math.max(peak, Math.abs(buf[i] - 128));
          if (this.onLevel) this.onLevel(peak / 128);
          this.raf = requestAnimationFrame(loop);
        };
        loop();
      } catch (e) { /* niveau indisponible, l'enregistrement continue */ }
    }
    stop() {
      return new Promise((res) => {
        if (!this.rec) { res(null); return; }
        this.rec.onstop = () => {
          const blob = new Blob(this.chunks, { type: this.rec.mimeType || 'audio/webm' });
          this.cleanup(); res(blob);
        };
        this.rec.stop();
      });
    }
    cleanup() {
      cancelAnimationFrame(this.raf); this.an = null;
      if (this.ctx) this.ctx.close().catch(() => null);
      if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    }
  };

  /* ---------------- Caméra pour l'assistant photo ---------------- */
  M.camera = {
    supported: () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
    async open(video) {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false });
      video.srcObject = stream; await video.play(); return stream;
    },
    capture(video) {
      const c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight;
      c.getContext('2d').drawImage(video, 0, 0);
      return new Promise((res) => c.toBlob((b) => res(b), 'image/jpeg', 0.9));
    },
    close(stream) { if (stream) stream.getTracks().forEach((t) => t.stop()); },
  };

  EDP.media = M;
})(window.EDP);
