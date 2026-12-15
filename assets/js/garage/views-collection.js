/* =========================================================================
   EAU DE PÉTROLE — Collection et fiche d'atelier (éditeur)
   « Publier » met la voiture en ligne : base publique, recherche, plateau,
   badge « Nouveau », et alertes correspondantes (simulées) — une seule fois.
   ========================================================================= */
(function (EDP) {
  'use strict';
  const U = EDP.util; const S = EDP.store; const G = EDP.garage; const M = EDP.media;
  const t = (k, v) => EDP.i18n.t(k, v);
  const ANGLES = ['front34', 'side', 'rear34', 'interior', 'engine', 'detail'];
  const PAGE = 25;

  /* ======================= COLLECTION ======================= */
  const st = { q: '', status: 'all', make: '', sort: 'updated', page: 0, selected: new Set() };

  function sorted(list) {
    const by = {
      updated: (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt),
      published: (a, b) => new Date(b.firstPublishedAt || 0) - new Date(a.firstPublishedAt || 0),
      priceAsc: (a, b) => (a.price || Infinity) - (b.price || Infinity),
      priceDesc: (a, b) => (b.price || 0) - (a.price || 0),
      year: (a, b) => (a.year || 9999) - (b.year || 9999),
      make: (a, b) => G.name(a).localeCompare(G.name(b)),
    }[st.sort];
    return list.slice().sort(by);
  }

  G.register('collection', {
    render(host) {
      const query = new URLSearchParams(location.hash.split('?')[1] || '');
      const linkedStatus = query.get('status');
      if (linkedStatus && ['published', 'reserved', 'sold', 'arrivals'].includes(linkedStatus)) st.status = linkedStatus;
      const linkedPeriod = query.get('period');
      const validPeriod = ['today','7d','30d','90d','year','custom'].includes(linkedPeriod) ? linkedPeriod : '30d';
      const customDates = validPeriod === 'custom' && /^\d{4}-\d{2}-\d{2}$/.test(query.get('from') || '') && /^\d{4}-\d{2}-\d{2}$/.test(query.get('to') || '') ? { from: query.get('from'), to: query.get('to') } : null;
      const arrivalPeriod = validPeriod === 'custom' && !customDates ? '30d' : validPeriod;
      const all = S.vehicles();
      const views = {}; S.snapshot().analytics.forEach((e) => { if (e.type === 'view' && Date.now() - new Date(e.ts) < 30 * U.DAY) views[e.vehicleId] = (views[e.vehicleId] || 0) + 1; });
      let list = all;
      if (st.status === 'arrivals') {
        const period = EDP.analytics.period(arrivalPeriod, Date.now(), customDates);
        list = list.filter((v) => v.firstPublishedAt && new Date(v.firstPublishedAt).getTime() >= period.from && new Date(v.firstPublishedAt).getTime() <= period.to);
      } else if (st.status !== 'all') {
        list = list.filter((v) => v.status === st.status);
        if (st.status === 'sold' && linkedPeriod) {
          const period = EDP.analytics.period(arrivalPeriod, Date.now(), customDates);
          list = list.filter((v) => v.soldAt && new Date(v.soldAt).getTime() >= period.from && new Date(v.soldAt).getTime() <= period.to);
        }
      }
      if (st.make) list = list.filter((v) => v.make === st.make);
      if (st.q) { const q = U.norm(st.q); list = list.filter((v) => U.norm(`${v.make} ${v.model} ${v.year || ''} ${v.slug}`).includes(q)); }
      list = sorted(list);
      const pages = Math.max(1, Math.ceil(list.length / PAGE)); st.page = Math.min(st.page, pages - 1);
      const slice = list.slice(st.page * PAGE, st.page * PAGE + PAGE);
      const counts = ['draft', 'published', 'reserved', 'sold', 'archived'].map((s) => `${t(`status.${s}`)} ${all.filter((v) => v.status === s).length}`).join(', ');
      const makes = [...new Set(all.map((v) => v.make))].sort();
      const opt = (v, l, cur) => `<option value="${U.esc(v)}" ${cur === v ? 'selected' : ''}>${U.esc(l)}</option>`;

      host.innerHTML = `
        <header class="desk__head"><div><h1 class="desk__title">${U.esc(t('g.title.collection'))}</h1><p class="desk__sub">${U.esc(t('c.count', { n: all.length }))} ${U.esc(counts)}</p></div>
          <div class="desk__actions"><a class="btn btn--primary" href="#/collection/new">${U.esc(t('g.newCar'))}</a></div></header>
        <div class="toolbar">
          <div class="field field--grow"><label for="c-q">${U.esc(t('filter.q'))}</label><input class="input" id="c-q" type="search" value="${U.esc(st.q)}" placeholder="${U.esc(t('filter.qPh'))}"></div>
          <div class="field"><label for="c-st">${U.esc(t('m.status'))}</label><select class="select" id="c-st">${opt('all', t('filter.st.all'), st.status)}${['draft', 'published', 'reserved', 'sold', 'archived'].map((s) => opt(s, t(`status.${s}`), st.status)).join('')}${opt('arrivals', t('g.k.new'), st.status)}</select></div>
          <div class="field"><label for="c-mk">${U.esc(t('filter.make'))}</label><select class="select" id="c-mk">${opt('', t('filter.allMakes'), st.make)}${makes.map((m) => opt(m, m, st.make)).join('')}</select></div>
          <div class="field"><label for="c-so">${U.esc(t('c.sort'))}</label><select class="select" id="c-so">${['updated', 'published', 'priceAsc', 'priceDesc', 'year', 'make'].map((s) => opt(s, t(`c.sort.${s}`), st.sort)).join('')}</select></div>
        </div>
        <div class="bulkbar" data-bulk ${st.selected.size ? '' : 'hidden'}>
          <strong data-bulk-n>${U.esc(t('c.selected', { n: st.selected.size }))}</strong>
          <button type="button" class="btn btn--small btn--primary" data-screen>Exposition</button><button type="button" class="btn btn--small" data-bulk-do="reserved">${U.esc(t('c.act.reserve'))}</button>
          <button type="button" class="btn btn--small" data-bulk-do="sold">${U.esc(t('c.act.sold'))}</button>
          <button type="button" class="btn btn--small" data-bulk-do="archived">${U.esc(t('c.act.archive'))}</button>
          <button type="button" class="btn btn--small btn--quiet" data-bulk-clear>${U.esc(t('c.clearSel'))}</button>
        </div>
        ${slice.length ? `<div class="table-wrap"><table class="table"><thead><tr>
          <th><input type="checkbox" data-all aria-label="${U.esc(t('c.selectPage'))}"></th><th></th><th>${U.esc(t('c.col.car'))}</th><th>${U.esc(t('m.status'))}</th><th class="num">${U.esc(t('filter.price'))}</th><th>${U.esc(t('c.col.updated'))}</th><th class="num">${U.esc(t('c.col.views'))}</th><th></th></tr></thead><tbody>
          ${slice.map((v) => `<tr>
            <td><input type="checkbox" data-sel="${v.id}" ${st.selected.has(v.id) ? 'checked' : ''} aria-label="${U.esc(t('c.selectOne', { car: G.name(v) }))}"></td>
            <td>${G.thumb(v)}</td>
            <td><a class="vrow-name" href="#/collection/${v.id}">${U.esc(G.name(v))}<small>${U.esc(v.year || t('car.yearTbc'))}${v.demo ? `, ${t('car.demoShort')}` : ''}${v.source === 'site' ? `, ${t('c.fromSite')}` : ''}</small></a></td>
            <td>${G.status(v.status)}</td><td class="num">${U.esc(G.price(v))}</td><td>${U.esc(U.fmtShort(v.updatedAt))}</td><td class="num">${views[v.id] || 0}</td>
            <td><a class="btn btn--small" href="#/collection/${v.id}">${U.esc(t('ui.edit'))}</a>${['published', 'reserved', 'sold'].includes(v.status) ? ` <a class="btn btn--small btn--quiet" href="${G.showroomUrl(v)}" target="edp-showroom">${U.esc(t('c.view'))}</a>` : ''}</td></tr>`).join('')}
          </tbody></table></div>
          <div class="pager"><button type="button" class="btn btn--small" data-page="-1" ${st.page ? '' : 'disabled'}>${U.esc(t('c.prev'))}</button><span>${U.esc(t('c.page', { p: st.page + 1, n: pages }))}</span><button type="button" class="btn btn--small" data-page="1" ${st.page < pages - 1 ? '' : 'disabled'}>${U.esc(t('c.next'))}</button></div>`
        : `<p class="empty">${U.esc(t('c.empty'))}</p>`}`;

      const re = () => G.route();
      U.$('#c-q', host).addEventListener('input', U.debounce((e) => { st.q = e.target.value; st.page = 0; re(); setTimeout(() => { const i = U.$('#c-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); }, 250));
      U.$('#c-st', host).addEventListener('change', (e) => { st.status = e.target.value; st.page = 0; history.replaceState(null, '', '#/collection'); re(); });
      U.$('#c-mk', host).addEventListener('change', (e) => { st.make = e.target.value; st.page = 0; re(); });
      U.$('#c-so', host).addEventListener('change', (e) => { st.sort = e.target.value; re(); });
      U.$$('[data-page]', host).forEach((b) => b.addEventListener('click', () => { st.page += +b.dataset.page; re(); }));
      const syncBulk = () => { const bar = U.$('[data-bulk]', host); bar.hidden = !st.selected.size; U.$('[data-bulk-n]', host).textContent = t('c.selected', { n: st.selected.size }); };
      U.$$('[data-sel]', host).forEach((c) => c.addEventListener('change', () => { if (c.checked) st.selected.add(c.dataset.sel); else st.selected.delete(c.dataset.sel); syncBulk(); }));
      const allBox = U.$('[data-all]', host);
      if (allBox) allBox.addEventListener('change', () => { slice.forEach((v) => (allBox.checked ? st.selected.add(v.id) : st.selected.delete(v.id))); re(); });
      U.$('[data-bulk-clear]', host).addEventListener('click', () => { st.selected.clear(); re(); });
      U.$('[data-screen]',host).onclick=()=>{EDP.expo.selection=[...st.selected];location.hash='#/display'};
      U.$$('[data-bulk-do]', host).forEach((b) => b.addEventListener('click', () => {
        const status = b.dataset.bulkDo; const ids = [...st.selected];
        U.modal({ title: t('c.bulkTitle'), body: `<p>${U.esc(t('c.bulkConfirm', { n: ids.length, s: t(`status.${status}`) }))}</p>`, actions: [{ label: t('ui.cancel') }, { label: t('c.bulkApply'), kind: 'primary', onClick: (m) => { const r = S.bulkStatus(ids, status); st.selected.clear(); m.close(); U.toast(t('c.bulkDone', { n: r.ok }), 'success'); re(); } }] });
      }));
    },
  });

  /* ======================= FICHE D'ATELIER ======================= */
  const blank = (q) => ({
    make: q.get('make') || '', model: q.get('model') || '', year: null, body: '', colorHex: '#7b7468', colorExt: '', colorInt: '',
    engine: '', power: '', transmission: 'manual', gears: '', mileageKm: null, price: null, priceOnRequest: false, isNewManual: false,
    condition: '', restoration: '', highlights: [], photos: [], audio: null,
    notes: { tete: { text: '', source: 'luca' }, coeur: { text: '', source: 'luca' }, fond: { text: '', source: 'documented' } },
    history: [], internal: { purchasePrice: null, supplier: '', notes: '' },
  });

  G.register('editor', {
    render(host, params) {
      const raw = params.join('/');
      const isNew = raw.startsWith('new');
      const q = new URLSearchParams(raw.split('?')[1] || '');
      let v = isNew ? blank(q) : S.vehicle(params[0]);
      if (!v) { host.innerHTML = `<p class="empty">${U.esc(t('e.notFound'))}</p><p><a class="btn" href="#/collection">${U.esc(t('ui.back'))}</a></p>`; return; }
      let recorder = null; let preview = null;
      const opt = (val, label, cur) => `<option value="${U.esc(val)}" ${String(cur) === String(val) ? 'selected' : ''}>${U.esc(label)}</option>`;
      const srcSel = (name, cur) => `<select class="select" name="${name}">${['luca', 'documented', 'previous-owner'].map((s) => opt(s, t(`e.src.${s}`), cur)).join('')}</select>`;
      const steps = ['identity', 'photos', 'voice', 'notes', 'tech', 'sale', 'publish'];

      host.innerHTML = `
        <header class="desk__head"><div>
          <p class="desk__sub"><a href="#/collection">${U.esc(t('e.back'))}</a></p>
          <h1 class="desk__title" data-ed-title>${U.esc(isNew ? t('e.newTitle') : G.name(v))}</h1>
          <p class="desk__sub">${isNew ? U.esc(t('e.newSub')) : `${G.status(v.status)} ${v.firstPublishedAt ? U.esc(t('e.publishedOn', { d: U.fmtDate(v.firstPublishedAt) })) : ''}`}</p></div></header>
        <div class="editor">
          <ol class="editor__steps">${steps.map((s) => `<li><a href="#step-${s}" data-step-link="${s}">${U.esc(t(`e.step.${s}`))}</a></li>`).join('')}</ol>
          <form class="editor__form" data-form novalidate>
            <section class="panel step" id="step-identity"><div class="step__head"><h2>${U.esc(t('e.step.identity'))}</h2><span>${U.esc(t('e.required'))}</span></div>
              <div class="grid-2">
                <div class="field"><label for="e-make">${U.esc(t('f.make'))} *</label><input class="input" id="e-make" name="make" list="e-makes" value="${U.esc(v.make)}" required><datalist id="e-makes">${S.knownMakes().map((m) => `<option value="${U.esc(m)}"></option>`).join('')}</datalist></div>
                <div class="field"><label for="e-model">${U.esc(t('f.model'))} *</label><input class="input" id="e-model" name="model" value="${U.esc(v.model)}" required></div>
                <div class="field"><label for="e-year">${U.esc(t('f.year'))} *</label><input class="input" id="e-year" name="year" type="number" inputmode="numeric" min="1886" max="2099" value="${U.esc(v.year || '')}"></div>
                <div class="field"><label for="e-body">${U.esc(t('f.body'))} *</label><select class="select" id="e-body" name="body">${opt('', '—', v.body)}${M.BODIES.map((b) => opt(b, t(`body.${b}`), v.body)).join('')}</select></div>
                <div class="field"><label for="e-cext">${U.esc(t('spec.colorExt'))}</label><input class="input" id="e-cext" name="colorExt" value="${U.esc(v.colorExt)}"></div>
                <div class="field"><label for="e-hex">${U.esc(t('e.colorHex'))}</label><input class="input" id="e-hex" name="colorHex" type="color" value="${U.esc(v.colorHex || '#7b7468')}" style="padding:4px;height:44px"></div>
              </div></section>

            <section class="panel step" id="step-photos"><button class="btn btn--small btn--primary" type="button" data-studio>Studio · Fond vert &amp; couleurs</button><div class="step__head"><h2>${U.esc(t('e.step.photos'))}</h2><span>${U.esc(t('e.photosRule', { min: EDP.config.minPhotos, rec: EDP.config.recommendedPhotos }))}</span></div>
              <label class="dropzone" data-drop><input type="file" accept="image/*" multiple hidden data-files><strong>${U.esc(t('e.drop'))}</strong><span class="faint">${U.esc(t('e.dropHint'))}</span></label>
              <div class="desk__actions" style="margin-top:12px">
                <button type="button" class="btn" data-camera>${U.esc(t('e.camera'))}</button>
                <button type="button" class="btn btn--quiet" data-demo-photo ${DEMO?'':'hidden'}>${U.esc(t('e.demoPhoto'))}</button>
                <label class="check" title="${U.esc(t('e.bgRemovalHint'))}"><input type="checkbox" disabled> <span>${U.esc(t('e.bgRemoval'))}</span></label>
              </div>
              <div class="angles" data-angles></div>
              <ul class="photos" data-photos></ul></section>

            <section class="panel step" id="step-voice"><div class="step__head"><h2>${U.esc(t('e.step.voice'))}</h2><span>${U.esc(t('e.optional'))}</span></div>
              <p class="muted">${U.esc(t('e.voiceIntro'))}</p>
              <div class="recorder"><button type="button" class="rec-btn" data-rec aria-label="${U.esc(t('e.recStart'))}"></button><span class="rec-time" data-rec-time>0:00</span><span class="rec-level"><span data-rec-level></span></span>
                <label class="btn btn--small">${U.esc(t('e.uploadAudio'))}<input type="file" accept="audio/*" hidden data-audio-file></label></div>
              <div data-voice-preview style="margin-top:16px"></div>
              <div class="field" style="margin-top:12px"><label for="e-tr">${U.esc(t('e.transcript'))}</label><textarea class="textarea" id="e-tr" name="transcript">${U.esc(v.audio && v.audio.transcript || '')}</textarea></div></section>

            <section class="panel step" id="step-notes"><div class="step__head"><h2>${U.esc(t('e.step.notes'))}</h2><span>${U.esc(t('e.optional'))}</span></div>
              <p class="muted">${U.esc(t('e.notesIntro'))}</p>
              ${['tete', 'coeur', 'fond'].map((k) => `<div class="note-edit"><h3>${U.esc(t(`notes.${k}`))}</h3><p class="faint">${U.esc(t(`notes.${k}Sub`))}</p>
                <textarea class="textarea" name="note_${k}" aria-label="${U.esc(t(`notes.${k}`))}">${U.esc(v.notes && v.notes[k] ? v.notes[k].text : '')}</textarea>
                <div class="field" style="margin:8px 0 0"><label>${U.esc(t('e.source'))}</label>${srcSel(`src_${k}`, v.notes && v.notes[k] ? v.notes[k].source : 'luca')}</div></div>`).join('')}
              <button type="button" class="btn btn--small" disabled title="${U.esc(t('e.aiDraftHint'))}">${U.esc(t('e.aiDraft'))}</button> <span class="faint">${U.esc(t('e.aiDraftHint'))}</span>
              <h3 style="margin:24px 0 8px;font-size:var(--fs-md)">${U.esc(t('car.history'))}</h3>
              <div data-history></div>
              <button type="button" class="btn btn--small" data-hist-add>${U.esc(t('e.histAdd'))}</button></section>

            <section class="panel step" id="step-tech"><div class="step__head"><h2>${U.esc(t('e.step.tech'))}</h2></div>
              <div class="grid-2">
                <div class="field"><label for="e-eng">${U.esc(t('spec.engine'))}</label><input class="input" id="e-eng" name="engine" value="${U.esc(v.engine)}"></div>
                <div class="field"><label for="e-pow">${U.esc(t('spec.power'))}</label><input class="input" id="e-pow" name="power" value="${U.esc(v.power)}"></div>
                <div class="field"><label for="e-tr2">${U.esc(t('spec.transmission'))}</label><select class="select" id="e-tr2" name="transmission">${opt('', '—', v.transmission)}${opt('manual', t('trans.manual'), v.transmission)}${opt('auto', t('trans.auto'), v.transmission)}</select></div>
                <div class="field"><label for="e-gears">${U.esc(t('e.gears'))}</label><input class="input" id="e-gears" name="gears" value="${U.esc(v.gears)}"></div>
                <div class="field"><label for="e-km">${U.esc(t('spec.mileage'))}</label><input class="input" id="e-km" name="mileageKm" type="number" inputmode="numeric" min="0" value="${U.esc(v.mileageKm == null ? '' : v.mileageKm)}"><p class="field__hint">${U.esc(t('e.kmHint'))}</p></div>
                <div class="field"><label for="e-cint">${U.esc(t('spec.colorInt'))}</label><input class="input" id="e-cint" name="colorInt" value="${U.esc(v.colorInt)}"></div>
              </div>
              <div class="field"><label for="e-cond">${U.esc(t('car.condition'))}</label><textarea class="textarea" id="e-cond" name="condition">${U.esc(v.condition)}</textarea></div>
              <div class="field"><label for="e-rest">${U.esc(t('car.restoration'))}</label><textarea class="textarea" id="e-rest" name="restoration">${U.esc(v.restoration)}</textarea></div>
              <div class="field"><label for="e-hl">${U.esc(t('e.highlights'))}</label><input class="input" id="e-hl" name="highlights" value="${U.esc((v.highlights || []).join(', '))}"><p class="field__hint">${U.esc(t('e.highlightsHint'))}</p></div></section>

            <section class="panel step" id="step-sale"><div class="step__head"><h2>${U.esc(t('e.step.sale'))}</h2></div>
              <div class="grid-2">
                <div class="field"><label for="e-price">${U.esc(t('f.price'))} (€)</label><input class="input" id="e-price" name="price" type="number" inputmode="numeric" min="0" step="100" value="${U.esc(v.price == null ? '' : v.price)}"></div>
                <div class="field" style="align-content:end"><label class="check"><input type="checkbox" name="priceOnRequest" ${v.priceOnRequest ? 'checked' : ''}> <span>${U.esc(t('car.priceOnRequest'))}</span></label>
                  <label class="check"><input type="checkbox" name="isNewManual" ${v.isNewManual ? 'checked' : ''}> <span>${U.esc(t('e.newBadge', { d: EDP.config.newDays }))}</span></label></div>
              </div>
              <div class="internal"><p class="lock">${U.esc(t('e.internal'))}</p>
                <div class="grid-2">
                  <div class="field"><label for="e-country">Pays de la marque</label><input id="e-country" class="input" name="country" value="${U.esc(v.country||(v.make?EDP.expo.country(v):''))}"></div>
                  <div class="field"><label for="e-fuel">Carburant</label><input id="e-fuel" class="input" name="fuel" value="${U.esc(v.fuel||'')}"></div>
                  <div class="field"><label for="e-tagline">Accroche de l’écran</label><input id="e-tagline" class="input" name="tagline" value="${U.esc(v.tagline||'')}"></div>
                  <div class="field"><label for="e-url">Annonce publique pour le QR (HTTPS)</label><input id="e-url" class="input" name="listing" type="url" value="${U.esc(v.listing||'')}"></div>
                  <div class="field"><label for="e-buy">${U.esc(t('e.purchase'))}</label><input class="input" id="e-buy" name="purchasePrice" type="number" inputmode="numeric" min="0" step="100" value="${U.esc(v.internal && v.internal.purchasePrice != null ? v.internal.purchasePrice : '')}"></div>
                  <div class="field"><label for="e-sup">${U.esc(t('e.supplier'))}</label><input class="input" id="e-sup" name="supplier" value="${U.esc(v.internal ? v.internal.supplier : '')}"></div>
                </div>
                <div class="field"><label for="e-inotes">${U.esc(t('e.internalNotes'))}</label><textarea class="textarea" id="e-inotes" name="internalNotes">${U.esc(v.internal ? v.internal.notes : '')}</textarea></div>
                <p class="faint" data-margin></p></div></section>
          </form>
          <aside class="editor__aside" id="step-publish">
            <section class="panel"><h2 class="panel__title">${U.esc(t('e.checklist'))}</h2><ul class="checklist" data-check></ul>
              <p class="faint" data-matches></p>
              <div class="aside-actions" data-actions></div></section>
          </aside>
        </div>`;

      const form = U.$('[data-form]', host);

      /* ---------- Lecture du formulaire ---------- */
      const collect = () => {
        const d = U.formData(form);
        const num = (x) => (x === '' || x == null ? null : Number(x));
        const hist = U.$$('[data-hrow]', host).map((r) => ({ year: num(U.$('[name=h_year]', r).value), text: U.$('[name=h_text]', r).value.trim(), source: U.$('[name=h_src]', r).value })).filter((h) => h.text);
        return {
          ...v, country:d.country,fuel:d.fuel,tagline:d.tagline,listing:safeUrl(d.listing), make: d.make, model: d.model, year: num(d.year), body: d.body, colorExt: d.colorExt, colorHex: d.colorHex,
          engine: d.engine, power: d.power, transmission: d.transmission, gears: d.gears, mileageKm: num(d.mileageKm), colorInt: d.colorInt,
          condition: d.condition, restoration: d.restoration, highlights: d.highlights.split(',').map((s) => s.trim()).filter(Boolean),
          price: num(d.price), priceOnRequest: !!d.priceOnRequest, isNewManual: !!d.isNewManual,
          notes: { tete: { text: d.note_tete, source: d.src_tete }, coeur: { text: d.note_coeur, source: d.src_coeur }, fond: { text: d.note_fond, source: d.src_fond } },
          history: hist,
          audio: v.audio ? { ...v.audio, transcript: d.transcript } : null,
          internal: { purchasePrice: num(d.purchasePrice), supplier: d.supplier, notes: d.internalNotes },
        };
      };

      /* ---------- Liste de contrôle et actions ---------- */
      const refreshAside = () => {
        const c = collect(); const missing = S.validate(c);
        const checks = ['f.make', 'f.model', 'f.year', 'f.body', 'f.price', 'f.photos'];
        U.$('[data-check]', host).innerHTML = checks.map((k) => `<li class="${missing.includes(k) ? 'is-missing' : 'is-ok'}">${U.esc(t(`${k}.check`))}</li>`).join('')
          + `<li class="${(c.photos || []).length >= EDP.config.recommendedPhotos ? 'is-ok' : ''}">${U.esc(t('e.check.recommended', { n: (c.photos || []).length, rec: EDP.config.recommendedPhotos }))}</li>`;
        const m = c.make ? S.matchesFor(c) : { mandates: [], alerts: [] };
        U.$('[data-matches]', host).textContent = c.make ? t('e.matches', { m: m.mandates.length, a: m.alerts.length }) : '';
        const margin = c.price && c.internal.purchasePrice ? c.price - c.internal.purchasePrice : null;
        U.$('[data-margin]', host).textContent = margin != null ? t('e.margin', { n: U.fmtPrice(margin) }) : '';
        U.$$('[data-step-link]', host).forEach((a) => {
          const k = a.dataset.stepLink;
          const done = { identity: c.make && c.model && c.year && c.body, photos: (c.photos || []).length >= EDP.config.minPhotos, voice: !!c.audio, notes: !!(c.notes.tete.text || c.notes.coeur.text || c.notes.fond.text), tech: !!(c.engine || c.mileageKm), sale: c.priceOnRequest || c.price > 0, publish: v.status && v.status !== 'draft' }[k];
          a.classList.toggle('is-done', !!done);
        });
      };

      /* Boutons d'action : redessinés seulement quand le statut change
         (sinon un clic peut se perdre pendant le rendu déclenché par « change ») */
      let actionsFor = null;
      const renderActions = () => {
        const s = v.status || 'draft';
        const key = `${s}|${v.id || ''}`;
        if (actionsFor === key) return;
        actionsFor = key;
        const b = (k, label, kind = '') => `<button type="button" class="btn ${kind ? `btn--${kind}` : ''}" data-act="${k}">${U.esc(label)}</button>`;
        let html = '';
        if (s === 'draft') html = b('publish', t('e.publish'), 'primary') + b('save', t('e.saveDraft')) + b('preview', t('e.preview')) + (v.id ? b('delete', t('e.deleteDraft'), 'danger') : '');
        else {
          html = b('save', t('e.saveChanges'), 'primary') + `<p class="faint">${U.esc(t('e.noRenotify'))}</p>`;
          if (s === 'published') html += b('reserved', t('c.act.reserve')) + b('sold', t('c.act.sold'));
          if (s === 'reserved') html += b('publish', t('e.backOnline')) + b('sold', t('c.act.sold'));
          if (s === 'sold' || s === 'archived') html += b('publish', t('e.backOnline'));
          if(s==='sold'){
           const data=S.getCRM();
           const owner=data.owned.find(r=>r.stockId===v.id&&!r.former&&r.kind==='Achat chez nous');
           const customer=data.clients.find(c=>c.id===owner?.clientId);
           if(customer)html+=`<a class="btn" href="#/clients/${customer.id}">${U.esc(customer.name)}</a>`;
           html+=`<button class="btn btn--primary" type="button" data-do="sale:${v.id}">${customer?'Modifier la vente':'Associer un acheteur'}</button>`;
          }
          if (s !== 'archived') html += b('archived', t('c.act.archive'), 'quiet');
          if(s!=='archived')html += `<a class="btn btn--quiet" href="${G.showroomUrl(v, false)}" target="edp-showroom">${U.esc(t('e.viewOnline'))}</a>`;
        }
        U.$('[data-actions]', host).innerHTML = html;
      };

      /* ---------- Photos ---------- */
      const renderPhotos = () => {
        const ul = U.$('[data-photos]', host);
        ul.innerHTML = v.photos.map((p, i) => `<li class="photo${i === 0 ? ' photo--cover' : ''}">
          <img alt="" ${M.imgAttrs(p, v, 'thumb')}>${i === 0 ? `<span class="photo__badge tag tag--new">${U.esc(t('e.cover'))}</span>` : ''}
          <div class="photo__bar"><select class="select" data-angle="${i}" aria-label="${U.esc(t('e.angle'))}">${ANGLES.map((a) => opt(a, t(`angle.${a}`), p.angle)).join('')}</select>
          <button type="button" data-ph="left" data-i="${i}" aria-label="${U.esc(t('e.moveLeft'))}" ${i ? '' : 'disabled'}>‹</button>
          <button type="button" data-ph="right" data-i="${i}" aria-label="${U.esc(t('e.moveRight'))}" ${i < v.photos.length - 1 ? '' : 'disabled'}>›</button>
          <button type="button" data-ph="del" data-i="${i}" aria-label="${U.esc(t('ui.delete'))}">✕</button></div></li>`).join('');
        M.hydrate(ul);
        const have = new Set(v.photos.map((p) => p.angle));
        U.$('[data-angles]', host).innerHTML = `<span class="faint">${U.esc(t('e.anglesHint'))}</span> ${ANGLES.map((a) => `<span class="tag ${have.has(a) ? 'is-ok' : ''}">${have.has(a) ? '✓ ' : ''}${U.esc(t(`angle.${a}`))}</span>`).join('')}`;
        refreshAside();
      };
      U.$('[data-studio]',host).onclick=()=>EDP.studio.open(async photo=>{
        v.photos.unshift({...photo,angle:'front34'});G.dirty=true;renderPhotos();refreshAside()
      });
      const nextAngle = () => ANGLES.find((a) => !v.photos.some((p) => p.angle === a)) || 'detail';
      const addFiles = async (files) => {
        const list = [...files]; if (!list.length) return;
        U.toast(t('e.processing', { n: list.length }));
        for (const f of list) {
          try { const r = await M.processImage(f); v.photos.push({ src: r.src, thumb: r.thumb, angle: nextAngle(), cutout: r.cutout }); if (r.cutout) U.toast(t('e.cutoutDetected'), 'success'); G.dirty = true; }
          catch (e) { U.toast(e.message === 'size' ? t('e.errSize') : t('e.errType', { f: f.name }), 'error'); }
        }
        renderPhotos();
      };
      const input = U.$('[data-files]', host); const drop = U.$('[data-drop]', host);
      input.addEventListener('change', () => { addFiles(input.files); input.value = ''; });
      ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
      ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('is-over'); }));
      drop.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));
      U.$('[data-photos]', host).addEventListener('click', (e) => {
        const b = e.target.closest('[data-ph]'); if (!b) return;
        const i = +b.dataset.i; const ph = v.photos;
        if (b.dataset.ph === 'del') { const [gone] = ph.splice(i, 1); if (gone && !gone.remote) { M.remove(gone.src); M.remove(gone.thumb); } }
        if (b.dataset.ph === 'left' && i > 0) [ph[i - 1], ph[i]] = [ph[i], ph[i - 1]];
        if (b.dataset.ph === 'right' && i < ph.length - 1) [ph[i + 1], ph[i]] = [ph[i], ph[i + 1]];
        G.dirty = true; renderPhotos();
      });
      U.$('[data-photos]', host).addEventListener('change', (e) => { const s = e.target.closest('[data-angle]'); if (s) { v.photos[+s.dataset.angle].angle = s.value; G.dirty = true; renderPhotos(); } });
      U.$('[data-demo-photo]', host).addEventListener('click', () => {
        const c = collect(); const ph = M.plate(c);
        v.photos.push({ src: ph, thumb: ph, angle: 'front34', placeholder: true }); G.dirty = true; renderPhotos();
      });
      U.$('[data-camera]', host).addEventListener('click', () => openCamera());

      /* Assistant photo : gabarit en surimpression sur la caméra */
      function openCamera() {
        if (!M.camera.supported()) { U.toast(t('e.noCamera'), 'error'); input.click(); return; }
        let angle = nextAngle(); let stream = null;
        const body = document.createElement('div');
        body.innerHTML = `<p class="muted">${U.esc(t('e.camIntro'))}</p><div class="camera"><video playsinline muted></video><svg viewBox="0 0 560 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d=""/></svg></div>
          <div class="camera__angles" role="group" aria-label="${U.esc(t('e.angle'))}">${ANGLES.map((a) => `<button type="button" class="btn btn--small" data-cam-angle="${a}" aria-pressed="${a === angle}">${U.esc(t(`angle.${a}`))}</button>`).join('')}</div>`;
        const setAngle = (a) => { angle = a; U.$('path', body).setAttribute('d', M.guideOutline(a)); U.$$('[data-cam-angle]', body).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.camAngle === a))); };
        U.$$('[data-cam-angle]', body).forEach((b) => b.addEventListener('click', () => setAngle(b.dataset.camAngle)));
        setAngle(angle);
        const m = U.modal({ title: t('e.camera'), body, size: 'wide', onClose: () => M.camera.close(stream),
          actions: [{ label: t('ui.close') }, { label: t('e.capture'), kind: 'primary', onClick: async () => {
            const video = U.$('video', body); if (!video.videoWidth) return;
            const blob = await M.camera.capture(video);
            const r = await M.processImage(new File([blob], `${angle}.jpg`, { type: 'image/jpeg' }));
            v.photos.push({ src: r.src, thumb: r.thumb, angle }); G.dirty = true; renderPhotos();
            U.toast(t('e.captured', { a: t(`angle.${angle}`) }), 'success'); setAngle(nextAngle());
          } }] });
        M.camera.open(U.$('video', body)).then((s) => { stream = s; }).catch(() => { m.close(); U.toast(t('e.camDenied'), 'error'); });
      }

      /* ---------- Voix ---------- */
      const renderVoice = () => {
        const box = U.$('[data-voice-preview]', host);
        if (preview) { preview.destroy(); preview = null; }
        if (!v.audio) { box.innerHTML = `<p class="faint">${U.esc(t('e.noVoice'))}</p>`; refreshAside(); return; }
        box.innerHTML = '<div data-pl></div><button type="button" class="btn btn--small btn--danger" data-voice-del style="margin-top:8px"></button>';
        U.$('[data-voice-del]', box).textContent = t('e.voiceDelete');
        preview = new EDP.AudioPlayer(U.$('[data-pl]', box), { src: v.audio.src, title: t('voice.listen'), seed: v.id || 'new', note: v.audio.synthetic ? t('voice.syntheticNote') : '' });
        U.$('[data-voice-del]', box).addEventListener('click', () => { if (v.audio.src && v.audio.src.startsWith('idb:')) M.remove(v.audio.src); v.audio = null; G.dirty = true; renderVoice(); });
        refreshAside();
      };
      const recBtn = U.$('[data-rec]', host); const recTime = U.$('[data-rec-time]', host); const recLevel = U.$('[data-rec-level]', host);
      let recStart = 0; let recTimer = null;
      recBtn.addEventListener('click', async () => {
        if (!M.Recorder.supported()) { U.toast(t('e.noMic'), 'error'); return; }
        if (!recorder) {
          recorder = new M.Recorder((lvl) => { recLevel.style.width = `${Math.min(100, lvl * 140)}%`; });
          try { await recorder.start(); } catch (e) { recorder = null; U.toast(t('e.micDenied'), 'error'); return; }
          recBtn.classList.add('is-recording'); recBtn.setAttribute('aria-label', t('e.recStop'));
          recStart = Date.now(); recTimer = setInterval(() => { const s = Math.floor((Date.now() - recStart) / 1000); recTime.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= 300) recBtn.click(); }, 250);
        } else {
          clearInterval(recTimer); const blob = await recorder.stop(); recorder = null;
          recBtn.classList.remove('is-recording'); recBtn.setAttribute('aria-label', t('e.recStart')); recLevel.style.width = '0';
          if (blob && blob.size) { v.audio = { src: await M.put(blob), transcript: U.$('#e-tr', host).value, synthetic: false }; G.dirty = true; renderVoice(); U.toast(t('e.recSaved'), 'success'); }
        }
      });
      U.$('[data-audio-file]', host).addEventListener('change', async (e) => {
        const f = e.target.files[0]; if (!f) return;
        if (!/^audio\//.test(f.type) || f.size > 30 * 1024 * 1024) { U.toast(t('e.errAudio'), 'error'); return; }
        v.audio = { src: await M.put(f), transcript: U.$('#e-tr', host).value, synthetic: false }; G.dirty = true; renderVoice(); e.target.value = '';
      });

      /* ---------- Historique ---------- */
      const histRow = (h = { year: '', text: '', source: 'documented' }) => `<div class="history-row" data-hrow>
        <input class="input" name="h_year" type="number" inputmode="numeric" value="${U.esc(h.year || '')}" aria-label="${U.esc(t('spec.year'))}">
        <input class="input" name="h_text" value="${U.esc(h.text)}" aria-label="${U.esc(t('e.histText'))}">
        <select class="select" name="h_src" aria-label="${U.esc(t('e.source'))}">${['documented', 'previous-owner', 'luca'].map((s) => opt(s, t(`e.src.${s}`), h.source)).join('')}</select>
        <button type="button" class="btn btn--quiet icon-btn" data-hdel aria-label="${U.esc(t('ui.delete'))}">✕</button></div>`;
      const hist = U.$('[data-history]', host);
      hist.innerHTML = (v.history || []).map(histRow).join('');
      U.$('[data-hist-add]', host).addEventListener('click', () => { hist.insertAdjacentHTML('beforeend', histRow()); G.dirty = true; });
      hist.addEventListener('click', (e) => { const d = e.target.closest('[data-hdel]'); if (d) { d.closest('[data-hrow]').remove(); G.dirty = true; refreshAside(); } });

      /* ---------- Enregistrer / publier ---------- */
      const showMissing = (missing) => {
        refreshAside();
        U.toast(t('e.missing', { list: missing.map((k) => t(k)).join(', ') }), 'error');
        const map = { 'f.make': '#e-make', 'f.model': '#e-model', 'f.year': '#e-year', 'f.body': '#e-body', 'f.price': '#e-price', 'f.photos': '[data-drop]' };
        const el = U.$(map[missing[0]], host); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (el.focus) el.focus({ preventScroll: true }); }
      };
      const save = () => {
        const res = S.saveVehicle(collect());
        if (!res.ok) { showMissing(res.missing); return null; }
        const firstSave = !v.id;
        v = res.vehicle; G.dirty = false;
        if (firstSave) history.replaceState(null, '', `#/collection/${v.id}`);
        U.$('[data-ed-title]', host).textContent = G.name(v);
        refreshAside(); renderActions();
        return v;
      };
      U.$('[data-actions]', host).addEventListener('click', async (e) => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const act = b.dataset.act;
        if (act === 'save') { if (save() && await S.flush().then(()=>true,()=>false)) U.toast(t(v.status === 'draft' ? 'e.savedDraft' : 'e.savedLive'), 'success'); }
        if (act === 'preview') { if(save()){if(!DEMO&&v.status==='draft'){EDP.expo.preview([v]);return}await S.flush();window.open(G.showroomUrl(v, true),'edp-preview','noopener')} }
        if (act === 'delete') {
          U.modal({ title: t('e.deleteDraft'), body: `<p>${U.esc(t('e.deleteConfirm'))}</p>`, actions: [{ label: t('ui.cancel') }, { label: t('ui.delete'), kind: 'primary', onClick: (m) => { S.deleteVehicle(v.id); G.dirty = false; m.close(); location.hash = '#/collection'; } }] });
        }
        if (act === 'publish') {
          const saved = save(); if (!saved) return;
          const r = S.publish(v.id);
          if (!r.ok) { showMissing(r.missing); return; }
          await S.flush();v = r.vehicle; G.dirty = false; publishMoment(v, r);
        }
        if (['reserved', 'sold', 'archived'].includes(act)) {
          if (!save()) return;
          S.setStatus(v.id, act); await S.flush(); U.toast(t('e.statusDone', { s: t(`status.${act}`) }), 'success'); G.route();
        }
      });

      function publishMoment(car, r) {
        const ph = car.photos[0];
        const real = M.isPhoto(ph);
        const body = document.createElement('div'); body.className = 'publish-moment';
        body.innerHTML = `<div class="publish-moment__frame${ph && ph.cutout ? ' is-cutout' : ''}"><img alt="" ${M.imgAttrs(ph, car)}></div>
          <h3>${U.esc(r.first ? t('e.pub.title', { car: G.name(car) }) : t('e.pub.back', { car: G.name(car) }))}</h3>
          <p class="muted">${U.esc(t(real ? 'e.pub.where' : 'e.pub.whereNoPhoto'))}</p>
          ${!DEMO?'<p class="faint">Aucun e-mail automatique.</p>':r.first ? `<p><strong>${U.esc(t('e.pub.notified', { n: r.notified.length }))}</strong></p>
            ${r.notified.length ? `<p class="faint">${r.notified.slice(0, 6).map((m2) => U.esc(U.maskEmail(m2))).join(', ')}${r.notified.length > 6 ? '…' : ''}</p>` : ''}
            <p class="notice"><span>${U.esc(t('e.pub.sim'))}</span></p>` : `<p class="faint">${U.esc(t('e.noRenotify'))}</p>`}`;
        M.hydrate(body);
        U.modal({ title: t('e.pub.modal'), body, onClose: () => G.route(), actions: [
          { label: t('e.viewOnline'), onClick: (m) => { window.open(G.showroomUrl(car), 'edp-showroom'); m.close(); } },
          { label: t('e.pub.toCollection'), kind: 'primary', onClick: (m) => { m.close(); location.hash = '#/collection'; } },
        ] });
      }

      form.addEventListener('input', () => { G.dirty = true; refreshAside(); });
      form.addEventListener('change', () => { G.dirty = true; refreshAside(); });
      form.addEventListener('submit', (e) => e.preventDefault());
      renderPhotos(); renderVoice(); refreshAside(); renderActions();
    },
  });
})(window.EDP);
