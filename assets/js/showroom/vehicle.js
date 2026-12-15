/* =========================================================================
   EAU DE PÉTROLE — Fiche voiture
   URL partageable : voiture.html?id=<slug>
   En production : /voitures/<slug>, rendue côté serveur pour Google.
   ========================================================================= */
(async function (EDP) {
  'use strict';
  const U = EDP.util; const S = EDP.store; const F = EDP.forms; const t = (k, v) => EDP.i18n.t(k, v);

  EDP.i18n.init();
  try{await S.init()}catch(e){document.querySelector('main').innerHTML='<p class="wrap">Catalogue indisponible. Contactez le showroom au +352 661 333 330.</p>';return}
  EDP.chrome.demoBar('showroom');
  EDP.chrome.nav();

  const slug = U.param('id');
  const preview = U.param('apercu') === '1';
  const main = U.$('[data-car]');
  let player = null; let current = 0; let tracked = false;

  const ICON_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  const priceLabel = (v) => (v.status === 'sold' ? t('status.sold') : v.priceOnRequest || v.price == null ? t('car.priceOnRequest') : U.fmtPrice(v.price));
  const srcTag = (src) => (src === 'documented' ? `<span class="tag tag--doc">${U.esc(t('src.documented'))}</span>`
    : src === 'previous-owner' ? `<span class="tag tag--hearsay">${U.esc(t('src.previous'))}</span>`
      : `<span class="tag">${U.esc(t('src.luca'))}</span>`);

  function render() {
    const v = S.publicVehicle(slug, { preview });
    if (player) { player.destroy(); player = null; }
    if (!v) {
      U.setTitle(`${t('car.missingTitle')} | Eau de Pétrole`);
      main.innerHTML = `<div class="wrap car-missing"><h1>${U.esc(t('car.missingTitle'))}</h1><p class="muted">${U.esc(t('car.missingText'))}</p><p><a class="btn btn--primary" href="index.html#collection">${U.esc(t('car.backToTurntable'))}</a></p></div>`;
      return;
    }
    const photos = v.photos || [];
    const name = `${v.make} ${v.model}`;
    U.setTitle(`${name}${v.year ? `, ${v.year}` : ''} | Eau de Pétrole`);
    const desc = document.querySelector('meta[name=description]');
    if (desc) desc.content = `${name}${v.year ? ` (${v.year})` : ''}, ${priceLabel(v)}. Eau de Pétrole, Steinfort, Luxembourg.`;
    injectJsonLd(v);

    const banners = [];
    if (preview && v.status === 'draft') banners.push(t('car.previewBanner'));
    if (v.source === 'site') banners.push(t('car.fromSite'));
    if (v.demo) banners.push(v.flagship ? t('car.flagshipBanner') : t('car.demoVehicle'));

    const specs = [
      ['spec.year', v.year || t('car.yearTbc')],
      ['spec.engine', v.engine], ['spec.power', v.power],
      ['spec.transmission', v.transmission ? `${t(`trans.${v.transmission}`)}${v.gears ? `, ${v.gears}` : ''}` : ''],
      ['spec.mileage', v.mileageKm != null ? U.fmtKm(v.mileageKm) : ''],
      ['spec.body', v.body ? t(`body.${v.body}`) : ''],
      ['spec.colorExt', v.colorExt], ['spec.colorInt', v.colorInt],
    ].filter(([, val]) => val);

    const hasNotes = v.notes && ['tete', 'coeur', 'fond'].some((k) => v.notes[k] && v.notes[k].text);
    const similar = S.publicVehicles({ status: 'available' }).filter((x) => x.id !== v.id && (x.make === v.make || x.body === v.body)).slice(0, 4);

    main.innerHTML = `
      <div class="wrap">
        <nav class="crumbs" aria-label="${U.esc(t('car.crumbs'))}"><a href="index.html#collection">${ICON_BACK}${U.esc(t('car.backToTurntable'))}</a></nav>
        ${banners.map((b) => `<p class="notice car-banner"><span>${U.esc(b)}</span></p>`).join('')}
      </div>
      <section class="car-stage" aria-labelledby="car-title">
        <button type="button" class="car-stage__media${EDP.media.isPhoto(photos[0]) ? ' is-photo' : ''}" data-photo data-gallery-main aria-label="${U.esc(t('car.zoom'))}">
          <img alt="${U.esc(name)}" ${EDP.media.imgAttrs(photos[0], v)}>
          ${photos.length > 1 ? `<span class="gallery__count" data-count>1 / ${photos.length}</span>` : ''}
        </button>
        <div class="car-stage__caption wrap">
          <p class="cap__make">${U.esc(v.make)}</p>
          <h1 class="cap__model" id="car-title">${U.esc(v.model)}</h1>
          <p class="cap__meta"><span>${U.esc(v.year || t('car.yearTbc'))}</span><span class="status status--${v.status}">${U.esc(t(`status.${v.status}`))}</span>${v.isNew ? `<span class="cap__new">${U.esc(t('car.new'))}</span>` : ''}</p>
        </div>
      </section>
      <div class="wrap">
        ${photos.length > 1 ? `<ul class="gallery__thumbs">${photos.map((p, i) => `<li><button type="button" class="gallery__thumb" data-thumb="${i}" aria-current="${i === 0}" aria-label="${U.esc(t('car.photoN', { n: i + 1 }))}" data-photo><img alt="" loading="lazy" ${EDP.media.imgAttrs(p, v, 'thumb')}></button></li>`).join('')}</ul>` : ''}
        ${photos.length < EDP.config.recommendedPhotos ? `<p class="gallery__empty">${U.esc(photos.length ? t('car.morePhotosSoon') : t('car.photoSoon'))}</p>` : ''}
      </div>
      <section class="wrap car-brief">
        <div class="car-brief__lead">
          <p class="car-brief__price">${U.esc(priceLabel(v))}</p>
          <div class="car-actions">
            ${v.status !== 'sold' ? `<button type="button" class="btn btn--primary" data-visit>${U.esc(t('car.visitCta'))}</button>` : ''}
            <button type="button" class="btn" data-share>${U.esc(t('car.share'))}</button>
          </div>
          ${(v.highlights || []).length ? `<ul class="car-highlights">${v.highlights.map((h) => `<li>${U.esc(h)}</li>`).join('')}</ul>` : ''}
        </div>
        <div class="spec-table">
          <h2 class="spec-table__title">${U.esc(t('car.specs'))}</h2>
          <dl>${specs.map(([k, val]) => `<dt>${U.esc(t(k))}</dt><dd>${U.esc(val)}</dd>`).join('')}</dl>
        </div>
      </section>

      ${v.audio ? `<section class="voice" aria-labelledby="voice-title"><div class="wrap voice__grid">
        <h2 class="voice__title" id="voice-title">${U.esc(t('voice.title'))}</h2>
        <div data-player></div></div></section>` : ''}

      <section class="notes" aria-labelledby="notes-title"><div class="wrap">
        <h2 class="notes__title" id="notes-title">${U.esc(t('notes.title'))}</h2>
        <p class="notes__intro">${U.esc(t('notes.intro'))}</p>
        ${hasNotes ? `<ol class="pyramid">${['tete', 'coeur', 'fond'].map((k) => {
          const n = v.notes[k] || {}; if (!n.text) return '';
          return `<li><p class="pyramid__label">${U.esc(t(`notes.${k}`))}</p><p class="pyramid__sub">${U.esc(t(`notes.${k}Sub`))}</p><p class="pyramid__text">${U.esc(n.text)}</p>${srcTag(n.source)}</li>`;
        }).join('')}</ol>` : `<p class="notes__empty">${U.esc(t('notes.empty'))}</p>`}
      </div></section>

      ${(v.condition || v.restoration || (v.history || []).length) ? `<section class="wrap car-details">
        <div>
          ${v.condition ? `<div class="block"><h2>${U.esc(t('car.condition'))}</h2><p class="muted">${U.esc(v.condition)}</p></div>` : ''}
          ${v.restoration ? `<div class="block"><h2>${U.esc(t('car.restoration'))}</h2><p class="muted">${U.esc(v.restoration)}</p></div>` : ''}
        </div>
        ${(v.history || []).length ? `<div class="block"><h2>${U.esc(t('car.history'))}</h2><ol class="timeline">${v.history.slice().sort((a, b) => a.year - b.year).map((h) => `<li><span class="timeline__year">${U.esc(h.year)}</span><p>${U.esc(h.text)}</p>${srcTag(h.source)}</li>`).join('')}</ol>
          <p class="faint">${U.esc(t('car.provenanceNote'))}</p></div>` : ''}
      </section>` : ''}

      ${similar.length ? `<section class="similar" aria-labelledby="sim-title"><div class="wrap">
        <div class="section__head"><h2 class="section__title" id="sim-title">${U.esc(t('car.similar'))}</h2></div>
        <ul class="similar__grid">${similar.map((x) => { const ph = x.photos && x.photos[0]; return `<li><a class="car-card" href="voiture.html?id=${encodeURIComponent(x.slug)}">
          <span class="car-card__img${EDP.media.isPhoto(ph) ? ' is-photo' : ''}" data-photo><img alt="" loading="lazy" ${EDP.media.imgAttrs(ph, x, 'thumb')}></span>
          <span class="car-card__make">${U.esc(x.make)}</span><span class="car-card__name">${U.esc(x.model)}</span>
          <span class="car-card__meta"><span>${U.esc(x.year || t('car.yearTbc'))}, ${U.esc(priceLabel(x))}</span></span></a></li>`; }).join('')}</ul>
        <div class="notify-strip"><span>${U.esc(t('car.notifyStrip', { make: v.make }))}</span><button type="button" class="btn" data-notify>${U.esc(t('notify.cta'))}</button></div>
      </div></section>` : ''}`;

    EDP.media.hydrate(main);
    if (v.audio) {
      player = new EDP.AudioPlayer(U.$('[data-player]', main), {
        src: v.audio.src, title: t('voice.listen'), transcript: v.audio.transcript, seed: v.id,
        note: v.audio.synthetic ? t('voice.syntheticNote') : '',
      });
    }
    bindGallery(v);
    U.$('[data-visit]', main) && U.$('[data-visit]', main).addEventListener('click', () => F.openVisit(v));
    U.$('[data-notify]', main) && U.$('[data-notify]', main).addEventListener('click', () => F.openNotify({ make: v.make, model: v.model }));
    U.$('[data-share]', main).addEventListener('click', async () => {
      const url = location.href.replace(/[?&]apercu=1/, '');
      if (navigator.share) { try { await navigator.share({ title: name, url }); return; } catch (e) { /* annulé */ } }
      U.toast((await U.copy(url)) ? t('car.linkCopied') : url, 'success');
    });
    if (!tracked && !preview) { S.track('view', { vehicleId: v.id }); tracked = true; }
  }

  function bindGallery(v) {
    const photos = v.photos || [];
    const mainBtn = U.$('[data-gallery-main]', main); if (!mainBtn) return;
    const show = async (i) => {
      current = (i + photos.length) % photos.length;
      const p = photos[current]; const img = mainBtn.querySelector('img');
      mainBtn.classList.remove('is-fallback'); mainBtn.classList.toggle('is-photo', EDP.media.isPhoto(p));
      const u = await EDP.media.url(p.src); if (u) img.src = u;
      U.$$('[data-thumb]', main).forEach((b) => b.setAttribute('aria-current', String(+b.dataset.thumb === current)));
      const c = U.$('[data-count]', main); if (c) c.textContent = `${current + 1} / ${photos.length}`;
    };
    U.$$('[data-thumb]', main).forEach((b) => b.addEventListener('click', () => show(+b.dataset.thumb)));
    mainBtn.addEventListener('keydown', (e) => {
      if (photos.length < 2) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
    });
    mainBtn.addEventListener('click', () => {
      const src = mainBtn.querySelector('img').src;
      U.modal({ title: `${v.make} ${v.model}`, size: 'wide', className: 'lightbox', body: `<img src="${U.esc(src)}" alt="${U.esc(`${v.make} ${v.model}`)}">` });
    });
  }

  /* Données structurées : en production, rendues par le serveur dans le HTML initial */
  function injectJsonLd(v) {
    let el = document.getElementById('car-jsonld');
    if (!el) { el = document.createElement('script'); el.type = 'application/ld+json'; el.id = 'car-jsonld'; document.head.appendChild(el); }
    const data = {
      '@context': 'https://schema.org', '@type': 'Car', name: `${v.make} ${v.model}`, brand: { '@type': 'Brand', name: v.make },
      model: v.model, vehicleModelDate: v.year || undefined, bodyType: v.body ? t(`body.${v.body}`) : undefined, color: v.colorExt || undefined,
      mileageFromOdometer: v.mileageKm != null ? { '@type': 'QuantitativeValue', value: v.mileageKm, unitCode: 'KMT' } : undefined,
      offers: { '@type': 'Offer', priceCurrency: 'EUR', price: v.priceOnRequest ? undefined : v.price, availability: v.status === 'published' ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut', seller: { '@type': 'AutoDealer', name: 'Eau de Pétrole', address: '22 Rue du Luxembourg, L-8440 Steinfort' } },
    };
    el.textContent = JSON.stringify(data);
  }

  render();
  document.addEventListener('edp:lang', render);
  S.on(({ remote, detail }) => { if (remote && (!detail || !detail.slug || detail.slug === slug || detail.id)) render(); });
})(window.EDP);
