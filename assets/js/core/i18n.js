/* =========================================================================
   EAU DE PÉTROLE — Internationalisation
   Les textes vivent dans assets/i18n/{fr,de,en}.js. Le français est la
   langue par défaut et la langue de secours si une clé manque.
   HTML : <span data-i18n="cle"></span>
          <input data-i18n-attr="placeholder:cle;aria-label:cle2">
   JS   : EDP.i18n.t('cle', { n: 3 })
   ========================================================================= */
window.EDP = window.EDP || {};

(function (EDP) {
  'use strict';
  const dicts = EDP.i18nDicts || (EDP.i18nDicts = {});
  const SUPPORTED = ['fr', 'de', 'en'];

  const I = {
    lang: 'fr',
    supported: SUPPORTED,

    t(key, vars) {
      const d = dicts[I.lang] || {};
      let s = d[key];
      if (s == null) s = (dicts.fr || {})[key];
      if (s == null) s = key;
      if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
      return s;
    },

    apply(root = document) {
      root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = I.t(el.dataset.i18n); });
      root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
        el.dataset.i18nAttr.split(';').forEach((pair) => {
          const [attr, key] = pair.split(':').map((s) => s.trim());
          if (attr && key) el.setAttribute(attr, I.t(key));
        });
      });
      root.querySelectorAll('[data-lang-btn]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.langBtn === I.lang));
      });
    },

    set(lang) {
      if (!SUPPORTED.includes(lang)) lang = 'fr';
      I.lang = lang;
      try { localStorage.setItem('edp-lang', lang); } catch (e) { /* ignore */ }
      document.documentElement.lang = lang;
      I.apply();
      document.dispatchEvent(new CustomEvent('edp:lang', { detail: lang }));
    },

    init() {
      let l = 'fr';
      try { l = localStorage.getItem('edp-lang') || 'fr'; } catch (e) { /* ignore */ }
      const q = new URLSearchParams(location.search).get('lang');
      if (q) l = q;
      I.lang = SUPPORTED.includes(l) ? l : 'fr';
      document.documentElement.lang = I.lang;
      I.apply();
      document.addEventListener('click', (e) => {
        const b = e.target.closest('[data-lang-btn]');
        if (b) I.set(b.dataset.langBtn);
      });
    },
  };

  EDP.i18n = I;
})(window.EDP);
