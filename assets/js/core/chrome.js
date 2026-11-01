/* =========================================================================
   EAU DE PÉTROLE — Éléments communs : bandeau démo, décor de la halle, menu
   ========================================================================= */
window.EDP = window.EDP || {};

(function (EDP) {
  'use strict';
  const U = EDP.util; const t = (k, v) => EDP.i18n.t(k, v);
  const CH = {};

  /* Bandeau toujours visible : rappelle que tout est démo et sert à choisir la variante */
  CH.demoBar = (page = 'showroom') => {
    const host = document.querySelector('[data-demo-bar]');
    if (!host) return;
    const root = page === 'garage' ? '../' : '';
    host.className = 'demo-bar';
    host.innerHTML = `
      <span class="demo-bar__label" data-i18n="demo.bar"></span>
      <span class="demo-bar__variant">
        <span data-i18n="demo.variant"></span>
        <span class="seg" role="group" data-i18n-attr="aria-label:demo.variant">
          <button type="button" data-variant-btn="stage">The Stage</button>
          <button type="button" data-variant-btn="heritage">Heritage Garage</button>
        </span>
      </span>
      <span class="demo-bar__spacer"></span>
      ${page === 'garage'
        ? `<a href="${root}index.html" target="edp-showroom" data-i18n="demo.toShowroom"></a>`
        : `<a href="${root}garage/index.html" target="edp-garage" data-i18n="demo.toGarage"></a>`}
      <button type="button" class="linkish" data-demo-reset data-i18n="demo.reset"></button>`;
    const sync = () => U.$$('[data-variant-btn]', host).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.variantBtn === document.documentElement.dataset.variant)));
    host.addEventListener('click', async (e) => {
      const vb = e.target.closest('[data-variant-btn]');
      if (vb) { EDP.variant.set(vb.dataset.variantBtn); sync(); }
      if (e.target.closest('[data-demo-reset]')) {
        U.modal({
          title: t('demo.resetTitle'), body: `<p>${U.esc(t('demo.resetBody'))}</p>`,
          actions: [
            { label: t('ui.cancel') },
            { label: t('demo.reset'), kind: 'primary', onClick: async (m) => { await EDP.store.reset(); m.close(); U.toast(t('demo.resetDone'), 'success'); } },
          ],
        });
      }
    });
    sync();
    EDP.i18n.apply(host);
    if (!/^\[DÉMO\]/.test(document.title)) U.setTitle(document.title);

    /* Pastille fixe : reste visible quand le bandeau a défilé hors de l'écran */
    if (!document.querySelector('.demo-badge')) {
      const badge = document.createElement('button');
      badge.type = 'button'; badge.className = 'demo-badge'; badge.setAttribute('data-i18n', 'demo.badge');
      badge.addEventListener('click', () => U.modal({
        title: t('demo.badgeTitle'),
        body: `<ul class="demo-facts">${['f1', 'f2', 'f3', 'f4', 'f5'].map((k) => `<li>${U.esc(t(`demo.fact.${k}`))}</li>`).join('')}</ul>`,
        actions: [{ label: t('ui.close'), kind: 'primary' }],
      }));
      document.body.appendChild(badge);
      EDP.i18n.apply(badge.parentElement);
    }
  };

  /* Mur de brique, poutre, lampe émaillée, cône de lumière, sol.
     Décor généré : à remplacer par une photo de la halle de Luca (docs/06-PHOTO-BRIEF.md). */
  CH.scene = (host) => {
    if (!host) return;
    const r = U.rng(8440);
    let bricks = '';
    const rowH = 26; const bw = 58;
    for (let row = 0; row < 8; row += 1) {
      const off = row % 2 ? -30 : 0;
      const xs = []; for (let x = off; x < 480; x += bw + 2) xs.push(x);
      const cls = xs.map(() => `b${1 + Math.floor(r() * 4)}`);
      if (off) cls[0] = cls[cls.length - 1]; // la brique coupée par le raccord garde la même teinte
      xs.forEach((x, i) => { bricks += `<rect class="${cls[i]}" x="${x + 1}" y="${row * rowH + 1}" width="${bw}" height="${rowH - 3}" rx="1.5"/>`; });
    }
    host.innerHTML = `
      <div class="hall__wall"><svg preserveAspectRatio="xMidYMid slice" viewBox="0 0 1440 620" aria-hidden="true">
        <defs>
          <pattern id="bricks" width="480" height="208" patternUnits="userSpaceOnUse"><rect class="mortar" width="480" height="208"/>${bricks}</pattern>
          <filter id="grime"><feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 -.2"/></filter>
          <linearGradient id="wallShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".55" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
        </defs>
        <rect width="1440" height="620" fill="url(#bricks)"/>
        <rect class="grime" width="1440" height="620" filter="url(#grime)"/>
        <rect width="1440" height="620" fill="url(#wallShade)"/>
      </svg></div>
      <div class="hall__beam"></div>
      <div class="hall__cone"></div>
      <div class="hall__shade"><svg viewBox="0 0 150 70" aria-hidden="true">
        <defs><linearGradient id="shadeGrad" x1="0" y1="0" x2="1" y2="0"><stop class="sh1" offset="0"/><stop class="sh2" offset=".45"/><stop class="sh3" offset="1"/></linearGradient></defs>
        <line class="cord" x1="75" y1="-40" x2="75" y2="8"/>
        <path class="enamel" d="M62 8h26l6 14c26 6 44 20 50 38H6C12 42 30 28 56 22z"/>
        <path d="M6 60h138" stroke="#e8e2d2" stroke-width="2" opacity=".55"/>
        <ellipse class="bulb" cx="75" cy="62" rx="16" ry="7"/>
      </svg></div>
      <div class="hall__floor"></div>
      <div class="hall__vignette"></div>`;
  };

  /* Menu mobile */
  CH.nav = () => {
    const btn = document.querySelector('.nav-toggle'); const nav = document.querySelector('.site-nav');
    if (!btn || !nav) return;
    btn.addEventListener('click', () => { const open = nav.classList.toggle('is-open'); btn.setAttribute('aria-expanded', String(open)); });
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) { nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); } });
  };

  EDP.chrome = CH;
})(window.EDP);
