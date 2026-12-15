/* =========================================================================
   EAU DE PÉTROLE — Demandes, événements, partenaires, journal
   ========================================================================= */
(function (EDP) {
  'use strict';
  const U = EDP.util; const S = EDP.store; const G = EDP.garage; const M = EDP.media;
  const t = (k, v) => EDP.i18n.t(k, v);
  const opt = (val, label, cur) => `<option value="${U.esc(val)}" ${String(cur) === String(val) ? 'selected' : ''}>${U.esc(label)}</option>`;
  const head = (title, sub, extra = '') => `<header class="desk__head"><div><h1 class="desk__title">${U.esc(title)}</h1><p class="desk__sub">${U.esc(sub)}</p></div><div class="desk__actions">${extra}</div></header>`;

  /* ======================= DEMANDES ======================= */
  let tab = 'mandates';
  G.register('demandes', {
    render(host) {
      const mandates = S.mandates(); const visits = S.visits(); const alerts = S.alerts(); const outbox = S.outbox();
      const vehicles = S.vehicles(); const vName = (id) => { const v = vehicles.find((x) => x.id === id); return v ? G.name(v) : '—'; };
      const tabs = [['mandates', mandates.filter((m) => m.status !== 'closed').length], ['visits', visits.filter((v) => v.status === 'new').length], ['alerts', alerts.filter((a) => a.status === 'confirmed').length], ['outbox', outbox.length]];
      if(!DEMO)tabs.splice(2);
      let body = '';
      if (tab === 'mandates') {
        const linkable = vehicles.filter((v) => ['published', 'reserved', 'draft'].includes(v.status));
        body = mandates.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${U.esc(t('m.date'))}</th><th>${U.esc(t('m.client'))}</th><th>${U.esc(t('m.criteria'))}</th><th>${U.esc(t('form.message'))}</th><th>${U.esc(t('m.status'))}</th><th>${U.esc(t('m.link'))}</th></tr></thead><tbody>
          ${mandates.map((m) => `<tr><td>${U.esc(U.fmtShort(m.createdAt))}</td><td><strong>${U.esc(m.name)}</strong><br><span class="faint">${U.esc(m.email)}${m.phone ? `, ${U.esc(m.phone)}` : ''}</span></td>
            <td>${U.esc(G.criteria(m))}</td><td class="faint" style="max-width:240px">${U.esc(m.message || '')}</td>
            <td><select class="select" data-m-status="${m.id}" aria-label="${U.esc(t('m.status'))}">${['new', 'progress', 'proposed', 'closed'].map((s) => opt(s, t(`m.status.${s}`), m.status)).join('')}</select></td>
            <td><select class="select" data-m-link="${m.id}" aria-label="${U.esc(t('m.link'))}">${opt('', '—', m.linkedVehicleId || '')}${linkable.map((v) => opt(v.id, `${G.name(v)}${v.year ? ` (${v.year})` : ''}`, m.linkedVehicleId || '')).join('')}</select></td></tr>`).join('')}
          </tbody></table></div>` : `<p class="empty">${U.esc(t('m.none'))}</p>`;
      } else if (tab === 'visits') {
        body = visits.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${U.esc(t('m.date'))}</th><th>${U.esc(t('m.client'))}</th><th>${U.esc(t('c.col.car'))}</th><th>${U.esc(t('visit.pref'))}</th><th>${U.esc(t('m.status'))}</th></tr></thead><tbody>
          ${visits.map((r) => `<tr><td>${U.esc(U.fmtShort(r.createdAt))}</td><td><strong>${U.esc(r.name)}</strong><br><span class="faint">${U.esc(r.email)}</span></td><td>${U.esc(vName(r.vehicleId))}</td><td>${U.esc(t(`visit.${r.preferred}`))}</td>
            <td><select class="select" data-v-status="${r.id}" aria-label="${U.esc(t('m.status'))}">${['new', 'confirmed', 'done'].map((s) => opt(s, t(`vr.status.${s}`), r.status)).join('')}</select></td></tr>`).join('')}
          </tbody></table></div>` : `<p class="empty">${U.esc(t('m.none'))}</p>`;
      } else if (tab === 'alerts') {
        body = `<p class="notice" style="margin-bottom:16px"><span>${U.esc(t('al.gdpr'))}</span></p>` + (alerts.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${U.esc(t('m.date'))}</th><th>${U.esc(t('form.email'))}</th><th>${U.esc(t('m.criteria'))}</th><th>${U.esc(t('m.status'))}</th><th>${U.esc(t('al.consent'))}</th><th></th></tr></thead><tbody>
          ${alerts.map((a) => `<tr><td>${U.esc(U.fmtShort(a.createdAt))}</td><td>${U.esc(U.maskEmail(a.email))}</td><td>${U.esc(G.criteria(a.criteria))}</td><td>${U.esc(t(`al.status.${a.status}`))}</td>
            <td class="faint">${U.esc(a.consentAt ? U.fmtShort(a.consentAt) : '—')}, ${U.esc(a.consentVersion || '')}</td>
            <td>${a.status === 'confirmed' ? `<button type="button" class="btn btn--small" data-a-off="${a.id}">${U.esc(t('al.deactivate'))}</button> ` : ''}<button type="button" class="btn btn--small btn--danger" data-a-del="${a.id}">${U.esc(t('al.erase'))}</button></td></tr>`).join('')}
          </tbody></table></div>` : `<p class="empty">${U.esc(t('m.none'))}</p>`);
      } else {
        body = `<p class="notice" style="margin-bottom:16px"><span>${U.esc(t('ob.sim'))}</span></p>` + (outbox.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${U.esc(t('m.date'))}</th><th>${U.esc(t('ob.kind'))}</th><th>${U.esc(t('mail.to'))}</th><th>${U.esc(t('c.col.car'))}</th><th>${U.esc(t('ob.dedup'))}</th><th>${U.esc(t('m.status'))}</th></tr></thead><tbody>
          ${outbox.slice(0, 200).map((o) => `<tr><td>${U.esc(G.when(o.createdAt))}</td><td>${U.esc(t(`ob.kind.${o.kind}`))}</td><td>${U.esc(o.to.startsWith('[') ? o.to : U.maskEmail(o.to))}</td><td>${U.esc(o.vehicleId ? vName(o.vehicleId) : '—')}</td><td class="faint">${U.esc(o.dedupKey)}</td><td>${U.esc(t('ob.status.simulated'))}</td></tr>`).join('')}
          </tbody></table></div>` : `<p class="empty">${U.esc(t('m.none'))}</p>`);
      }
      host.innerHTML = `${head(t('g.title.demandes'), t('rq.sub'))}
        <div class="tabs" role="tablist">${tabs.map(([k, n]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${tab === k}">${U.esc(t(`rq.tab.${k}`))} (${n})</button>`).join('')}</div>
        <div role="tabpanel">${body}</div>`;
      U.$$('[data-tab]', host).forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; G.route(); }));
      U.$$('[data-m-status]', host).forEach((s) => s.addEventListener('change', () => { S.updateMandate(s.dataset.mStatus, { status: s.value }); U.toast(t('ui.saved'), 'success'); G.badges(); }));
      U.$$('[data-m-link]', host).forEach((s) => s.addEventListener('change', () => { S.updateMandate(s.dataset.mLink, s.value ? { linkedVehicleId: s.value, status: 'proposed' } : { linkedVehicleId: null }); U.toast(t('m.linked'), 'success'); G.route(); }));
      U.$$('[data-v-status]', host).forEach((s) => s.addEventListener('change', () => { S.updateVisit(s.dataset.vStatus, { status: s.value }); U.toast(t('ui.saved'), 'success'); G.badges(); }));
      U.$$('[data-a-off]', host).forEach((b) => b.addEventListener('click', () => { S.setAlertStatus(b.dataset.aOff, 'inactive'); G.route(); }));
      U.$$('[data-a-del]', host).forEach((b) => b.addEventListener('click', () => {
        U.modal({ title: t('al.erase'), body: `<p>${U.esc(t('al.eraseConfirm'))}</p>`, actions: [{ label: t('ui.cancel') }, { label: t('al.erase'), kind: 'primary', onClick: (m) => { S.deleteAlert(b.dataset.aDel); m.close(); G.route(); } }] });
      }));
    },
  });

  /* ======================= ÉVÉNEMENTS ======================= */
  function eventForm(e = { title: '', date: new Date().toISOString().slice(0, 10), time: '', place: 'Showroom, Steinfort', description: '', link: '', status: 'draft', image: null }) {
    const f = document.createElement('form'); f.noValidate = true;
    f.innerHTML = `<div class="field"><label for="ev-t">${U.esc(t('ev.title'))}</label><input class="input" id="ev-t" name="title" value="${U.esc(e.title)}" required></div>
      <div class="grid-3"><div class="field"><label for="ev-d">${U.esc(t('ev.date'))}</label><input class="input" id="ev-d" name="date" type="date" value="${U.esc(e.date)}"></div>
      <div class="field"><label for="ev-h">${U.esc(t('ev.time'))}</label><input class="input" id="ev-h" name="time" type="time" value="${U.esc(e.time)}"></div>
      <div class="field"><label for="ev-s">${U.esc(t('m.status'))}</label><select class="select" id="ev-s" name="status">${['draft', 'published', 'cancelled'].map((s) => opt(s, t(`ev.status.${s}`), e.status)).join('')}</select></div></div>
      <div class="field"><label for="ev-p">${U.esc(t('ev.place'))}</label><input class="input" id="ev-p" name="place" value="${U.esc(e.place)}"></div>
      <div class="field"><label for="ev-de">${U.esc(t('ev.desc'))}</label><textarea class="textarea" id="ev-de" name="description">${U.esc(e.description)}</textarea></div>
      <div class="field"><label for="ev-l">${U.esc(t('ev.link'))}</label><input class="input" id="ev-l" name="link" type="url" value="${U.esc(e.link)}" placeholder="https://"></div>
      <div class="field"><label for="ev-i">${U.esc(t('ev.image'))}</label><input class="input" id="ev-i" type="file" accept="image/*" data-ev-img>${e.image ? `<p class="field__hint">${U.esc(t('ev.hasImage'))}</p>` : ''}</div>`;
    return f;
  }
  G.register('evenements', {
    render(host) {
      const evs = S.events(); const today = new Date().toISOString().slice(0, 10);
      host.innerHTML = `${head(t('g.title.evenements'), t('ev.sub'), `<button type="button" class="btn btn--primary" data-ev-new>${U.esc(t('ev.new'))}</button>`)}
        ${evs.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${U.esc(t('ev.date'))}</th><th>${U.esc(t('ev.title'))}</th><th>${U.esc(t('ev.place'))}</th><th>${U.esc(t('m.status'))}</th><th></th></tr></thead><tbody>
        ${evs.map((e) => `<tr><td>${U.esc(U.fmtDate(`${e.date}T12:00:00`))}${e.date < today ? ` <span class="faint">${U.esc(t('ev.past'))}</span>` : ''}</td><td><strong>${U.esc(e.title)}</strong>${e.demo ? ` <span class="demo-flag">${U.esc(t('car.demoShort'))}</span>` : ''}</td><td>${U.esc(e.place)}</td><td>${U.esc(t(`ev.status.${e.status}`))}</td>
          <td><button type="button" class="btn btn--small" data-ev-edit="${e.id}">${U.esc(t('ui.edit'))}</button> <button type="button" class="btn btn--small btn--danger" data-ev-del="${e.id}">${U.esc(t('ui.delete'))}</button></td></tr>`).join('')}
        </tbody></table></div>` : `<p class="empty">${U.esc(t('ev.none'))}</p>`}`;
      const open = (e) => {
        const f = eventForm(e);
        U.modal({ title: e ? t('ui.edit') : t('ev.new'), body: f, actions: [{ label: t('ui.cancel') }, { label: t('ui.save'), kind: 'primary', onClick: async (m) => {
          const d = U.formData(f);
          if (!d.title) { U.fieldError(U.$('[name=title]', f), t('ev.errTitle')); return; }
          let image = e ? e.image : null; const file = U.$('[data-ev-img]', f).files[0];
          if (file) { try { image = (await M.processImage(file)).src; } catch (err) { U.toast(t('e.errType', { f: file.name }), 'error'); return; } }
          S.saveEvent({ ...(e || {}), title: d.title, date: d.date, time: d.time, place: d.place, description: d.description, link: d.link, status: d.status, image });
          m.close(); U.toast(t('ui.saved'), 'success'); G.route();
        } }] });
      };
      U.$('[data-ev-new]', host).addEventListener('click', () => open(null));
      U.$$('[data-ev-edit]', host).forEach((b) => b.addEventListener('click', () => open(evs.find((x) => x.id === b.dataset.evEdit))));
      U.$$('[data-ev-del]', host).forEach((b) => b.addEventListener('click', () => U.modal({ title: t('ui.delete'), body: `<p>${U.esc(t('ev.delConfirm'))}</p>`, actions: [{ label: t('ui.cancel') }, { label: t('ui.delete'), kind: 'primary', onClick: (m) => { S.deleteEvent(b.dataset.evDel); m.close(); G.route(); } }] })));
    },
  });

  /* ======================= PARTENAIRES ======================= */
  const CATS = ['restoration', 'upholstery', 'transport', 'insurance', 'expertise', 'club', 'other'];
  G.register('partenaires', {
    render(host) {
      const ps = S.partners();
      host.innerHTML = `${head(t('g.title.partenaires'), t('pa.sub'), `<button type="button" class="btn btn--primary" data-pa-new>${U.esc(t('pa.new'))}</button>`)}
        ${ps.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${U.esc(t('pa.order'))}</th><th>${U.esc(t('pa.name'))}</th><th>${U.esc(t('pa.cat'))}</th><th>${U.esc(t('pa.visible'))}</th><th></th></tr></thead><tbody>
        ${ps.map((p, i) => `<tr><td><button type="button" class="btn btn--small btn--quiet" data-pa-move="-1" data-id="${p.id}" ${i ? '' : 'disabled'} aria-label="${U.esc(t('pa.up'))}">↑</button><button type="button" class="btn btn--small btn--quiet" data-pa-move="1" data-id="${p.id}" ${i < ps.length - 1 ? '' : 'disabled'} aria-label="${U.esc(t('pa.down'))}">↓</button></td>
          <td><strong>${U.esc(p.name)}</strong>${p.demo ? ` <span class="demo-flag">${U.esc(t('car.demoShort'))}</span>` : ''}<br><span class="faint">${U.esc(p.website || '')}</span></td><td>${U.esc(t(`partner.cat.${p.category}`))}</td>
          <td><label class="check"><input type="checkbox" data-pa-vis="${p.id}" ${p.visible ? 'checked' : ''}> <span>${U.esc(t(p.visible ? 'ui.yes' : 'ui.no'))}</span></label></td>
          <td><button type="button" class="btn btn--small" data-pa-edit="${p.id}">${U.esc(t('ui.edit'))}</button> <button type="button" class="btn btn--small btn--danger" data-pa-del="${p.id}">${U.esc(t('ui.delete'))}</button></td></tr>`).join('')}
        </tbody></table></div>` : `<p class="empty">${U.esc(t('pa.none'))}</p>`}`;
      const open = (p) => {
        const f = document.createElement('form'); f.noValidate = true; const x = p || { name: '', category: 'restoration', description: '', website: '', visible: true };
        f.innerHTML = `<div class="field"><label for="pa-n">${U.esc(t('pa.name'))}</label><input class="input" id="pa-n" name="name" value="${U.esc(x.name)}"></div>
          <div class="field"><label for="pa-c">${U.esc(t('pa.cat'))}</label><select class="select" id="pa-c" name="category">${CATS.map((c) => opt(c, t(`partner.cat.${c}`), x.category)).join('')}</select></div>
          <div class="field"><label for="pa-d">${U.esc(t('ev.desc'))}</label><textarea class="textarea" id="pa-d" name="description">${U.esc(x.description)}</textarea></div>
          <div class="field"><label for="pa-w">${U.esc(t('pa.web'))}</label><input class="input" id="pa-w" name="website" type="url" value="${U.esc(x.website)}" placeholder="https://"></div>
          <div class="field"><label for="pa-l">${U.esc(t('pa.logo'))}</label><input class="input" id="pa-l" type="file" accept="image/*" data-pa-logo></div>
          <label class="check"><input type="checkbox" name="visible" ${x.visible ? 'checked' : ''}> <span>${U.esc(t('pa.visible'))}</span></label>`;
        U.modal({ title: p ? t('ui.edit') : t('pa.new'), body: f, actions: [{ label: t('ui.cancel') }, { label: t('ui.save'), kind: 'primary', onClick: async (m) => {
          const d = U.formData(f);
          if (!d.name) { U.fieldError(U.$('[name=name]', f), t('pa.errName')); return; }
          if (d.website && !/^https?:\/\//.test(d.website)) { U.fieldError(U.$('[name=website]', f), t('pa.errUrl')); return; }
          let logo = p ? p.logo : null; const file = U.$('[data-pa-logo]', f).files[0];
          if (file) { try { logo = (await M.processImage(file)).thumb; } catch (err) { U.toast(t('e.errType', { f: file.name }), 'error'); return; } }
          S.savePartner({ ...(p || {}), name: d.name, category: d.category, description: d.description, website: d.website, visible: !!d.visible, logo, demo: p ? p.demo && d.name === p.name : false });
          m.close(); U.toast(t('ui.saved'), 'success'); G.route();
        } }] });
      };
      U.$('[data-pa-new]', host).addEventListener('click', () => open(null));
      U.$$('[data-pa-edit]', host).forEach((b) => b.addEventListener('click', () => open(ps.find((x) => x.id === b.dataset.paEdit))));
      U.$$('[data-pa-move]', host).forEach((b) => b.addEventListener('click', () => { S.movePartner(b.dataset.id, +b.dataset.paMove); G.route(); }));
      U.$$('[data-pa-vis]', host).forEach((c) => c.addEventListener('change', () => { const p = ps.find((x) => x.id === c.dataset.paVis); S.savePartner({ ...p, visible: c.checked }); G.route(); }));
      U.$$('[data-pa-del]', host).forEach((b) => b.addEventListener('click', () => U.modal({ title: t('ui.delete'), body: `<p>${U.esc(t('pa.delConfirm'))}</p>`, actions: [{ label: t('ui.cancel') }, { label: t('ui.delete'), kind: 'primary', onClick: (m) => { S.deletePartner(b.dataset.paDel); m.close(); G.route(); } }] })));
    },
  });

  /* ======================= JOURNAL ======================= */
  G.register('journal', {
    render(host) {
      const log = S.audit();
      host.innerHTML = `${head(t('g.title.journal'), t('j.sub'))}
        <ul class="log">${log.slice(0, 200).map((l) => `<li><time datetime="${U.esc(l.ts)}">${U.esc(G.when(l.ts))}</time><strong>${U.esc(t(`j.${l.action}`) === `j.${l.action}` ? l.action : t(`j.${l.action}`))}</strong><span class="muted">${U.esc(l.detail || '')} <span class="faint">${U.esc(t('j.user', { u: l.user || 'démo' }))}</span></span></li>`).join('')}</ul>`;
    },
  });
})(window.EDP);
