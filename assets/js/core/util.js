/* =========================================================================
   EAU DE PÉTROLE — Utilitaires partagés
   Chargé en premier sur toutes les pages. Aucun module ES : les pages
   fonctionnent aussi en double-cliquant sur le fichier (file://).
   ========================================================================= */
window.EDP = window.EDP || {};

(function (EDP) {
  'use strict';

  /* ---- Configuration centrale de la démo ---- */
  EDP.config = {
    demo: DEMO,                 // Toute la Phase A est une démonstration
    storageKey: 'edp-maison-demo-v5',  // Clé localStorage des données de démo
    newDays: 14,                // Durée du badge « Nouveau »
    minPhotos: 1,               // Minimum pour publier (démo). Recommandé : 5
    recommendedPhotos: 5,
    pageSize: 24,               // Pagination de la vue catalogue
    radar: {
      highPersons: 3,           // Signal à Luca dès 3 personnes distinctes
      highSearchers: 8,         // ... ou 8 chercheurs uniques sans stock
      smallSample: 5,           // En dessous : « échantillon faible »
      trendMin: 5,              // Minimum par période pour calculer une tendance
      trendDelta: 0.3,          // Variation minimale (30 %) pour afficher une tendance
    },
  };

  const U = {};
  U.DAY = 86400000;

  U.$ = (sel, root = document) => root.querySelector(sel);
  U.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  U.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  U.uid = (p = 'id') => `${p}_${crypto.randomUUID().replaceAll("-","")}${Date.now().toString(36).slice(-5)}`;
  U.norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  U.slugify = (s) => U.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  U.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  U.debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  /* Générateur pseudo-aléatoire déterministe (mulberry32) pour des démos reproductibles */
  U.rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* ---- Formats localisés ---- */
  const lang = () => (EDP.i18n ? EDP.i18n.lang : 'fr');
  U.locale = (l) => ({ fr: 'fr-LU', de: 'de-LU', en: 'en-GB' }[l || lang()] || 'fr-LU');
  U.fmtPrice = (n) => new Intl.NumberFormat(U.locale(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
  U.fmtNum = (n) => new Intl.NumberFormat(U.locale()).format(n);
  U.fmtDate = (iso, opts = { day: 'numeric', month: 'long', year: 'numeric' }) => new Intl.DateTimeFormat(U.locale(), opts).format(new Date(iso));
  U.fmtShort = (iso) => U.fmtDate(iso, { day: 'numeric', month: 'short' });
  U.fmtDateTime = (iso) => U.fmtDate(iso, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  U.fmtKm = (n) => `${U.fmtNum(n)} km`;
  U.maskEmail = (e) => { const [a, d] = String(e || '').split('@'); return d ? `${a.slice(0, 1)}•••@${d}` : '•••'; };
  U.validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || ''));

  U.reducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  U.param = (k) => new URLSearchParams(location.search).get(k);

  /* Identifiant de session anonyme (démo). En production : voir docs/04-ARCHITECTURE.md (consentement). */
  U.sessionId = () => {
    try {
      let s = sessionStorage.getItem('edp-sid');
      if (!s) { s = U.uid('s'); sessionStorage.setItem('edp-sid', s); }
      return s;
    } catch (e) { return 'anon'; }
  };

  U.copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      ta.remove(); return ok;
    }
  };

  /* ---- Notifications discrètes ---- */
  U.toast = (msg, kind = 'info') => {
    let host = document.getElementById('toasts');
    if (!host) {
      host = document.createElement('div'); host.id = 'toasts'; host.className = 'toasts';
      host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    const el = document.createElement('div'); el.className = `toast toast--${kind}`; el.textContent = msg;
    host.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-in'));
    setTimeout(() => { el.classList.remove('is-in'); setTimeout(() => el.remove(), 400); }, 4600);
  };

  /* ---- Fenêtre modale accessible (élément <dialog>) ---- */
  U.modal = ({ title, body, actions = [], size = '', onClose, className = '' }) => {
    const dlg = document.createElement('dialog');
    dlg.className = `modal ${size ? 'modal--' + size : ''} ${className}`.trim();
    const closeLabel = EDP.i18n ? EDP.i18n.t('ui.close') : 'Fermer';
    dlg.innerHTML = `<div class="modal__frame">
      <header class="modal__head"><h2 class="modal__title"></h2>
      <button type="button" class="modal__close" aria-label="${U.esc(closeLabel)}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button></header>
      <div class="modal__body"></div><footer class="modal__foot"></footer></div>`;
    dlg.querySelector('.modal__title').textContent = title || '';
    const b = dlg.querySelector('.modal__body');
    if (typeof body === 'string') b.innerHTML = body; else if (body) b.appendChild(body);
    const foot = dlg.querySelector('.modal__foot');
    const api = { el: dlg, body: b, close: () => { if (dlg.open) dlg.close(); } };
    if (!actions.length) foot.remove();
    actions.forEach((a) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = `btn ${a.kind ? 'btn--' + a.kind : ''}`; btn.textContent = a.label;
      btn.addEventListener('click', () => (a.onClick ? a.onClick(api) : api.close()));
      foot.appendChild(btn);
    });
    dlg.querySelector('.modal__close').addEventListener('click', api.close);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) api.close(); });
    dlg.addEventListener('close', () => { if (onClose) onClose(); dlg.remove(); });
    document.body.appendChild(dlg);
    dlg.showModal();
    return api;
  };

  /* Formulaire → objet (cases à cocher en booléens) */
  U.formData = (form) => {
    const o = {};
    new FormData(form).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; });
    U.$$('input[type=checkbox]', form).forEach((c) => { if (c.name) o[c.name] = c.checked; });
    return o;
  };

  /* Erreur de champ lisible, liée au champ pour les lecteurs d'écran */
  U.fieldError = (input, msg) => {
    const wrap = input.closest('.field') || input.parentElement;
    let err = wrap.querySelector('.field__error');
    if (!msg) { if (err) err.remove(); input.removeAttribute('aria-invalid'); return; }
    if (!err) { err = document.createElement('p'); err.className = 'field__error'; err.id = U.uid('err'); wrap.appendChild(err); }
    err.textContent = msg; input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', err.id);
  };

  /* Titre d'onglet : toujours préfixé tant que la démo est active */
  U.setTitle = (title) => { document.title = EDP.config.demo ? `[DÉMO] ${title}` : title; };

  EDP.util = U;

  /* ---- Variante visuelle (uniquement pour la décision de Luca) ---- */
  EDP.variant = {
    list: ['stage', 'heritage'],
    get() { try { return localStorage.getItem('edp-variant') || 'stage'; } catch (e) { return 'stage'; } },
    set(v) {
      if (!EDP.variant.list.includes(v)) v = 'stage';
      document.documentElement.dataset.variant = v;
      try { localStorage.setItem('edp-variant', v); } catch (e) { /* stockage indisponible */ }
      document.dispatchEvent(new CustomEvent('edp:variant', { detail: v }));
    },
    init() {
      const q = U.param('variante');
      document.documentElement.dataset.variant = EDP.variant.list.includes(q) ? q : EDP.variant.get();
    },
  };
  EDP.variant.init();
})(window.EDP);
