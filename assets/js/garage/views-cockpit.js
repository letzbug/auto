/* =========================================================================
   EAU DE PÉTROLE — Tableau de bord (cockpit) et MARKET RADAR
   Toutes les valeurs proviennent des données de démonstration et des
   actions faites dans ce navigateur. Aucune donnée inventée n'est
   présentée comme une mesure réelle : le bandeau « démo » reste visible.
   ========================================================================= */
(function (EDP) {
  'use strict';
  const U = EDP.util; const S = EDP.store; const G = EDP.garage; const A = EDP.analytics; const CH = EDP.charts;
  const t = (k, v) => EDP.i18n.t(k, v);

  const periodText = (p) => (p.key === 'custom' ? `${U.fmtDate(p.from)} – ${U.fmtDate(p.to)}` : t(`g.period.long.${p.key}`));
  const head = (title, sub, pc, extra = '') => `<header class="desk__head"><div><h1 class="desk__title">${U.esc(title)}</h1>
    <p class="desk__sub">${sub} <span class="demo-flag">${DEMO?U.esc(t('g.demoData')):'Visites et recherches anonymes non mesurées'}</span></p></div><div class="desk__actions">${pc.html}${extra}</div></header>`;

  /* ---------- Lire les trois chiffres sans se tromper ----------
     Recherches ≠ chercheurs uniques ≠ personnes. Exemple calculé en direct
     sur le modèle le plus demandé de la période. */
  function readingStrip(c, g) {
    const item = (n, k) => `<li class="reading__item"><span class="reading__n">${U.fmtNum(n)}</span>
      <span class="reading__label">${U.esc(t(`g.k.${k}`))}</span>
      <span class="reading__q">${U.esc(t(`rd.${k}.q`))}</span>
      <p>${U.esc(t(`rd.${k}.def`))}</p><p class="reading__use">${U.esc(t(`rd.${k}.use`))}</p></li>`;
    return `<section class="reading" aria-labelledby="reading-title">
      <h2 class="reading__title" id="reading-title">${U.esc(t('rd.title'))}</h2>
      <ul class="reading__list">${item(c.searches, 'searches')}${item(c.uniqueSearchers, 'uniqueSearchers')}${item(c.persons, 'persons')}</ul>
      ${g ? `<p class="reading__example"><strong>${U.esc(t('rd.example', { car: `${g.make} ${g.model}` }))}</strong> ${U.esc(t('rd.exampleText', { s: g.searches, u: g.uniqueSearchers, p: g.persons, m: g.mandates, a: g.alerts }))}</p>` : ''}
      <p class="reading__warn">${U.esc(t('rd.warn'))}</p></section>`;
  }

  /* ======================= COCKPIT ======================= */
  G.register('chiffres', {
    render(host) {
      const p = G.currentPeriod(); const snap = S.snapshot(); const c = A.cockpit(snap, p);
      const pc = G.periodControl(() => G.route());
      const fmtLabel = (iso) => U.fmtShort(iso);
      host.innerHTML = `
        ${head(t('g.title.cockpit'), U.esc(periodText(p)), pc, `<a class="btn btn--primary" href="#/collection/new">${U.esc(t('g.newCar'))}</a>`)}
        <section class="cluster cluster--cockpit" aria-label="${U.esc(t('g.cluster'))}">
          <a class="cluster__item cluster__item--primary" href="#/collection?status=published" title="${U.esc(t('g.dial.openAvailable'))}">
            ${CH.gauge({ value: c.available, pointerValue: c.stockTotal ? c.available / c.stockTotal * 100 : 0, max: 100, fixedMax: true, scaleUnit: '%', label: t('g.k.available'), sub: t('g.dial.available', { n: c.stockTotal, pct: c.stockTotal ? Math.round(c.available / c.stockTotal * 100) : 0 }), id: 'dial-available' })}
            <span class="cluster__tap">${U.esc(t('g.dial.click'))} ↗</span>
          </a>
          <a class="cluster__item cluster__item--aux" href="#/collection?status=arrivals&period=${encodeURIComponent(p.key)}${p.key === 'custom' ? `&from=${encodeURIComponent(new Date(p.from).toISOString().slice(0, 10))}&to=${encodeURIComponent(new Date(p.to).toISOString().slice(0, 10))}` : ''}" title="${U.esc(t('g.dial.openNew'))}">
            ${CH.gauge({ value: c.newInPeriod, max: Math.max(5, c.newInPeriod), label: t('g.k.new'), sub: t('g.dial.new', { n: c.newInPeriod }) })}
            <span class="cluster__tap">${U.esc(t('g.dial.click'))} ↗</span>
          </a>
          <a class="cluster__item cluster__item--aux" href="#/collection?status=reserved" title="${U.esc(t('g.dial.openReserved'))}">
            ${CH.gauge({ value: c.reserved, max: Math.max(1, c.stockTotal), label: t('g.k.reserved'), sub: t('g.dial.reserved', { n: c.stockTotal }) })}
            <span class="cluster__tap">${U.esc(t('g.dial.click'))} ↗</span>
          </a>
          <a class="cluster__item cluster__item--primary" href="#/collection?status=sold&period=${encodeURIComponent(p.key)}${p.key === 'custom' ? `&from=${encodeURIComponent(new Date(p.from).toISOString().slice(0, 10))}&to=${encodeURIComponent(new Date(p.to).toISOString().slice(0, 10))}` : ''}" title="${U.esc(t('g.dial.openSold'))}">
            ${CH.gauge({ value: c.soldInPeriod, max: Math.max(5, c.soldInPeriod), label: t('g.k.sold'), sub: t('g.dial.sold', { n: c.soldTotal }) })}
            <span class="cluster__tap">${U.esc(t('g.dial.click'))} ↗</span>
          </a>
        </section>
        <div class="odos">
          ${CH.odometer(c.searches, t('g.k.searches'), t('g.def.searches'))}
          ${CH.odometer(c.uniqueSearchers, t('g.k.uniqueSearchers'), t('g.def.unique'))}
          ${CH.odometer(c.persons, t('g.k.persons'), t('g.def.persons'))}
          ${CH.odometer(c.visits, t('g.k.visits'), t('g.dial.helpVisits'))}
          ${CH.odometer(c.mandatesNew, t('g.k.mandates'), t('g.dial.helpMandates'))}
          ${CH.odometer(c.alertsActive, t('g.k.alerts'), t('g.dial.helpAlerts'))}
          ${CH.odometer(c.notificationsSent, t('g.k.notifications'), t('g.dial.helpNotifications'))}
        </div>
        ${readingStrip(c, A.radar(snap, p).top10[0])}
        <div class="row row--wide">
          <section class="panel"><h2 class="panel__title">${U.esc(t('g.p.timeline'))}</h2><p class="panel__hint">${U.esc(t(c.series.step > U.DAY ? 'g.p.perWeek' : 'g.p.perDay'))}</p>
            ${CH.line({ labels: c.series.labels, fmtLabel, series: [{ name: t('g.k.visits'), values: c.series.visits }, { name: t('g.k.mandates'), values: c.series.mandates }, { name: t('g.k.alertsNew'), values: c.series.alerts }] })}</section>
          <section class="panel"><h2 class="panel__title">${U.esc(t('g.p.topViewed'))}</h2><p class="panel__hint">${U.esc(t('g.p.topViewedHint'))}</p>
            ${c.topViewed.length ? `<table class="table"><tbody>${c.topViewed.map((x) => `<tr><td>${G.thumb(x.vehicle)}</td><td><a href="#/collection/${x.vehicle.id}" class="vrow-name">${U.esc(G.name(x.vehicle))}</a></td><td class="num"><strong>${x.n}</strong></td></tr>`).join('')}</tbody></table>` : `<p class="empty">${U.esc(t('g.noData'))}</p>`}</section>
        </div>
        <div class="row row--3">
          <section class="panel"><h2 class="panel__title">${U.esc(t('g.p.brands'))}</h2><p class="panel__hint">${U.esc(t('g.p.brandsHint'))}</p>
            ${c.topBrands.length ? CH.bars(c.topBrands.map((b) => ({ label: b.make, value: b.n }))) : `<p class="empty">${U.esc(t('g.noData'))}</p>`}</section>
          <section class="panel"><h2 class="panel__title">${U.esc(t('g.p.zero'))}</h2><p class="panel__hint">${U.esc(t('g.p.zeroHint'))}</p>
            ${c.zeroResults.length ? CH.bars(c.zeroResults.map((z) => ({ label: z.label, value: z.n, flag: true }))) : `<p class="empty">${U.esc(t('g.noData'))}</p>`}
            <p style="margin-top:16px"><a class="btn btn--small" href="#/radar">${U.esc(t('g.openRadar'))}</a></p></section>
          <section class="panel"><h2 class="panel__title">${U.esc(t('g.p.measure'))}</h2>
            <dl class="defs"><dt>${U.esc(t('g.m.what'))}</dt><dd>${U.esc(t('g.m.whatText'))}</dd>
            <dt>${U.esc(t('g.m.demo'))}</dt><dd>${U.esc(t('g.m.demoText'))}</dd>
            <dt>${U.esc(t('g.m.prod'))}</dt><dd>${U.esc(t('g.m.prodText'))}</dd></dl></section>
        </div>`;
      pc.bind(host);
      CH.sweep(host);
    },
  });

  /* ======================= MARKET RADAR ======================= */
  let selectedKey = null;
  const trendHtml = (tr) => {
    if (tr.dir === 'na') return `<span class="trend trend--na">${U.esc(t('r.trend.na'))}</span>`;
    const sign = tr.pct > 0 ? '+' : '';
    const arrow = { up: '↗', down: '↘', flat: '→' }[tr.dir];
    return `<span class="trend trend--${tr.dir}">${arrow} ${sign}${tr.pct} %</span>`;
  };
  const stockText = (g) => (g.inStock ? t('r.inStockN', { n: g.inStock }) : g.reserved ? t('r.reservedOnly', { n: g.reserved }) : t('r.notInStock'));

  /* Alertes Notify-Me confirmées (toutes dates) qui recevraient un e-mail si ce modèle était publié */
  const notifyCount = (g, snap) => snap.alerts.filter((a) => a.status === 'confirmed' && a.criteria && !a.criteria.all
    && EDP.match.norm(a.criteria.make) === EDP.match.norm(g.make) && EDP.match.modelMatches(g.model, a.criteria.model)).length;

  function focusCard(g, snap) {
    if (!g) return `<p class="empty">${U.esc(t('g.noData'))}</p>`;
    const label = `${g.make} ${g.model}`.trim();
    const row = (labelKey, val, hintKey) => `<dt>${U.esc(t(labelKey))}<span class="kv__hint">${U.esc(t(hintKey))}</span></dt><dd>${val}</dd>`;
    const n = notifyCount(g, snap);
    return `<h3>${U.esc(label)}</h3>
      ${g.high ? `<span class="high-demand">${U.esc(t('r.highDemand'))}</span>` : ''}
      ${g.small ? `<span class="small-sample">${U.esc(t('r.smallSample'))}</span>` : ''}
      <dl class="kv">
        ${row('g.k.searches', g.searches, 'rd.searches.short')}
        ${row('g.k.uniqueSearchers', g.uniqueSearchers, 'rd.uniqueSearchers.short')}
        ${row('r.persons', g.persons, 'rd.persons.short')}
        ${row('r.mandates', g.mandates, 'rd.mandates.short')}
        ${row('r.alerts', g.alerts, 'rd.alerts.short')}
        ${row('r.notifyNext', n, 'rd.notifyNext.short')}
        ${row('r.stock', U.esc(stockText(g)), 'rd.stock.short')}
        ${row('r.trend', trendHtml(g.trend), 'rd.trend.short')}
      </dl>
      <p class="kv__read">${U.esc(t('rd.focusRead', { s: g.searches, u: g.uniqueSearchers, p: g.persons }))}</p>
      <div class="desk__actions">
        <a class="btn btn--small" href="#/demandes">${U.esc(t('r.seeMandates'))}</a>
        <a class="btn btn--small btn--primary" href="#/collection/new?make=${encodeURIComponent(g.make)}&model=${encodeURIComponent(g.model)}">${U.esc(t('r.addCar'))}</a>
      </div>`;
  }

  G.register('radar', {
    render(host) {
      const p = G.currentPeriod(); const snap = S.snapshot(); const r = A.radar(snap, p);
      const pc = G.periodControl(() => G.route());
      if (!r.groups.find((g) => g.key === selectedKey)) selectedKey = r.groups[0] && r.groups[0].key;
      const sel = r.groups.find((g) => g.key === selectedKey);
      const vehicles = S.vehicles().filter((v) => v.status !== 'archived' && v.status !== 'sold');
      const openMandates = snap.mandates.filter((m) => m.status !== 'closed');
      const byStatus = ['new', 'progress', 'proposed'].map((s) => ({ s, n: openMandates.filter((m) => m.status === s).length }));

      host.innerHTML = `
        ${head('Market Radar', U.esc(`${t('r.sub')} ${periodText(p)}.`), pc)}
        ${r.smallOverall ? `<p class="notice" style="margin-bottom:16px"><span>${U.esc(t('r.smallOverall', { n: r.totalUnique }))}</span></p>` : ''}
        <div class="radar-wrap">
          <section class="panel radar-panel" aria-label="${U.esc(t('r.radarLabel'))}">
            ${CH.radar(r.groups)}
            <p id="radar-desc" class="radar-legend"><span><i style="background:#ff7a5c"></i>${U.esc(t('r.lg.missing'))}</span><span><i style="background:#f0c060"></i>${U.esc(t('r.lg.reserved'))}</span><span><i style="background:#8fe0a5"></i>${U.esc(t('r.lg.stock'))}</span><span>${U.esc(t('r.lg.center'))}</span></p>
          </section>
          <div style="display:grid;gap:16px;align-content:start">
            <section class="panel focus-card" data-focus aria-live="polite">${focusCard(sel, snap)}</section>
            <section class="panel"><h2 class="panel__title">${U.esc(t('r.signals'))}</h2><p class="panel__hint">${U.esc(t('r.signalsHint', { n: EDP.config.radar.highPersons }))}</p>
              ${r.signals.length ? r.signals.slice(0, 5).map((g) => `<div class="signal${g.inStock ? ' signal--ok' : ''}"><strong>${U.esc(t('r.signalText', { n: g.persons, car: `${g.make} ${g.model}`.trim() }))}</strong><span>${U.esc(stockText(g))}</span></div>`).join('') : `<p class="muted">${U.esc(t('r.noSignals'))}</p>`}
            </section>
          </div>
        </div>

        <section class="panel" style="margin-bottom:16px"><h2 class="panel__title">${U.esc(t('r.missing'))}</h2><p class="panel__hint">${U.esc(t('r.missingHint'))}</p>
          ${r.missing.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${U.esc(t('r.model'))}</th><th class="num">${U.esc(t('g.k.searches'))}</th><th class="num">${U.esc(t('g.k.uniqueSearchers'))}</th><th class="num">${U.esc(t('r.mandates'))}</th><th class="num">${U.esc(t('r.persons'))}</th><th>${U.esc(t('r.stock'))}</th><th>${U.esc(t('r.signal'))}</th></tr></thead><tbody>
          ${r.missing.map((g) => `<tr><td><strong>${U.esc(`${g.make} ${g.model}`)}</strong>${g.small ? `<br><span class="small-sample">${U.esc(t('r.smallSample'))}</span>` : ''}</td><td class="num">${g.searches}</td><td class="num">${g.uniqueSearchers}</td><td class="num">${g.mandates}</td><td class="num">${g.persons}</td><td>${U.esc(stockText(g))}</td><td>${g.high ? `<span class="high-demand">${U.esc(t('r.highDemand'))}</span>` : '—'}</td></tr>`).join('')}
          </tbody></table></div><p class="table-legend">${U.esc(t('rd.legend'))}</p>` : `<p class="empty">${U.esc(t('g.noData'))}</p>`}</section>

        <section class="panel" style="margin-bottom:16px"><h2 class="panel__title">${U.esc(t('r.top10'))}</h2><p class="panel__hint">${U.esc(t('r.top10Hint'))}</p>
          <div class="table-wrap"><table class="table"><thead><tr><th class="num">#</th><th>${U.esc(t('r.model'))}</th><th class="num">${U.esc(t('g.k.searches'))}</th><th class="num">${U.esc(t('g.k.uniqueSearchers'))}</th><th class="num">${U.esc(t('r.persons'))}</th><th>${U.esc(t('r.stock'))}</th><th>${U.esc(t('r.trend'))}</th></tr></thead><tbody>
          ${r.top10.map((g, i) => `<tr><td class="num">${i + 1}</td><td><button type="button" class="btn btn--quiet btn--small" data-pick="${U.esc(g.key)}">${U.esc(`${g.make} ${g.model}`)}</button></td><td class="num">${g.searches}</td><td class="num">${g.uniqueSearchers}</td><td class="num">${g.persons}</td><td>${U.esc(stockText(g))}</td><td>${trendHtml(g.trend)}</td></tr>`).join('')}
          </tbody></table></div><p class="table-legend">${U.esc(t('rd.legend'))}</p></section>

        <div class="row row--2">
          <section class="panel"><h2 class="panel__title">${U.esc(t('r.decades'))}</h2><p class="panel__hint">${U.esc(t('r.decadesHint'))}</p>${CH.histogram(r.decades.map((d) => ({ label: t('filter.decade', { d: d.label }), value: d.value })))}</section>
          <section class="panel"><h2 class="panel__title">${U.esc(t('r.prices'))}</h2><p class="panel__hint">${U.esc(t('r.pricesHint'))}</p>${CH.histogram(r.prices.map((x) => ({ label: x.key === 'none' ? t('r.noBudget') : t(`price.${x.key}`), value: x.value })))}</section>
        </div>

        <div class="row row--2">
          <section class="panel"><h2 class="panel__title">${U.esc(t('r.brands'))}</h2><p class="panel__hint">${U.esc(t('r.brandsHint'))}</p>
            <div class="table-wrap"><table class="table"><thead><tr><th>${U.esc(t('filter.make'))}</th><th class="num">${U.esc(t('g.k.uniqueSearchers'))}</th><th class="num">${U.esc(t('r.persons'))}</th><th class="num">${U.esc(t('r.stockShort'))}</th></tr></thead><tbody>
            ${r.brands.map((b) => `<tr><td>${U.esc(b.make)}</td><td class="num">${b.demand}</td><td class="num">${b.persons}</td><td class="num">${b.stock === 0 ? `<span class="status status--sold">0</span>` : b.stock}</td></tr>`).join('')}
            </tbody></table></div></section>
          <section class="panel"><h2 class="panel__title">${U.esc(t('r.match'))}</h2><p class="panel__hint">${U.esc(t('r.matchHint'))}</p>
            <div class="field"><label for="match-car">${U.esc(t('r.matchPick'))}</label><select class="select" id="match-car"><option value="">—</option>${vehicles.map((v) => `<option value="${v.id}">${U.esc(G.name(v))}${v.year ? ` (${v.year})` : ''}, ${U.esc(t(`status.${v.status}`))}</option>`).join('')}</select></div>
            <div data-match-out></div></section>
        </div>

        <section class="panel"><h2 class="panel__title">${U.esc(t('r.mandatesOverview'))}</h2>
          <div class="odos">${byStatus.map((x) => CH.odometer(x.n, t(`m.status.${x.s}`))).join('')}</div>
          <div class="table-wrap"><table class="table"><thead><tr><th>${U.esc(t('m.date'))}</th><th>${U.esc(t('m.client'))}</th><th>${U.esc(t('m.criteria'))}</th><th>${U.esc(t('m.status'))}</th></tr></thead><tbody>
          ${openMandates.slice(0, 6).map((m) => `<tr><td>${U.esc(U.fmtShort(m.createdAt))}</td><td>${U.esc(m.name)}</td><td>${U.esc(G.criteria(m))}</td><td>${U.esc(t(`m.status.${m.status}`))}</td></tr>`).join('')}
          </tbody></table></div><p style="margin-top:12px"><a class="btn btn--small" href="#/demandes">${U.esc(t('r.allMandates'))}</a></p></section>`;

      pc.bind(host);
      const select = (key) => {
        selectedKey = key; const g = r.groups.find((x) => x.key === key);
        U.$('[data-focus]', host).innerHTML = focusCard(g, snap);
        U.$$('.blip', host).forEach((b) => b.classList.toggle('is-selected', b.dataset.blip === key));
      };
      U.$$('.blip', host).forEach((b) => {
        b.addEventListener('click', () => select(b.dataset.blip));
        b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(b.dataset.blip); } });
      });
      U.$$('[data-pick]', host).forEach((b) => b.addEventListener('click', () => { select(b.dataset.pick); U.$('[data-focus]', host).scrollIntoView({ behavior: 'smooth', block: 'center' }); }));
      if (selectedKey) select(selectedKey);
      U.$('#match-car', host).addEventListener('change', (e) => {
        const out = U.$('[data-match-out]', host); const v = S.vehicle(e.target.value);
        if (!v) { out.innerHTML = ''; return; }
        const m = S.matchesFor(v);
        const row = (crit, who, r2) => `<li>${U.esc(who)}, <span class="faint">${U.esc(G.criteria(crit))}</span> ${r2.partial ? `<span class="tag tag--hearsay">${U.esc(t('r.partial'))}</span>` : `<span class="tag tag--doc">${U.esc(t('r.full'))}</span>`}</li>`;
        out.innerHTML = `<p><strong>${U.esc(t('r.matchResult', { m: m.mandates.length, a: m.alerts.length }))}</strong></p>
          ${m.mandates.length ? `<p class="faint">${U.esc(t('r.mandates'))}</p><ul>${m.mandates.slice(0, 8).map((x) => row(x.m, x.m.name, x.r)).join('')}</ul>` : ''}
          ${m.alerts.length ? `<p class="faint">${U.esc(t('r.alerts'))}</p><ul>${m.alerts.slice(0, 8).map((x) => row(x.a.criteria, U.maskEmail(x.a.email), x.r)).join('')}</ul>` : ''}
          <p class="faint">${U.esc(t('r.partialHint'))}</p>`;
      });
    },
  });
})(window.EDP);
