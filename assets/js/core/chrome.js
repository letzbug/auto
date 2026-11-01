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

  /* Scène photographique : photo de la halle (locale ou provisoire), étalonnage,
     lumière, sol réfléchissant, grain argentique et vignettage.
     Aucun élément dessiné : la photo porte l'atmosphère. */
  CH.scene = (host, { slot = 'hall', root = '', creditEl = null } = {}) => {
    if (!host) return Promise.resolve(null);
    host.innerHTML = `<div class="scene__photo" data-scene-photo></div><div class="scene__grade"></div>
      <div class="scene__light"></div><div class="scene__floor"></div><div class="scene__grain"></div><div class="scene__vignette"></div>`;
    return EDP.photo(slot, root).then((r) => {
      if (!r) { host.classList.add('is-nophoto'); return null; }
      host.querySelector('[data-scene-photo]').style.backgroundImage = `url("${r.src}")`;
      requestAnimationFrame(() => host.classList.add('is-loaded'));
      if (creditEl && r.placeholder) { creditEl.textContent = r.credit; creditEl.hidden = false; }
      return r;
    });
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
