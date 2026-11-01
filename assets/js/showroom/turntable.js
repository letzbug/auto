/* =========================================================================
   EAU DE PÉTROLE — Le plateau tournant
   ---------------------------------------------------------------------------
   - Virtualisé : quel que soit le stock (40, 100, 500 voitures), seules
     7 voitures au maximum existent dans le DOM.
   - Les images ne sont chargées que pour les voitures visibles (loading=lazy
     + création à la demande).
   - Souris, tactile (glisser), clavier (←/→/Début/Fin/Entrée), molette horizontale.
   - Aucune 3D : images 2D, transformations CSS et profondeur simulée.
   ========================================================================= */
window.EDP = window.EDP || {};

(function (EDP) {
  'use strict';
  const U = EDP.util;
  const ease = (k) => 1 - Math.pow(1 - k, 3);

  class Turntable {
    constructor(root, { onChange, onOpen, labelFor, onMove, onTurn }) {
      this.root = root;
      this.stage = root.querySelector('.tt__stage');
      this.carsEl = root.querySelector('.tt__cars');
      this.disc = root.querySelector('.tt__disc-plate');
      this.emptyEl = root.querySelector('.tt__empty');
      this.onChange = onChange; this.onOpen = onOpen; this.labelFor = labelFor; this.onMove = onMove; this.onTurn = onTurn;
      this.items = []; this.pos = 0; this.nodes = new Map();
      this.R = 2; this.arcDeg = 48; this.discStep = 24;
      this.raf = null; this.dragging = null; this.suppressClick = false; this.lastIndex = -1;
      this.bind();
    }

    get count() { return this.items.length; }
    get index() { const n = this.count; return n ? ((Math.round(this.pos) % n) + n) % n : -1; }
    get active() { return this.items[this.index] || null; }

    setItems(items, { focusId = null, spinFrom = null } = {}) {
      const keep = focusId || (this.active && this.active.id);
      this.items = items;
      let i = keep ? items.findIndex((x) => x.id === keep) : 0;
      if (i < 0) i = 0;
      this.carsEl.innerHTML = ''; this.nodes.clear(); this.lastIndex = -1;
      if (spinFrom != null && !U.reducedMotion() && items.length > 1) { this.pos = i + spinFrom; this.animateTo(i, 1500); }
      else { this.pos = i; this.render(); this.maybeNotify(); }
    }

    wrapDelta(i) {
      const n = this.count; let d = i - this.pos;
      if (n > 1) { d = ((d % n) + n) % n; if (d > n / 2) d -= n; }
      return d;
    }

    span() { const n = this.count; return n <= 2 ? 1 : Math.min(this.R, Math.floor((n - 1) / 2)); }

    nodeFor(item) {
      let node = this.nodes.get(item.id);
      if (node) return node;
      const photo = item.photos && item.photos[0];
      const cutout = !!(photo && photo.cutout);
      node = document.createElement('button');
      node.type = 'button'; node.className = `tt-car ${cutout ? 'is-cutout' : 'is-photo'}`;
      node.dataset.id = item.id; node.setAttribute('data-photo', '');
      node.tabIndex = -1;
      const attrs = EDP.media.imgAttrs(photo, item);
      node.innerHTML = cutout
        ? `<span class="tt-car__shadow"></span><img class="tt-car__img" alt="" decoding="async" draggable="false" ${attrs}><img class="tt-car__refl" alt="" aria-hidden="true" draggable="false" ${attrs}>`
        : `<img class="tt-car__img" alt="" decoding="async" draggable="false" ${attrs}>`;
      EDP.media.hydrate(node);
      this.carsEl.appendChild(node); this.nodes.set(item.id, node);
      return node;
    }

    /* Mise en scène 2.5D : la voiture choisie au centre, les voisines en retrait,
       tournées vers elle, plus sombres et légèrement floues (profondeur de champ). */
    render() {
      const n = this.count;
      if (this.emptyEl) this.emptyEl.hidden = n > 0;
      if (!n) { this.carsEl.innerHTML = ''; this.nodes.clear(); return; }
      const W = this.stage.clientWidth || 1200;
      const span = this.span(); const seen = new Set();
      const narrow = W < 760;
      for (let i = 0; i < n; i += 1) {
        const d = this.wrapDelta(i);
        const ad = Math.abs(d);
        if (ad > span + 0.6) continue;
        const item = this.items[i]; const node = this.nodeFor(item); seen.add(item.id);
        const sign = Math.sign(d);
        const x = sign * Math.pow(ad, 0.8) * W * (narrow ? 0.66 : 0.43);
        const z = -Math.min(ad, 2.4) * (narrow ? 520 : 980);
        const rot = -U.clamp(d, -1.4, 1.4) * 26;
        const bright = ad < 1 ? 1 - ad * 0.68 : Math.max(0.12, 0.32 - (ad - 1) * 0.2);
        const blur = Math.min(ad, 2) * 1.6;
        const fade = ad > span ? U.clamp((span + 0.6 - ad) / 0.6, 0, 1) : 1;
        node.style.transform = `translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${rot.toFixed(2)}deg)`;
        node.style.zIndex = String(100 - Math.round(ad * 10));
        node.style.filter = `brightness(${bright.toFixed(3)}) saturate(${(1 - Math.min(ad, 1) * 0.35).toFixed(3)})${blur > 0.2 ? ` blur(${blur.toFixed(2)}px)` : ''}`;
        node.style.opacity = fade.toFixed(3);
        const isActive = ad < 0.5;
        node.classList.toggle('is-active', isActive);
        node.setAttribute('aria-label', this.labelFor ? this.labelFor(item, isActive) : item.model);
        node.setAttribute('aria-hidden', String(!isActive));
      }
      this.nodes.forEach((node, id) => { if (!seen.has(id)) { node.remove(); this.nodes.delete(id); } });
      if (this.onMove) this.onMove(this.pos, n);
    }

    maybeNotify() { if (this.index !== this.lastIndex) { this.lastIndex = this.index; if (this.onChange) this.onChange(this.active, this.index, this.count); } }

    animateTo(target, dur = 900) {
      cancelAnimationFrame(this.raf); this.raf = null;
      if (U.reducedMotion()) dur = 1;
      if (this.onTurn) this.onTurn(true);
      const from = this.pos; const t0 = performance.now();
      const frame = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        this.pos = from + (target - from) * ease(k);
        this.render();
        if (k < 1) this.raf = requestAnimationFrame(frame);
        else { this.raf = null; const n = this.count; this.pos = n ? ((Math.round(this.pos) % n) + n) % n : 0; this.render(); this.maybeNotify(); if (this.onTurn) this.onTurn(false); }
      };
      this.raf = requestAnimationFrame(frame);
    }

    goTo(i) { if (!this.count) return; const d = this.wrapDelta(i); this.animateTo(this.pos + d, 760 + Math.min(4, Math.abs(d)) * 160); }
    next() { if (this.count > 1) this.animateTo(Math.round(this.pos) + 1); }
    prev() { if (this.count > 1) this.animateTo(Math.round(this.pos) - 1); }
    focusId(id) { const i = this.items.findIndex((x) => x.id === id); if (i >= 0) this.goTo(i); }

    bind() {
      const st = this.stage;
      st.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || this.count < 2) return;
        cancelAnimationFrame(this.raf); this.raf = null;
        this.dragging = { x: e.clientX, pos: this.pos, t: performance.now(), lastX: e.clientX, lastT: performance.now(), v: 0, moved: false };
      });
      window.addEventListener('pointermove', (e) => {
        const d = this.dragging; if (!d) return;
        const dx = e.clientX - d.x;
        if (Math.abs(dx) > 6 && !d.moved) { d.moved = true; try { st.setPointerCapture(e.pointerId); } catch (_) { /* rien */ } }
        if (!d.moved) return;
        const now = performance.now(); d.v = (e.clientX - d.lastX) / Math.max(1, now - d.lastT); d.lastX = e.clientX; d.lastT = now;
        this.pos = d.pos - dx / Math.max(220, st.clientWidth * 0.26);
        this.render();
      });
      const end = () => {
        const d = this.dragging; if (!d) return;
        this.dragging = null;
        if (d.moved) {
          this.suppressClick = true; setTimeout(() => { this.suppressClick = false; }, 60);
          const fling = U.clamp(-d.v * 2.2, -4, 4);
          this.animateTo(Math.round(this.pos + fling), 820);
        }
      };
      window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);

      this.carsEl.addEventListener('click', (e) => {
        if (this.suppressClick) return;
        const node = e.target.closest('.tt-car'); if (!node) return;
        const i = this.items.findIndex((x) => x.id === node.dataset.id);
        if (i === this.index) { if (this.onOpen) this.onOpen(this.active); } else this.goTo(i);
      });

      st.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); this.next(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); this.prev(); }
        else if (e.key === 'Home') { e.preventDefault(); this.goTo(0); }
        else if (e.key === 'End') { e.preventDefault(); this.goTo(this.count - 1); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (this.onOpen && this.active) this.onOpen(this.active); }
      });

      let wheelLock = 0;
      st.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12) return;
        e.preventDefault();
        const now = performance.now(); if (now - wheelLock < 380) return; wheelLock = now;
        if (e.deltaX > 0) this.next(); else this.prev();
      }, { passive: false });

      if ('ResizeObserver' in window) new ResizeObserver(() => this.render()).observe(st);
      else window.addEventListener('resize', () => this.render());
    }
  }

  EDP.Turntable = Turntable;
})(window.EDP);
