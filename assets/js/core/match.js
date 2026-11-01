/* =========================================================================
   EAU DE PÉTROLE — Règles métier pures (sans DOM, testables avec Node)
   Utilisées par la boutique de données, les statistiques et le Market Radar.
   La version de production reprend les mêmes règles côté serveur.
   ========================================================================= */
window.EDP = window.EDP || {};

(function (EDP) {
  'use strict';
  const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  const M = {};
  M.norm = norm;

  /* Statuts visibles du public. Brouillons et archives ne sortent jamais. */
  M.PUBLIC_STATUSES = ['published', 'reserved', 'sold'];

  M.isNew = (v, now = Date.now(), days = 14) => {
    if (v.status !== 'published') return false;
    if (v.isNewManual) return true;
    return !!v.firstPublishedAt && now - new Date(v.firstPublishedAt).getTime() < days * 86400000;
  };

  M.decade = (year) => (year ? Math.floor(year / 10) * 10 : null);

  M.PRICE_BANDS = [
    { key: 'lt30', min: 0, max: 30000 },
    { key: '30-60', min: 30000, max: 60000 },
    { key: '60-120', min: 60000, max: 120000 },
    { key: 'gt120', min: 120000, max: Infinity },
  ];
  M.priceBand = (price) => {
    if (price == null || price === '' || isNaN(price)) return 'request';
    const b = M.PRICE_BANDS.find((x) => price >= x.min && price < x.max);
    return b ? b.key : 'request';
  };

  /* Le modèle demandé correspond si l'un contient l'autre ("911" ↔ "911 SC 3.0") */
  M.modelMatches = (vehicleModel, wanted) => {
    const a = norm(vehicleModel); const b = norm(wanted);
    if (!b) return true;
    if (!a) return false;
    return a.includes(b) || b.includes(a);
  };

  /*
   * Compare un véhicule à des critères (mandat, alerte ou recherche).
   * Retourne { ok, partial, reasons } :
   *  - ok      : aucun critère n'est contredit
   *  - partial : au moins un critère n'a pas pu être vérifié (année ou prix inconnus)
   */
  M.matches = (v, c = {}) => {
    const reasons = [];
    let partial = false;
    if (c.all) return { ok: true, partial: false, reasons: ['all'] };
    if (c.make && norm(v.make) !== norm(c.make)) return { ok: false, partial, reasons: ['make'] };
    if (c.model && !M.modelMatches(v.model, c.model)) return { ok: false, partial, reasons: ['model'] };
    if (c.body && v.body && c.body !== v.body) return { ok: false, partial, reasons: ['body'] };
    const yf = +c.yearFrom || null; const yt = +c.yearTo || null;
    if (yf || yt) {
      if (!v.year) { partial = true; reasons.push('year-unknown'); }
      else if ((yf && v.year < yf) || (yt && v.year > yt)) return { ok: false, partial, reasons: ['year'] };
    }
    const max = +c.priceMax || +c.budget || null;
    if (max) {
      if (v.priceOnRequest || v.price == null) { partial = true; reasons.push('price-unknown'); }
      else if (v.price > max) return { ok: false, partial, reasons: ['price'] };
    }
    return { ok: true, partial, reasons };
  };

  /* Clé de regroupement d'une demande : marque + modèle normalisés */
  M.groupKey = (make, model) => `${norm(make)}|${norm(model)}`;

  EDP.match = M;
  if (typeof module !== 'undefined') module.exports = M;
})(typeof window !== 'undefined' ? window.EDP : (global.EDP = global.EDP || {}));
