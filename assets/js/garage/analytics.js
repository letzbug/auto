/* =========================================================================
   EAU DE PÉTROLE — Statistiques du Cockpit et du Market Radar
   ---------------------------------------------------------------------------
   Trois notions sont TOUJOURS séparées :
   1. Recherches          : chaque recherche lancée (une personne peut en faire 10)
   2. Chercheurs uniques  : sessions anonymes distinctes ayant cherché un modèle
   3. Personnes intéressées : adresses e-mail distinctes (mandat, alerte confirmée
                              ou demande de visite). Une personne avec un mandat ET
                              une alerte compte une seule fois.
   Les petites quantités sont signalées : aucune tendance n'est affichée
   en dessous des seuils définis dans EDP.config.radar.
   Fonctions pures : testables avec Node (voir docs).
   ========================================================================= */
window.EDP = window.EDP || {};

(function (EDP) {
  'use strict';
  const DAY = 86400000;
  const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const t = (x) => new Date(x).getTime();
  const inP = (iso, p) => { const v = t(iso); return v >= p.from && v <= p.to; };
  const cfg = () => (EDP.config && EDP.config.radar) || { highPersons: 3, highSearchers: 8, smallSample: 5, trendMin: 5, trendDelta: 0.3 };

  const A = {};

  /* Période + période précédente de même durée (pour les tendances) */
  A.period = (key, now = Date.now(), custom = null) => {
    let from; let to = now;
    const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
    switch (key) {
      case 'today': from = startOfDay.getTime(); break;
      case '7d': from = now - 7 * DAY; break;
      case '90d': from = now - 90 * DAY; break;
      case 'year': from = now - 365 * DAY; break;
      case 'custom':
        from = custom && custom.from ? t(custom.from) : now - 30 * DAY;
        to = custom && custom.to ? t(custom.to) + DAY - 1 : now;
        break;
      default: from = now - 30 * DAY;
    }
    const len = to - from;
    return { key, from, to, prevFrom: from - len, prevTo: from - 1, days: Math.max(1, Math.round(len / DAY)) };
  };

  const stockCount = (vehicles, make, model, status = 'published') => vehicles.filter((v) => v.status === status
    && norm(v.make) === norm(make) && (!model || norm(v.model).includes(norm(model)) || norm(model).includes(norm(v.model)))).length;

  /* ---------------- Cockpit ---------------- */
  A.cockpit = (snap, p) => {
    const V = snap.vehicles;
    const searches = snap.analytics.filter((e) => e.type === 'search' && inP(e.ts, p));
    const views = snap.analytics.filter((e) => e.type === 'view' && inP(e.ts, p));
    const persons = new Set([
      ...snap.mandates.filter((m) => inP(m.createdAt, p)).map((m) => norm(m.email)),
      ...snap.alerts.filter((a) => a.status !== 'pending' && inP(a.createdAt, p)).map((a) => norm(a.email)),
      ...snap.visits.filter((r) => inP(r.createdAt, p)).map((r) => norm(r.email)),
    ]);

    const viewCount = {};
    views.forEach((e) => { viewCount[e.vehicleId] = (viewCount[e.vehicleId] || 0) + 1; });
    const topViewed = Object.entries(viewCount).sort((a, b) => b[1] - a[1]).slice(0, 6)
      .map(([id, n]) => ({ vehicle: V.find((v) => v.id === id), n })).filter((x) => x.vehicle);

    /* Marques : chercheurs uniques par marque (une session = 1 voix par marque) */
    const brandSeen = new Set(); const brands = {};
    searches.forEach((e) => { const k = `${e.sid}|${norm(e.make)}`; if (e.make && !brandSeen.has(k)) { brandSeen.add(k); brands[e.make] = (brands[e.make] || 0) + 1; } });
    const topBrands = Object.entries(brands).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([make, n]) => ({ make, n }));

    /* Recherches sans résultat, dédupliquées par session */
    const zSeen = new Set(); const zero = {};
    searches.filter((e) => e.results === 0).forEach((e) => {
      const label = `${e.make} ${e.model || ''}`.trim(); const k = `${e.sid}|${norm(label)}`;
      if (!zSeen.has(k)) { zSeen.add(k); zero[label] = (zero[label] || 0) + 1; }
    });
    const zeroResults = Object.entries(zero).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, n]) => ({ label, n }));

    /* Série temporelle : jour si ≤ 31 jours, sinon semaine */
    const step = p.days <= 31 ? DAY : 7 * DAY;
    const buckets = Math.min(60, Math.ceil((p.to - p.from) / step));
    const mk = () => Array(buckets).fill(0);
    const s = { visits: mk(), mandates: mk(), alerts: mk() };
    const put = (arr, iso) => { const i = Math.floor((t(iso) - p.from) / step); if (i >= 0 && i < buckets) arr[i] += 1; };
    snap.visits.forEach((r) => inP(r.createdAt, p) && put(s.visits, r.createdAt));
    snap.mandates.forEach((m) => inP(m.createdAt, p) && put(s.mandates, m.createdAt));
    snap.alerts.forEach((a) => a.status !== 'pending' && inP(a.createdAt, p) && put(s.alerts, a.createdAt));
    const labels = Array.from({ length: buckets }, (_, i) => new Date(p.from + i * step).toISOString());

    return {
      available: V.filter((v) => v.status === 'published').length,
      reserved: V.filter((v) => v.status === 'reserved').length,
      soldInPeriod: V.filter((v) => v.status === 'sold' && v.soldAt && inP(v.soldAt, p)).length,
      soldTotal: V.filter((v) => v.status === 'sold').length,
      newInPeriod: V.filter((v) => v.firstPublishedAt && inP(v.firstPublishedAt, p)).length,
      drafts: V.filter((v) => v.status === 'draft').length,
      stockTotal: V.filter((v) => v.status !== 'archived').length,
      searches: searches.length,
      uniqueSearchers: new Set(searches.map((e) => e.sid)).size,
      mandatesNew: snap.mandates.filter((m) => inP(m.createdAt, p)).length,
      mandatesOpen: snap.mandates.filter((m) => m.status !== 'closed').length,
      alertsActive: snap.alerts.filter((a) => a.status === 'confirmed').length,
      alertsPending: snap.alerts.filter((a) => a.status === 'pending').length,
      notificationsSent: snap.outbox.filter((o) => o.kind === 'match' && inP(o.createdAt, p)).length,
      visits: snap.visits.filter((r) => inP(r.createdAt, p)).length,
      persons: persons.size,
      topViewed, topBrands, zeroResults,
      series: { labels, step, ...s },
    };
  };

  /* ---------------- Market Radar ---------------- */
  A.radar = (snap, p) => {
    const R = cfg();
    const groups = new Map();
    const get = (make, model) => {
      const key = `${norm(make)}|${norm(model)}`;
      if (!groups.has(key)) groups.set(key, { key, make, model, searches: 0, sids: new Set(), prevSids: new Set(), emails: new Set(), mandates: 0, alerts: 0, zero: 0 });
      return groups.get(key);
    };

    snap.analytics.forEach((e) => {
      if (e.type !== 'search' || !e.make || !e.model) return;
      if (inP(e.ts, p)) { const g = get(e.make, e.model); g.searches += 1; g.sids.add(e.sid); if (e.results === 0) g.zero += 1; }
      else if (t(e.ts) >= p.prevFrom && t(e.ts) <= p.prevTo) get(e.make, e.model).prevSids.add(e.sid);
    });
    snap.mandates.forEach((m) => {
      if (m.status === 'closed' || !m.make || !inP(m.createdAt, p)) return;
      const g = get(m.make, m.model || ''); g.mandates += 1; g.emails.add(norm(m.email));
    });
    snap.alerts.forEach((a) => {
      if (a.status !== 'confirmed' || !a.criteria || a.criteria.all || !a.criteria.make || !inP(a.createdAt, p)) return;
      const g = get(a.criteria.make, a.criteria.model || ''); g.alerts += 1; g.emails.add(norm(a.email));
    });

    const list = [...groups.values()].map((g) => {
      const unique = g.sids.size; const prev = g.prevSids.size; const persons = g.emails.size;
      const inStock = stockCount(snap.vehicles, g.make, g.model);
      const reserved = stockCount(snap.vehicles, g.make, g.model, 'reserved');
      let trend = { dir: 'na', pct: null };
      if (unique >= R.trendMin && prev >= R.trendMin) {
        const ch = (unique - prev) / prev;
        trend = { dir: Math.abs(ch) < R.trendDelta ? 'flat' : (ch > 0 ? 'up' : 'down'), pct: Math.round(ch * 100) };
      }
      const small = unique < R.smallSample && persons < R.highPersons;
      const high = inStock === 0 && (persons >= R.highPersons || unique >= R.highSearchers);
      return {
        key: g.key, make: g.make, model: g.model, searches: g.searches, uniqueSearchers: unique, prevUnique: prev,
        mandates: g.mandates, alerts: g.alerts, persons, inStock, reserved, zero: g.zero, trend, small, high,
        score: persons * 3 + unique,
      };
    }).filter((g) => g.uniqueSearchers > 0 || g.persons > 0).sort((a, b) => b.score - a.score);

    /* Répartition par décennie (milieu de la fourchette) et par budget, par chercheur unique */
    const decades = {}; const prices = { lt30: 0, '30-60': 0, '60-120': 0, gt120: 0, none: 0 };
    const dSeen = new Set(); const pSeen = new Set();
    snap.analytics.forEach((e) => {
      if (e.type !== 'search' || !inP(e.ts, p)) return;
      const key = `${e.sid}|${norm(e.make)}|${norm(e.model)}`;
      if ((e.yearFrom || e.yearTo) && !dSeen.has(key)) {
        dSeen.add(key);
        const mid = e.yearFrom && e.yearTo ? (e.yearFrom + e.yearTo) / 2 : (e.yearFrom || e.yearTo);
        const d = Math.floor(mid / 10) * 10; decades[d] = (decades[d] || 0) + 1;
      }
      if (!pSeen.has(key)) {
        pSeen.add(key);
        const m = e.priceMax;
        const band = !m ? 'none' : m < 30000 ? 'lt30' : m < 60000 ? '30-60' : m < 120000 ? '60-120' : 'gt120';
        prices[band] += 1;
      }
    });

    /* Stock vs demande par marque */
    const brandMap = {};
    list.forEach((g) => { const b = brandMap[g.make] || (brandMap[g.make] = { make: g.make, demand: 0, persons: new Set() }); b.demand += g.uniqueSearchers; });
    snap.mandates.forEach((m) => { if (m.status !== 'closed' && inP(m.createdAt, p) && brandMap[m.make]) brandMap[m.make].persons.add(norm(m.email)); });
    const brands = Object.values(brandMap).map((b) => ({ make: b.make, demand: b.demand, persons: b.persons.size, stock: snap.vehicles.filter((v) => v.status === 'published' && norm(v.make) === norm(b.make)).length }))
      .sort((a, b) => b.demand - a.demand).slice(0, 8);

    const signals = list.filter((g) => g.persons >= R.highPersons).map((g) => ({ ...g }));
    const totalUnique = new Set(snap.analytics.filter((e) => e.type === 'search' && inP(e.ts, p)).map((e) => e.sid)).size;

    return {
      groups: list,
      top10: list.filter((g) => g.model).slice(0, 10),
      missing: list.filter((g) => g.inStock === 0 && (g.persons > 0 || g.uniqueSearchers >= 3)).slice(0, 8),
      decades: Object.entries(decades).map(([d, n]) => ({ label: `${d}`, value: n })).sort((a, b) => a.label.localeCompare(b.label)),
      prices: Object.entries(prices).map(([k, n]) => ({ key: k, value: n })),
      brands, signals, totalUnique,
      smallOverall: totalUnique < 30,
    };
  };

  EDP.analytics = A;
  if (typeof module !== 'undefined') module.exports = A;
})(typeof window !== 'undefined' ? window.EDP : (global.EDP = global.EDP || {}));
