/* =========================================================================
   EAU DE PÉTROLE — Central Garage : coque de l'application
   Routes : #/cockpit  #/radar  #/collection  #/collection/new
            #/collection/<id>  #/demandes  #/evenements  #/partenaires  #/journal
   ⚠ Démo sans authentification. En production : Supabase Auth + MFA,
     contrôles côté serveur (RLS), aucune clé dans le code public.
   ========================================================================= */
window.EDP = window.EDP || {};

(function (EDP) {
  'use strict';
  const U = EDP.util; const S = EDP.store; const t = (k, v) => EDP.i18n.t(k, v);

  const G = {
    views: {},
    period: { key: '30d', custom: null },
    dirty: false,
    current: null,
  };

  G.register = (name, view) => { G.views[name] = view; };

  /* ---------- Libellés et petits rendus partagés ---------- */
  G.name = (v) => `${v.make || '—'} ${v.model || ''}`.trim();
  G.price = (v) => (v.priceOnRequest || v.price == null ? t('car.priceOnRequest') : U.fmtPrice(v.price));
  G.status = (s) => `<span class="status status--${s}">${U.esc(t(`status.${s}`))}</span>`;
  G.thumb = (v) => {
    const p = v.photos && v.photos[0];
    return `<img class="vrow-thumb${EDP.media.isPhoto(p) ? ' is-photo' : ''}" alt="" loading="lazy" ${EDP.media.imgAttrs(p, v, 'thumb')}>`;
  };
  G.showroomUrl = (v, preview) => `../voiture.html?id=${encodeURIComponent(v.slug)}${preview ? '&apercu=1' : ''}`;
  G.when = (iso) => (iso ? U.fmtDateTime(iso) : '—');
  G.criteria = (c) => (EDP.forms ? EDP.forms.criteriaText(c) : `${c.make || ''} ${c.model || ''}`);

  /* ---------- Sélecteur de période (Cockpit + Radar) ---------- */
  G.periodControl = (onChange) => {
    const keys = ['today', '7d', '30d', '90d', 'year', 'custom'];
    const html = `<div class="periods" role="group" aria-label="${U.esc(t('g.period'))}">
      ${keys.map((k) => `<button type="button" data-period="${k}" aria-pressed="${G.period.key === k}">${U.esc(t(`g.period.${k}`))}</button>`).join('')}
      <span class="periods__custom" ${G.period.key === 'custom' ? '' : 'hidden'}>
        <input class="input" type="date" data-p-from aria-label="${U.esc(t('g.period.from'))}" value="${U.esc(G.period.custom ? G.period.custom.from : '')}">
        <input class="input" type="date" data-p-to aria-label="${U.esc(t('g.period.to'))}" value="${U.esc(G.period.custom ? G.period.custom.to : '')}">
      </span></div>`;
    const bind = (root) => {
      U.$$('[data-period]', root).forEach((b) => b.addEventListener('click', () => {
        G.period.key = b.dataset.period;
        if (G.period.key === 'custom' && !G.period.custom) {
          const to = new Date(); const from = new Date(Date.now() - 60 * U.DAY);
          G.period.custom = { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
        }
        onChange();
      }));
      const f = U.$('[data-p-from]', root); const tt = U.$('[data-p-to]', root);
      [f, tt].forEach((el) => el && el.addEventListener('change', () => { G.period.custom = { from: f.value, to: tt.value }; onChange(); }));
    };
    return { html, bind };
  };
  G.currentPeriod = () => EDP.analytics.period(G.period.key, Date.now(), G.period.custom);

  /* ---------- Pastilles du menu ---------- */
  G.badges = () => {
    const snap = S.snapshot();
    const r = EDP.analytics.radar(snap, EDP.analytics.period('90d'));
    const req = snap.mandates.filter((m) => m.status === 'new').length + snap.visits.filter((v) => v.status === 'new').length;
    const set = (k, n, label) => { const b = U.$(`[data-badge="${k}"]`); if (!b) return; b.hidden = !n; b.textContent = n; b.setAttribute('aria-label', label); };
    set('radar', r.signals.length, t('g.badge.signals', { n: r.signals.length }));
    set('requests', req, t('g.badge.requests', { n: req }));
  };

  /* ---------- Routeur ---------- */
  G.route = () => {
    const parts = (location.hash.replace(/^#\/?/, '').split('?')[0] || 'cockpit').split('/');
    let name = parts[0]; const params = parts.slice(1);
    if (name === 'collection' && params[0]) name = 'editor';
    if (!G.views[name]) name = 'cockpit';
    if (G.dirty && G.current === 'editor' && name !== 'editor' && !window.confirm(t('g.leaveUnsaved'))) { history.back(); return; }
    G.dirty = false; G.current = name;
    U.$$('[data-route]').forEach((a) => a.setAttribute('aria-current', a.dataset.route === (name === 'editor' ? 'collection' : name) ? 'page' : 'false'));
    const host = U.$('[data-view]');
    host.innerHTML = '';
    G.views[name].render(host, params);
    EDP.i18n.apply(host);
    EDP.media.hydrate(host);
    U.setTitle(`${t(`g.title.${name}`)} — Central Garage`);
    host.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    G.badges();
  };
  G.rerender = () => { if (!G.dirty) G.route(); else G.badges(); };

  /* ---------- Démarrage ---------- */
  G.start = () => {
    EDP.i18n.init();
    S.init();
    EDP.chrome.demoBar('garage');
    const gate = U.$('[data-gate]'); const app = U.$('[data-app]');
    EDP.chrome.scene(U.$('[data-gate-scene]'), { slot: 'garage', root: '../', creditEl: U.$('[data-gate-credit]') });
    const open = () => { gate.hidden = true; app.hidden = false; G.route(); };
    let entered = false; try { entered = sessionStorage.getItem('edp-gate') === '1'; } catch (e) { entered = false; }
    if (entered) open();
    U.$('[data-gate-enter]').addEventListener('click', () => { try { sessionStorage.setItem('edp-gate', '1'); } catch (e) { /* ignore */ } open(); });
    window.addEventListener('hashchange', () => { if (!app.hidden) G.route(); });
    document.addEventListener('edp:lang', () => { if (!app.hidden) G.rerender(); });
    S.on(({ remote, reason }) => { if (!app.hidden && (remote || reason === 'reset')) G.rerender(); });
    window.addEventListener('beforeunload', (e) => { if (G.dirty) { e.preventDefault(); e.returnValue = ''; } });
  };

  EDP.garage = G;
})(window.EDP);
