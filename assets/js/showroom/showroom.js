/* =========================================================================
   EAU DE PÉTROLE — Showroom (page d'accueil)
   ========================================================================= */
(async function (EDP) {
  'use strict';
  const U = EDP.util; const S = EDP.store; const F = EDP.forms; const t = (k, v) => EDP.i18n.t(k, v);

  EDP.i18n.init();
  try{await S.init()}catch(e){document.querySelector('main').innerHTML='<p class="wrap">Catalogue indisponible. Contactez le showroom au +352 661 333 330.</p>';return}
  EDP.chrome.demoBar('showroom');
  EDP.chrome.scene(U.$('[data-scene]'), { creditEl: U.$('[data-hall-credit]') });
  EDP.chrome.nav();

  const filters = { q: '', make: '', era: '', price: '', status: 'available' };
  let list = []; let catalogLimit = EDP.config.pageSize;
  const hall = U.$('.hall');
  window.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    const target=e.target;
    if(target.isContentEditable||target.closest?.('input,select,textarea,[role=slider],dialog,[role=dialog]')||document.querySelector('dialog[open]'))return;
    const box=hall.getBoundingClientRect();
    if(box.bottom<box.height*.4||box.top>innerHeight*.6||!tt.count)return;
    e.preventDefault();e.stopPropagation();
    hall.querySelector(e.key==='ArrowRight'?'[data-tt-next]':'[data-tt-prev]').click();
  },true);

  /* ---------- Libellés communs ---------- */
  const priceLabel = (v) => (v.status === 'sold' ? t('status.sold') : v.priceOnRequest || v.price == null ? t('car.priceOnRequest') : U.fmtPrice(v.price));
  const yearLabel = (v) => v.year || t('car.yearTbc');
  const href = (v) => `voiture.html?id=${encodeURIComponent(v.slug)}`;
  const sourceNote = (v) => (v.source === 'site' ? t('car.fromSite') : v.demo ? t('car.demoVehicle') : '');

  /* ---------- Filtres ---------- */
  function fillFilters() {
    const opt = (v, l, sel) => `<option value="${U.esc(v)}" ${sel === String(v) ? 'selected' : ''}>${U.esc(l)}</option>`;
    U.$('#f-make').innerHTML = opt('', t('filter.allMakes'), filters.make) + S.publicMakes().map((m) => opt(m, m, filters.make)).join('');
    U.$('#f-era').innerHTML = opt('', t('filter.allEras'), filters.era) + S.publicEras().map((d) => opt(d, t('filter.decade', { d }), filters.era)).join('');
    U.$('#f-price').innerHTML = opt('', t('filter.allPrices'), filters.price) + ['lt30', '30-60', '60-120', 'gt120', 'request'].map((k) => opt(k, t(`price.${k}`), filters.price)).join('');
    U.$('#f-status').innerHTML = ['available', 'published', 'reserved', 'sold', 'all'].map((k) => opt(k, t(`filter.st.${k}`), filters.status)).join('');
  }
  U.$('#f-q').addEventListener('input', U.debounce((e) => { filters.q = e.target.value; refresh(); }, 180));
  ['make', 'era', 'price', 'status'].forEach((k) => U.$(`#f-${k}`).addEventListener('change', (e) => { filters[k] = e.target.value; refresh(); }));
  U.$('[data-filters-toggle]').addEventListener('click', (e) => {
    const box = U.$('[data-filters]'); const open = box.classList.toggle('is-open'); e.currentTarget.setAttribute('aria-expanded', String(open));
  });

  /* ---------- Plateau : voitures photographiées dans la lumière ---------- */
  const plate = U.$('[data-plate]');
  const dial = U.$('[data-dial]');
  const hasPhoto = (v) => EDP.media.isPhoto(v.photos && v.photos[0]);
  let stage = [];
  /* Cadran : un repère par voiture sur un arc ; l'arc tourne, le repère actif reste au sommet */
  function drawDial(i, n) {
    if (!dial) return;
    if (!n) { dial.innerHTML = ''; return; }
    const step = Math.min(14, 300 / Math.max(n, 1));
    const ticks = Array.from({ length: n }, (_, k) => {
      const a = (k * step * Math.PI) / 180; const r1 = 120; const r2 = k === i ? 108 : 113;
      const x1 = 120 + r1 * Math.sin(a); const y1 = 132 - r1 * Math.cos(a); const x2 = 120 + r2 * Math.sin(a); const y2 = 132 - r2 * Math.cos(a);
      return `<line class="arc-tick${k === i ? ' is-active' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    }).join('');
    if (!dial.querySelector('.arc-ticks') || +dial.dataset.n !== n) {
      dial.dataset.n = n;
      dial.innerHTML = `<path class="arc-track" d="M${(120 - 120 * Math.sin(0.72)).toFixed(1)} ${(132 - 120 * Math.cos(0.72)).toFixed(1)} A120 120 0 0 1 ${(120 + 120 * Math.sin(0.72)).toFixed(1)} ${(132 - 120 * Math.cos(0.72)).toFixed(1)}"/>
        <g class="arc-ticks"></g><path class="arc-index" d="M116 4 L124 4 L120 10 Z"/>`;
    }
    const g = dial.querySelector('.arc-ticks'); g.innerHTML = ticks;
    g.style.transform = `rotate(${-i * step}deg)`;
  }
  const tt = new EDP.Turntable(U.$('[data-turntable]'), {
    labelFor: (v, active) => `${v.make} ${v.model}, ${yearLabel(v)}${active ? ` — ${t('tt.openHint')}` : ''}`,
    onOpen: (v) => { location.href = href(v); },
    onTurn: (on) => { hall.classList.toggle('is-turning', on); plate.classList.toggle('is-changing', on); },
    onChange: (v, i, n) => {
      U.$('[data-counter]').innerHTML = n ? `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}<small>${U.esc(t('tt.onStage'))}</small>` : '';
      drawDial(i, n);
      if (!v) { plate.innerHTML = ''; return; }
      const note = sourceNote(v);
      plate.innerHTML = `
        <p class="cap__make">${U.esc(v.make)}</p>
        <h2 class="cap__model">${U.esc(v.model)}</h2>
        <p class="cap__meta"><span>${U.esc(yearLabel(v))}</span><span>${U.esc(priceLabel(v))}</span><span class="status status--${v.status}">${U.esc(t(`status.${v.status}`))}</span></p>
        <div class="cap__actions"><a class="cap__cta" href="${href(v)}">${U.esc(t('tt.discover'))}</a>${v.isNew ? `<span class="cap__new">${U.esc(t('car.new'))}</span>` : ''}</div>
        ${note ? `<p class="cap__note">${U.esc(note)}</p>` : ''}`;
      plate.classList.remove('is-changing');
    },
  });
  U.$('[data-tt-prev]').addEventListener('click', () => tt.prev());
  U.$('[data-tt-next]').addEventListener('click', () => tt.next());

  /* ---------- Catalogue ---------- */
  function renderCatalog() {
    const host = U.$('[data-catalog]');
    const slice = list.slice(0, catalogLimit);
    host.innerHTML = slice.map((v) => {
      const photo = v.photos && v.photos[0];
      return `<li><a class="car-card" href="${href(v)}">
        <span class="car-card__img${EDP.media.isPhoto(photo) ? ' is-photo' : ''}" data-photo><img alt="" loading="lazy" ${EDP.media.imgAttrs(photo, v, 'thumb')}>
          <span class="car-card__tags">${v.isNew ? `<span class="tag tag--new">${U.esc(t('car.new'))}</span>` : ''}${v.demo ? `<span class="tag tag--demo">${U.esc(t('car.demoShort'))}</span>` : ''}</span></span>
        <span class="car-card__make">${U.esc(v.make)}</span>
        <span class="car-card__name">${U.esc(v.model)}</span>
        <span class="car-card__meta"><span>${U.esc(yearLabel(v))}, ${U.esc(priceLabel(v))}</span><span class="status status--${v.status}">${U.esc(t(`status.${v.status}`))}</span></span>
      </a></li>`;
    }).join('') || `<li class="muted">${U.esc(t('tt.empty'))}</li>`;
    EDP.media.hydrate(host);
    U.$('[data-catalog-more]').hidden = list.length <= catalogLimit;
  }
  U.$('[data-catalog-more]').addEventListener('click', () => { catalogLimit += EDP.config.pageSize; renderCatalog(); });
  U.$$('[data-view]').forEach((b) => b.addEventListener('click', () => {
    const cat = b.dataset.view === 'catalog';
    U.$$('[data-view]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    U.$('#catalogue').hidden = !cat;
    if (cat) { renderCatalog(); U.$('#catalogue').scrollIntoView({ behavior: U.reducedMotion() ? 'auto' : 'smooth' }); }
  }));

  function refresh(opts = {}) {
    list = S.publicVehicles(filters);
    stage = list.filter(hasPhoto);
    tt.setItems(stage, opts);
    const empty = U.$('.tt__empty');
    if (empty) empty.innerHTML = list.length ? `${U.esc(t('tt.noPhotos', { n: list.length }))} <a href="#catalogue" data-show-catalog>${U.esc(t('tt.openCatalog'))}</a>` : U.esc(t('tt.empty'));
    U.$('[data-collection-count]').innerHTML = `${U.esc(t('tt.inCollection', { n: list.length }))}<small>${U.esc(t('tt.stageRule', { n: stage.length }))}</small>`;
    if (!U.$('#catalogue').hidden) renderCatalog();
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-show-catalog]')) { e.preventDefault(); U.$('[data-view="catalog"]').click(); } });

  /* ---------- Recherche ---------- */
  const sForm = U.$('[data-search-form]');
  const results = U.$('[data-results]');
  function fillSearch() {
    U.$('#makes-list').innerHTML = S.knownMakes().map((m) => `<option value="${U.esc(m)}"></option>`).join('');
    const b = U.$('#s-budget').value; const bd = U.$('#s-body').value;
    U.$('#s-budget').innerHTML = F.budgetOptions(b); U.$('#s-body').innerHTML = F.bodyOptions(bd);
  }
  function idle() { results.innerHTML = `<div class="results__idle"><p>${U.esc(t('search.idle'))}</p><button type="button" class="btn" data-notify-open>${U.esc(t('notify.cta'))}</button></div>`; }
  let lastCriteria = {}; let lastFound = null;
  sForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = U.formData(sForm);
    const c = { make: d.make, model: d.model, yearFrom: +d.yearFrom || null, yearTo: +d.yearTo || null, priceMax: +d.priceMax || null, body: d.body };
    if (!c.make && !c.model && !c.yearFrom && !c.yearTo && !c.priceMax && !c.body) { U.toast(t('search.errEmpty'), 'error'); return; }
    lastCriteria = c; lastFound = S.search(c);
    renderResults(c, lastFound);
  });
  function renderResults(c, found) {
    if (!found.length) {
      results.innerHTML = `<div class="dream">
        <h3 class="dream__title">${U.esc(t('search.dreamTitle'))}</h3>
        <p class="muted">${U.esc(t('search.dreamText', { c: F.criteriaText(c) }))}</p>
        <div class="dream__actions">
          <button type="button" class="btn btn--primary" data-mandate-open>${U.esc(t('mandate.cta'))}</button>
          <button type="button" class="btn" data-notify-open>${U.esc(t('notify.cta'))}</button>
        </div></div>`;
      return;
    }
    results.innerHTML = `<div class="results__head"><strong>${U.esc(t('search.found', { n: found.length }))}</strong><span class="faint">${U.esc(F.criteriaText(c))}</span></div>
      ${found.slice(0, 12).map((v) => { const ph = v.photos && v.photos[0]; return `<a class="result-row${EDP.media.isPhoto(ph) ? ' is-photo' : ''}" href="${href(v)}" data-photo>
        <img alt="" loading="lazy" ${EDP.media.imgAttrs(ph, v, 'thumb')}>
        <span><span class="car-card__make">${U.esc(v.make)}</span><br><span class="result-row__name">${U.esc(v.model)}</span><br><span class="faint">${U.esc(yearLabel(v))}</span></span>
        <span><strong>${U.esc(priceLabel(v))}</strong><br><span class="status status--${v.status}">${U.esc(t(`status.${v.status}`))}</span></span></a>`; }).join('')}
      <div class="notify-strip"><span>${U.esc(t('notify.strip'))}</span><button type="button" class="btn" data-notify-open>${U.esc(t('notify.cta'))}</button></div>`;
    EDP.media.hydrate(results);
  }
  U.$('[data-search-reset]').addEventListener('click', () => { sForm.reset(); lastCriteria = {}; lastFound = null; idle(); });
  results.addEventListener('click', (e) => {
    if (e.target.closest('[data-notify-open]')) F.openNotify(lastCriteria);
    if (e.target.closest('[data-mandate-open]')) F.openMandate(lastCriteria);
  });

  /* ---------- Événements ---------- */
  function renderEvents() {
    const today = new Date().toISOString().slice(0, 10);
    const evs = S.publicEvents();
    const row = (e, past) => {
      const d = new Date(`${e.date}T12:00:00`);
      return `<li class="event${past ? ' event--past' : ''}">
        <span class="event__date"><span class="event__day">${d.getDate()}</span><span class="event__month">${U.esc(U.fmtDate(d, { month: 'long', year: 'numeric' }))}</span></span>
        <span><h4 class="event__title">${U.esc(e.title)}</h4><span class="event__meta">${U.esc(e.time || '')}${e.time ? ', ' : ''}${U.esc(e.place || '')}${e.demo ? ` <span class="tag tag--demo">${U.esc(t('car.demoShort'))}</span>` : ''}</span></span>
        <button type="button" class="btn btn--small" data-event="${e.id}">${U.esc(t('events.details'))}</button></li>`;
    };
    const up = evs.filter((e) => e.date >= today); const past = evs.filter((e) => e.date < today).reverse();
    U.$('[data-events-upcoming]').innerHTML = up.map((e) => row(e, false)).join('') || `<li class="event"><span></span><span class="muted">${U.esc(t('events.none'))}</span></li>`;
    U.$('[data-events-past]').innerHTML = past.slice(0, 4).map((e) => row(e, true)).join('');
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-event]'); if (!b) return;
    const ev = S.publicEvents().find((x) => x.id === b.dataset.event); if (!ev) return;
    const img = ev.image ? await EDP.media.url(ev.image) : null;
    U.modal({
      title: ev.title,
      body: `${img ? `<img src="${U.esc(img)}" alt="" style="border-radius:6px;margin-bottom:16px">` : ''}<p><strong>${U.esc(U.fmtDate(`${ev.date}T12:00:00`, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}${ev.time ? `, ${U.esc(ev.time)}` : ''}</strong><br>${U.esc(ev.place || '')}</p><p>${U.esc(ev.description || '')}</p>${safeUrl(ev.link) ? `<p><a href="${U.esc(ev.link)}" target="_blank" rel="noopener">${U.esc(t('events.link'))}</a></p>` : ''}${ev.demo ? `<p class="faint">${U.esc(t('events.demoNote'))}</p>` : ''}`,
      actions: [{ label: t('ui.close'), kind: 'primary' }],
    });
  });

  /* ---------- Partenaires ---------- */
  function renderPartners() {
    const host = U.$('[data-partners]');
    host.innerHTML = S.publicPartners().map((p) => {
      const mono = p.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
      const inner = `<span class="enamel__logo">${p.logo ? `<img alt="" data-media="${U.esc(p.logo)}">` : U.esc(mono)}</span>
        <span><span class="enamel__cat">${U.esc(t(`partner.cat.${p.category}`))}</span><br><span class="enamel__name">${U.esc(p.name)}</span>
        <p class="enamel__desc">${U.esc(p.description || '')}</p></span>`;
      return safeUrl(p.website) ? `<a class="enamel" href="${U.esc(p.website)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="enamel">${inner}</div>`;
    }).join('');
    const demoNote = U.$('[data-partners-note]');
    if (demoNote) demoNote.hidden = !S.publicPartners().some((p) => p.demo);
    EDP.media.hydrate(host);
  }

  /* ---------- Rendu global + langue ---------- */
  function renderAll(opts) { fillFilters(); fillSearch(); refresh(opts); renderEvents(); renderPartners(); }
  document.addEventListener('edp:lang', () => {
    renderAll();
    if (lastFound) renderResults(lastCriteria, lastFound); else idle();
  });

  /* Synchronisation : une voiture publiée dans le Garage (autre onglet) arrive sur le plateau */
  S.on(({ reason, detail, remote }) => {
    if (!remote) return;
    const before = tt.active && tt.active.id;
    fillFilters(); renderEvents(); renderPartners();
    if (reason === 'published' && detail.first) {
      refresh({ focusId: before });
      const v = list.find((x) => x.id === detail.id);
      if (v && hasPhoto(v)) { setTimeout(() => tt.focusId(v.id), 300); U.toast(t('tt.arrived', { car: `${v.make} ${v.model}` }), 'success'); }
      else if (v) U.toast(t('tt.arrivedCatalog', { car: `${v.make} ${v.model}` }), 'success');
    } else refresh({ focusId: before });
  });

  /* ---------- L'allumage : un seul moment orchestré ---------- */
  renderAll();
  idle();
  EDP.photo('house').then((r) => {
    const f = U.$('[data-house-photo]'); if (!f || !r) return;
    f.style.backgroundImage = `url("${r.src}")`;
    if (r.placeholder) U.$('[data-house-credit]').textContent = r.credit;
  });
  if (stage.length > 1 && !U.reducedMotion()) {
    setTimeout(() => { hall.classList.add('is-open'); tt.setItems(stage, { spinFrom: -1.4 }); }, 1050);
  } else hall.classList.add('is-open');
})(window.EDP);

// Keep transparent lower margins from lifting keyed cars above their shadows.
(() => {
 const hall=document.querySelector('.hall');
 if(!hall)return;
 function ground(img){
  if(!img.matches('.tt-car.is-cutout .tt-car__img')||!img.naturalWidth)return;
  const canvas=document.createElement('canvas'),w=canvas.width=360,h=canvas.height=240;
  const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight);
  const dw=scale*img.naturalWidth,dh=scale*img.naturalHeight;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  try{
   ctx.drawImage(img,(w-dw)/2,h-dh,dw,dh);
   const p=ctx.getImageData(0,0,w,h).data;
   for(let y=h-1;y>=0;y--){
    let count=0;
    for(let x=0;x<w;x++)if(p[(y*w+x)*4+3]>145)count++;
    if(count>=6){
     img.parentElement.style.setProperty('--foot',((h-y-1)*100/h)+'%');
     break
    }
   }
  }catch{/* Remote images without pixel access retain bottom alignment. */}
 }
 hall.addEventListener('load',e=>ground(e.target),true);
 hall.querySelectorAll('.tt-car.is-cutout .tt-car__img').forEach(ground);
})();
