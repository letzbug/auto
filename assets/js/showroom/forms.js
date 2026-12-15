/* =========================================================================
   EAU DE PÉTROLE — Formulaires publics
   - « Prévenez-moi » avec double opt-in SIMULÉ (aucun e-mail n'est envoyé)
   - Mandat de recherche
   - Demande de visite
   En production, ces formulaires passent par un Cloudflare Worker
   (anti-abus, limitation de débit) avant d'écrire dans Supabase.
   ========================================================================= */
window.EDP = window.EDP || {};

(function (EDP) {
  'use strict';
  const U = EDP.util; const t = (k, v) => EDP.i18n.t(k, v); const S = EDP.store;
  const F = {};
  const BUDGETS = [30000, 60000, 120000, 250000];

  F.budgetOptions = (selected = '') => [`<option value="">${U.esc(t('search.budgetAny'))}</option>`]
    .concat(BUDGETS.map((b) => `<option value="${b}" ${String(selected) === String(b) ? 'selected' : ''}>${U.esc(t('search.budgetUpTo', { n: U.fmtPrice(b) }))}</option>`)).join('');
  F.bodyOptions = (selected = '') => [`<option value="">${U.esc(t('search.bodyAny'))}</option>`]
    .concat(EDP.media.BODIES.map((b) => `<option value="${b}" ${selected === b ? 'selected' : ''}>${U.esc(t(`body.${b}`))}</option>`)).join('');

  F.criteriaText = (c = {}) => {
    if (c.all) return t('notify.allNew');
    const parts = [[c.make, c.model].filter(Boolean).join(' ') || t('search.anyCar')];
    if (c.yearFrom || c.yearTo) parts.push(`${c.yearFrom || '…'}–${c.yearTo || '…'}`);
    const max = c.priceMax || c.budget;
    if (max) parts.push(t('search.budgetUpTo', { n: U.fmtPrice(+max) }));
    if (c.body) parts.push(t(`body.${c.body}`));
    return parts.join(', ');
  };

  /* Liste de marques pour l'autocomplétion (créée si la page n'en a pas) */
  F.ensureMakes = () => {
    let dl = document.getElementById('makes-list');
    if (!dl) { dl = document.createElement('datalist'); dl.id = 'makes-list'; document.body.appendChild(dl); }
    dl.innerHTML = S.knownMakes().map((m) => `<option value="${U.esc(m)}"></option>`).join('');
  };

  const criteriaFields = (c = {}) => { F.ensureMakes(); return `
    <fieldset class="criteria"><legend class="faint">${U.esc(t('form.criteria'))}</legend>
      <div class="grid-2">
        <div class="field"><label for="c-make">${U.esc(t('filter.make'))}</label><input class="input" id="c-make" name="make" list="makes-list" value="${U.esc(c.make || '')}"></div>
        <div class="field"><label for="c-model">${U.esc(t('search.model'))}</label><input class="input" id="c-model" name="model" value="${U.esc(c.model || '')}"></div>
        <div class="field"><label for="c-from">${U.esc(t('search.yearFrom'))}</label><input class="input" id="c-from" name="yearFrom" type="number" inputmode="numeric" value="${U.esc(c.yearFrom || '')}"></div>
        <div class="field"><label for="c-to">${U.esc(t('search.yearTo'))}</label><input class="input" id="c-to" name="yearTo" type="number" inputmode="numeric" value="${U.esc(c.yearTo || '')}"></div>
      </div>
      <div class="field"><label for="c-budget">${U.esc(t('search.budget'))}</label><select class="select" id="c-budget" name="priceMax">${F.budgetOptions(c.priceMax || c.budget)}</select></div>
    </fieldset>`; };

  const contactFields = (withName = true) => `
    ${withName ? `<div class="grid-2">
      <div class="field"><label for="f-name">${U.esc(t('form.name'))}</label><input class="input" id="f-name" name="name" autocomplete="name" required></div>
      <div class="field"><label for="f-phone">${U.esc(t('form.phone'))}</label><input class="input" id="f-phone" name="phone" type="tel" autocomplete="tel"></div>
    </div>` : ''}
    <div class="field"><label for="f-email">${U.esc(t('form.email'))}</label><input class="input" id="f-email" name="email" type="email" autocomplete="email" required></div>`;

  const consent = (key) => `<label class="check"><input type="checkbox" name="consent" required> <span>${U.esc(t(key))}</span></label>`;
  const demoNote = (key = 'form.demoNoMail') => !DEMO?'':`<p class="notice" style="margin-top:16px"><span>${U.esc(t(key))}</span></p>`;

  /* Contrôles communs : nom, e-mail, consentement */
  function check(form, { name = true } = {}) {
    const d = U.formData(form); let ok = true;
    const nameEl = form.querySelector('[name=name]'); const mailEl = form.querySelector('[name=email]'); const cEl = form.querySelector('[name=consent]');
    if (name && nameEl) { U.fieldError(nameEl, d.name ? '' : t('form.errName')); ok = ok && !!d.name; }
    U.fieldError(mailEl, U.validEmail(d.email) ? '' : t('form.errEmail')); ok = ok && U.validEmail(d.email);
    const consentWrap = cEl.closest('.check');
    consentWrap.classList.toggle('is-error', !d.consent);
    if (!d.consent) { U.toast(t('form.errConsent'), 'error'); ok = false; }
    if (!ok) { const first = form.querySelector('[aria-invalid="true"]') || cEl; first.focus(); }
    return ok ? d : null;
  }

  /* ---------- Prévenez-moi ---------- */
  F.openNotify = (criteria = {}) => {
    if(!DEMO){location.href='mailto:contact@eaudepetrole.com?subject='+encodeURIComponent(t('notify.title'))+'&body='+encodeURIComponent(F.criteriaText(criteria));return}
    const form = document.createElement('form'); form.noValidate = true; form.className = 'modal-form';
    form.innerHTML = `<p class="muted">${U.esc(t('notify.intro'))}</p>
      <label class="check" style="margin-bottom:16px"><input type="checkbox" name="all" ${criteria.all ? 'checked' : ''}> <span>${U.esc(t('notify.allLabel'))}</span></label>
      <div data-crit>${criteriaFields(criteria)}</div>
      ${contactFields(false)}${consent('form.consentAlert')}${demoNote()}`;
    const crit = form.querySelector('[data-crit]');
    const allBox = form.querySelector('[name=all]');
    const syncAll = () => { crit.hidden = allBox.checked; };
    allBox.addEventListener('change', syncAll); syncAll();
    const submit = async (m) => {
      const d = check(form, { name: false }); if (!d) return;
      const c = d.all ? { all: true } : { make: d.make, model: d.model, yearFrom: +d.yearFrom || null, yearTo: +d.yearTo || null, priceMax: +d.priceMax || null };
      if (!c.all && !c.make) { U.fieldError(form.querySelector('[name=make]'), t('notify.errMake')); form.querySelector('[name=make]').focus(); return; }
      const alert = S.addAlert({ email: d.email, criteria: c });
      m.close(); F.showConfirmMail(alert);
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(m); });
    const m = U.modal({ title: t('notify.title'), body: form, actions: [{ label: t('ui.cancel') }, { label: t('notify.submit'), kind: 'primary', onClick: submit }] });
  };

  /* E-mail de confirmation simulé (double opt-in) */
  F.showConfirmMail = (alert) => {
    const body = document.createElement('div');
    body.innerHTML = `<p class="notice"><span><strong>${U.esc(t('demo.simulation'))}</strong> ${U.esc(t('notify.simIntro'))}</span></p>
      <div class="mail-preview" style="margin-top:16px">
        <div class="mail-preview__meta"><span>${U.esc(t('mail.from'))} Eau de Pétrole &lt;alertes@eaudepetrole.com&gt;</span><span>${U.esc(t('mail.to'))} ${U.esc(alert.email)}</span><span>${U.esc(t('mail.subject'))} ${U.esc(t('notify.mailSubject'))}</span></div>
        <p>${U.esc(t('notify.mailBody', { c: F.criteriaText(alert.criteria) }))}</p>
        <p><button type="button" class="btn btn--primary" data-confirm>${U.esc(t('notify.mailConfirm'))}</button></p>
        <p class="faint">${U.esc(t('notify.mailFoot'))}</p>
      </div>`;
    const m = U.modal({ title: t('notify.checkInbox'), body });
    body.querySelector('[data-confirm]').addEventListener('click', () => {
      S.confirmAlert(alert.token); m.close(); U.toast(t('notify.confirmed'), 'success');
    });
  };

  /* ---------- Mandat de recherche ---------- */
  F.openMandate = (criteria = {}) => {
    const form = document.createElement('form'); form.noValidate = true;
    form.innerHTML = `<p class="muted">${U.esc(t('mandate.intro'))}</p>${criteriaFields(criteria)}${contactFields(true)}
      <div class="field"><label for="f-msg">${U.esc(t('form.message'))}</label><textarea class="textarea" id="f-msg" name="message" data-i18n-attr="placeholder:mandate.msgPh">${U.esc(criteria.message || '')}</textarea></div>
      ${consent('form.consentMandate')}${demoNote('form.demoStored')}`;
    const submit = async (m) => {
      const d = check(form); if (!d) return;
      if (!d.make) { U.fieldError(form.querySelector('[name=make]'), t('notify.errMake')); form.querySelector('[name=make]').focus(); return; }
      const rec={ name: d.name, email: d.email, phone: d.phone, make: d.make, model: d.model, yearFrom: +d.yearFrom || null, yearTo: +d.yearTo || null, budget: +d.priceMax || null, message: d.message, body: criteria.body || '' };
      if(DEMO)S.addMandate(rec);
      else {
        if(form.dataset.sending)return;
        form.dataset.sending='1';const ok=await EDP.cloud.ask("mandates",rec);
        delete form.dataset.sending;if(!ok)return;
      }
      m.close();
      U.modal({ title: t('mandate.thanksTitle'), body: `<p>${U.esc(t('mandate.thanks'))}</p><p class="faint">${DEMO?U.esc(t('form.demoStored')):''}</p>`, actions: [{ label: t('ui.close'), kind: 'primary' }] });
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(m); });
    const m = U.modal({ title: t('mandate.title'), body: form, actions: [{ label: t('ui.cancel') }, { label: t('mandate.submit'), kind: 'primary', onClick: submit }] });
    EDP.i18n.apply(form);
  };

  /* ---------- Demande de visite ---------- */
  F.openVisit = (v) => {
    const form = document.createElement('form'); form.noValidate = true;
    form.innerHTML = `<p class="muted">${U.esc(t('visit.intro', { car: `${v.make} ${v.model}` }))}</p>${contactFields(true)}
      <div class="field"><label for="f-pref">${U.esc(t('visit.pref'))}</label><select class="select" id="f-pref" name="preferred">
        <option value="tuesday">${U.esc(t('visit.tuesday'))}</option><option value="thursday">${U.esc(t('visit.thursday'))}</option><option value="appointment">${U.esc(t('visit.appointment'))}</option></select></div>
      <div class="field"><label for="f-msg2">${U.esc(t('form.message'))}</label><textarea class="textarea" id="f-msg2" name="message"></textarea></div>
      ${consent('form.consentVisit')}${demoNote('form.demoStored')}`;
    const submit = async (m) => {
      const d = check(form); if (!d) return;
      const rec={ vehicleId: v.id, name: d.name, email: d.email, phone: d.phone, preferred: d.preferred, message: d.message };
      if(DEMO)S.addVisit(rec);
      else {
        if(form.dataset.sending)return;
        form.dataset.sending='1';const ok=await EDP.cloud.ask("visits",rec);
        delete form.dataset.sending;if(!ok)return;
      }
      m.close(); U.toast(t('visit.sent'), 'success');
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(m); });
    const m = U.modal({ title: t('visit.title'), body: form, actions: [{ label: t('ui.cancel') }, { label: t('visit.submit'), kind: 'primary', onClick: submit }] });
  };

  EDP.forms = F;
})(window.EDP);
