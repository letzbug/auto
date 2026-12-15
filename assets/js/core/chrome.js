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
    if(!DEMO||page==='garage'){host.hidden=true;return}
    host.className='demo-bar';
    host.innerHTML=`<span data-i18n="edp.demo"></span><a href="garage/index.html">Central Garage</a>`;
    EDP.i18n.apply(host);U.setTitle(document.title);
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
