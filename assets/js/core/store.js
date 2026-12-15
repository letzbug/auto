/* =========================================================================
   EAU DE PÉTROLE — Couche de données de la démo
   ---------------------------------------------------------------------------
   Les fonctions ci-dessous imitent l'API de la future version Supabase :
   - lectures « public* » : uniquement des véhicules visibles, sans données internes
   - écritures « Garage » : réservées en production à Luca (Auth + RLS)
   En démo, tout est stocké dans le navigateur (localStorage + IndexedDB).
   Un véhicule publié dans le Garage apparaît dans un autre onglet du Showroom
   grâce à BroadcastChannel.
   ========================================================================= */
window.EDP = window.EDP || {};

(function (EDP) {
  'use strict';
  const U = EDP.util; const C = EDP.config; const MT = EDP.match;
  const KEY = C.storageKey; const AKEY = `${KEY}-analytics`;
  let state = null; let analytics = null;
  const listeners = new Set();
  const chan = DEMO && ('BroadcastChannel' in window) ? new BroadcastChannel('edp-maison-v5') : null;
  const nowIso = () => new Date().toISOString();
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function load() {
    try {
      const raw = localStorage.getItem(KEY); const a = localStorage.getItem(AKEY);
      if (raw) { state = JSON.parse(raw); try{analytics=a?JSON.parse(a):[]}catch{analytics=[]} return true; }
    } catch (e) { /* données corrompues : on réinitialise */ }
    return false;
  }
  function persist(which = 'state') {
    if(!DEMO){EDP.cloud.save(state);return true}
    try {
      if(which!=='analytics')localStorage.setItem(KEY, JSON.stringify(state));
      if (which === 'all' || which === 'analytics') localStorage.setItem(AKEY, JSON.stringify(analytics));
      return true;
    } catch (e) {
      U.toast(EDP.i18n.t('demo.storageFull'), 'error');
      return false;
    }
  }
  function emit(reason, detail = {}) {
    listeners.forEach((fn) => fn({ reason, detail, remote: false }));
    if (chan) chan.postMessage({ reason, detail });
  }
  if (chan) chan.onmessage = (e) => { load(); listeners.forEach((fn) => fn({ ...e.data, remote: true })); };
  else if(DEMO)window.addEventListener('storage', (e) => { if (e.key === KEY) { load(); listeners.forEach((fn) => fn({ reason: 'sync', detail: {}, remote: true })); } });

  function seed() {
    if(!DEMO)throw Error("Demo disabled");
    const s = EDP.seed.build(Date.now());
    analytics = s.analytics; delete s.analytics; state = s;
    persist('all');
  }
  function log(action, target, detail) {
    state.audit.unshift({ ts: nowIso(), action, target, detail, id:uid(),user: DEMO?'démo':'Garage' });
    state.audit = state.audit.slice(0, 400);
  }

  const S = {};
  S.init = async (staff=false) => {
    if(DEMO){
      if(!load())seed();
      if(staff && !state.clients) {Object.assign(state,EDP.crm.seed());persist();emit('initial')}
      if(staff && EDP.directory.upgrade(state)){persist();emit('initial')}
    } else {
      state=await EDP.cloud.read(staff);analytics=[];
      if(!state)throw Error('Chargement interrompu.');
      let loading=false;
      const poll=async()=>{
        if(document.hidden||loading||EDP.cloud.busy||EDP.cloud.broken||EDP.garage?.dirty||document.querySelector('dialog[open]')||document.activeElement?.matches('input,textarea,select')||['editor','studio','display'].includes(EDP.garage?.current))return;
        loading=true;
        try{
         const next=await EDP.cloud.read(staff);
         if(next&&JSON.stringify(state)!==JSON.stringify(next)){
            state=next;listeners.forEach(f=>f({remote:true,reason:'sync',detail:{}}))
         }
        }catch(e){if(staff){const el=document.querySelector('#sync');if(el)el.textContent='Hors ligne · actualiser'}}
        finally{loading=false}
      };
      window.addEventListener('focus',poll);setInterval(poll,45000)
    }
    return S;
  };
  S.refresh=async()=>{const next=await EDP.cloud.read(true);if(!next)throw Error("Finissez la modification avant actualisation.");state=next};
  S.flush=()=>DEMO?Promise.resolve():EDP.cloud.flush();
  const editable=['clients','owned','activity','tasks','orders','lists','findings'];
  S.getCRM=()=>Object.fromEntries(editable.map(k=>[k,clone(state[k]||[])]));
  S.changeMany=async changes=>{
    if(!DEMO&&!EDP.cloud.staff)throw Error('Accès refusé.');
    const prev=clone(state),rows=[];
    try{
    for(const [kind,item,remove=false] of changes){
    if(!editable.includes(kind))throw Error('Type de fiche inconnu.');
    state[kind] ||= [];
    const row={...item,id:item.id||U.uid('crm'),modified:nowIso()};
    const i=state[kind].findIndex(x=>x.id===row.id);
    if(remove){
     if(i<0)throw Error('Élément introuvable.');
     state[kind].splice(i,1);
     if(kind==='orders')state.findings=state.findings.filter(x=>x.orderId!==row.id)
    }else if(i===-1)state[kind].unshift(row);else state[kind][i]=row;
    if(kind==='clients'){
      const email=x=>String(x||'').trim().toLowerCase();
      const addresses=[...EDP.directory.emailList(row),...EDP.directory.emailList(prev.clients.find(c=>c.id===row.id)||{})];
      for(const r of [...state.mandates,...state.visits])if(r.clientId==null && addresses.includes(email(r.email)))r.clientId=row.id;
    }
    rows.push(row);
    log(kind+'.'+(remove?'delete':i===-1?'create':'update'),row.id,'');
    }
    if(!persist())throw Error('Sauvegarde impossible.');
    await S.flush()
    }catch(e){state=prev;throw e}
    emit('crm');return clone(rows);
  };
  S.change=async(kind,item,remove=false)=>(await S.changeMany([[kind,item,remove]]))[0];
  S.on = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
  S.reset = async () => {
    if(!DEMO)return;
    if (EDP.media) await EDP.media.clearAll();
    EDP.accounts?.reset();seed(); Object.assign(state,EDP.crm.seed()); log('reset', 'demo', 'Démo réinitialisée'); persist();
    emit('reset');
  };

  /* ================= Lecture publique ================= */
  const toPublic = (v) => { const o = clone(v); delete o.internal; o.isNew = MT.isNew(v, Date.now(), C.newDays); return o; };
  const visible = (v) => MT.PUBLIC_STATUSES.includes(v.status);

  S.publicVehicles = (f = {}) => {
    const st = f.status || 'available';
    let list = state.vehicles.filter(visible);
    if (st === 'available') list = list.filter((v) => v.status === 'published' || v.status === 'reserved');
    else if (st !== 'all') list = list.filter((v) => v.status === st);
    if (f.make) list = list.filter((v) => v.make === f.make);
    if (f.era) list = list.filter((v) => MT.decade(v.year) === +f.era);
    if (f.price) list = list.filter((v) => MT.priceBand(v.priceOnRequest ? null : v.price) === f.price);
    if (f.body) list = list.filter((v) => v.body === f.body);
    if (f.q) { const q = U.norm(f.q); list = list.filter((v) => U.norm(`${v.make} ${v.model} ${v.year || ''}`).includes(q)); }
    list.sort((a, b) => {
      const an = MT.isNew(a, Date.now(), C.newDays) ? 1 : 0; const bn = MT.isNew(b, Date.now(), C.newDays) ? 1 : 0;
      if (an !== bn) return bn - an;
      if (a.status !== b.status) return a.status === 'published' ? -1 : 1;
      return new Date(b.firstPublishedAt || 0) - new Date(a.firstPublishedAt || 0);
    });
    return list.map(toPublic);
  };
  S.publicVehicle = (slug, { preview = false } = {}) => {
    const v = state.vehicles.find((x) => x.slug === slug || x.id === slug);
    if (!v) return null;
    if (!visible(v) && !(DEMO&&preview)) return null;
    return toPublic(v);
  };
  S.publicMakes = () => [...new Set(state.vehicles.filter(visible).map((v) => v.make))].sort((a, b) => a.localeCompare(b));
  S.publicEras = () => [...new Set(state.vehicles.filter(visible).map((v) => MT.decade(v.year)).filter(Boolean))].sort();
  S.knownMakes = () => [...new Set([...state.vehicles.map((v) => v.make), ...EDP.seed.INTERESTS.map((x) => x.make)])].sort((a, b) => a.localeCompare(b));

  /* Recherche publique : renvoie les résultats et mesure la recherche (démo) */
  S.search = (c) => {
    const results = state.vehicles.filter((v) => v.status === 'published' || v.status === 'reserved').filter((v) => MT.matches(v, c).ok);
    S.track('search', { make: c.make || '', model: c.model || '', yearFrom: +c.yearFrom || null, yearTo: +c.yearTo || null, priceMax: +c.priceMax || null, body: c.body || '', results: results.length });
    return results.map(toPublic);
  };

  S.track = (type, payload = {}) => {
    if(!DEMO)return;
    analytics.push({ type, ts: nowIso(), sid: U.sessionId(), ...payload });
    if (analytics.length > 20000) analytics = analytics.slice(-20000);
    persist('analytics');
  };

  S.publicEvents = () => state.events.filter((e) => e.status === 'published').sort((a, b) => a.date.localeCompare(b.date));
  S.publicPartners = () => state.partners.filter((p) => p.visible).sort((a, b) => a.order - b.order);

  /* ================= Formulaires publics ================= */
  S.addMandate = (m) => {
    const rec = { id: U.uid('m'), createdAt: nowIso(), status: 'new', linkedVehicleId: null, consentAt: nowIso(), ...m };
    state.mandates.unshift(rec); log('mandate.create', rec.id, `${rec.make} ${rec.model}`.trim()); persist(); emit('mandate', { id: rec.id });
    return rec;
  };
  S.addVisit = (r) => {
    const rec = { id: U.uid('vr'), createdAt: nowIso(), status: 'new', consentAt: nowIso(), ...r };
    state.visits.unshift(rec); log('visit.create', rec.vehicleId, rec.preferred); persist(); emit('visit', { id: rec.id });
    return rec;
  };
  /* Double opt-in : l'alerte reste « pending » jusqu'à la confirmation par e-mail */
  S.addAlert = ({ email, criteria }) => {
    if(!DEMO)throw Error("Demo only");
    const rec = { id: U.uid('a'), createdAt: nowIso(), email, criteria, status: 'pending', token: U.uid('tok'), consentAt: nowIso(), consentVersion: 'demo-1', confirmedAt: null, lastNotifiedAt: null };
    state.alerts.unshift(rec);
    state.outbox.unshift({ id: U.uid('o'), createdAt: nowIso(), kind: 'confirm', to: email, alertId: rec.id, vehicleId: null, dedupKey: `confirm:${rec.id}`, status: 'simulated' });
    log('alert.create', rec.id, 'en attente de confirmation'); persist(); emit('alert', { id: rec.id });
    return rec;
  };
  S.confirmAlert = (token) => {
    const a = state.alerts.find((x) => x.token === token);
    if (!a) return null;
    if (a.status === 'pending') { a.status = 'confirmed'; a.confirmedAt = nowIso(); log('alert.confirm', a.id, 'double opt-in confirmé'); persist(); emit('alert', { id: a.id }); }
    return a;
  };
  S.unsubscribe = (token) => {
    const a = state.alerts.find((x) => x.token === token);
    if (!a) return null;
    a.status = 'inactive'; log('alert.unsubscribe', a.id, 'désinscription'); persist(); emit('alert', { id: a.id });
    return a;
  };

  /* ================= Garage (Luca) ================= */
  S.vehicles = () => state.vehicles.map(clone);
  S.vehicle = (id) => { const v = state.vehicles.find((x) => x.id === id); return v ? clone(v) : null; };
  S.mandates = () => clone(state.mandates);
  S.alerts = () => clone(state.alerts);
  S.visits = () => clone(state.visits);
  S.outbox = () => clone(state.outbox);
  S.events = () => clone(state.events).sort((a, b) => b.date.localeCompare(a.date));
  S.partners = () => clone(state.partners).sort((a, b) => a.order - b.order);
  S.audit = () => clone(state.audit);
  S.snapshot = () => ({ ...clone(state), analytics, now: Date.now() });

  /* Champs obligatoires avant publication (clés i18n) */
  S.validate = (v) => {
    const missing = [];
    if (!v.make) missing.push('f.make');
    if (!v.model) missing.push('f.model');
    if (!v.year) missing.push('f.year');
    if (!v.body) missing.push('f.body');
    if (!v.priceOnRequest && !(v.price > 0)) missing.push('f.price');
    if ((v.photos || []).length < C.minPhotos) missing.push('f.photos');
    return missing;
  };

  function uniqueSlug(v) {
    const base = U.slugify(`${v.make} ${v.model} ${v.year || ''}`) || 'voiture';
    let s = base; let i = 2;
    while (state.vehicles.some((x) => x.slug === s && x.id !== v.id)) { s = `${base}-${i}`; i += 1; }
    return s;
  }

  /* Enregistre sans changer le statut. Un véhicule déjà publié est mis à jour en ligne,
     sans nouvelle notification (notifiedAt reste inchangé). */
  S.saveVehicle = (data) => {
    const existing = state.vehicles.find((x) => x.id === data.id);
    const isNewRecord = !existing;
    const base = existing ? clone(existing) : { id: U.uid('v'), demo: false, source: 'garage', status: 'draft', createdAt: nowIso(), firstPublishedAt: null, publishedAt: null, notifiedAt: null, soldAt: null };
    const keep = { id: base.id, status: base.status, createdAt: base.createdAt, firstPublishedAt: base.firstPublishedAt, publishedAt: base.publishedAt, notifiedAt: base.notifiedAt, soldAt: base.soldAt, demo: base.demo, source: base.source, slug: base.slug };
    const candidate = Object.assign(base, data, keep, { updatedAt: nowIso() });
    if (!candidate.slug || candidate.status === 'draft') candidate.slug = uniqueSlug(candidate);
    if (candidate.status !== 'draft') {
      const missing = S.validate(candidate);
      if (missing.length) return { ok: false, missing, vehicle: clone(candidate) };
    }
    let v = existing;
    if (v) Object.assign(v, candidate); else { v = candidate; state.vehicles.push(v); }
    log(isNewRecord ? 'vehicle.create' : 'vehicle.update', v.id, `${v.make} ${v.model}`.trim());
    if(!persist()){load();return {ok:false,missing:[],vehicle:clone(v)}} emit('vehicle', { id: v.id, slug: v.slug });
    return { ok: true, vehicle: clone(v) };
  };

  S.matchesFor = (v) => ({
    mandates: state.mandates.filter((m) => m.status !== 'closed').map((m) => ({ m: clone(m), r: MT.matches(v, m) })).filter((x) => x.r.ok),
    alerts: state.alerts.filter((a) => a.status === 'confirmed').map((a) => ({ a: clone(a), r: MT.matches(v, a.criteria) })).filter((x) => x.r.ok),
  });

  /* Publication. Les notifications ne partent qu'à la PREMIÈRE publication. */
  S.publish = (id) => {
    const v = state.vehicles.find((x) => x.id === id);
    if (!v) return { ok: false, missing: [] };
    const missing = S.validate(v);
    if (missing.length) return { ok: false, missing };
    const first = !v.firstPublishedAt;
    v.status = 'published'; v.publishedAt = nowIso(); if (first) v.firstPublishedAt = v.publishedAt;
    v.slug = v.slug || uniqueSlug(v);
    let notified = [];
    if (DEMO && !v.notifiedAt) {
      notified = state.alerts.filter((a) => a.status === 'confirmed' && MT.matches(v, a.criteria).ok).reduce((acc, a) => {
        const dedupKey = `${a.id}:${v.id}`;
        if (state.outbox.some((o) => o.dedupKey === dedupKey)) return acc;
        state.outbox.unshift({ id: U.uid('o'), createdAt: nowIso(), kind: 'match', to: a.email, alertId: a.id, vehicleId: v.id, dedupKey, status: 'simulated' });
        a.lastNotifiedAt = nowIso(); acc.push(a.email); return acc;
      }, []);
      v.notifiedAt = nowIso();
    }
    log('vehicle.publish', v.id, `${v.make} ${v.model} — ${notified.length} notification(s) simulée(s)`);
    if(!persist()){load();return {ok:false,missing:[]}} emit('published', { id: v.id, slug: v.slug, first });
    return { ok: true, first, notified, vehicle: clone(v) };
  };

  S.setStatus = (id, status) => {
    const v = state.vehicles.find((x) => x.id === id);
    if (!v) return { ok: false };
    if (status === 'published') return S.publish(id);
    v.status = status; v.updatedAt = nowIso();
    if (status === 'sold' && !v.soldAt) v.soldAt = nowIso();
    log(`vehicle.${status}`, v.id, `${v.make} ${v.model}`);
    persist(); emit('status', { id, status, slug: v.slug });
    return { ok: true, vehicle: clone(v) };
  };
  S.bulkStatus = (ids, status) => {
    const res = ids.map((id) => S.setStatus(id, status));
    return { ok: res.filter((r) => r.ok).length, failed: res.filter((r) => !r.ok).length };
  };
  S.deleteVehicle = (id) => {
    const v = state.vehicles.find((x) => x.id === id);
    if (!v || v.status !== 'draft') return false; // seuls les brouillons se suppriment ; le reste s'archive
    state.vehicles = state.vehicles.filter((x) => x.id !== id);
    (v.photos || []).forEach((p) => { EDP.media.remove(p.src); EDP.media.remove(p.thumb); });
    log('vehicle.delete', id, `${v.make} ${v.model}`); persist(); emit('vehicle', { id });
    return true;
  };

  S.updateMandate = (id, patch) => {
    const m = state.mandates.find((x) => x.id === id); if (!m) return null;
    Object.assign(m, patch); log('mandate.update', id, JSON.stringify(patch)); persist(); emit('mandate', { id }); return clone(m);
  };
  S.updateVisit = (id, patch) => {
    const r = state.visits.find((x) => x.id === id); if (!r) return null;
    Object.assign(r, patch); log('visit.update', id, JSON.stringify(patch)); persist(); emit('visit', { id }); return clone(r);
  };
  S.setAlertStatus = (id, status) => {
    const a = state.alerts.find((x) => x.id === id); if (!a) return null;
    a.status = status; log('alert.status', id, status); persist(); emit('alert', { id }); return clone(a);
  };
  /* Effacement RGPD : supprime l'alerte et anonymise les traces d'envoi */
  S.deleteAlert = (id) => {
    state.alerts = state.alerts.filter((a) => a.id !== id);
    state.outbox.forEach((o) => { if (o.alertId === id) o.to = '[supprimé]'; });
    log('alert.delete', id, 'effacement à la demande'); persist(); emit('alert', { id });
  };

  /* Événements et partenaires */
  S.saveEvent = (e) => {
    const ex = state.events.find((x) => x.id === e.id);
    if (ex) Object.assign(ex, e); else state.events.push({ ...e, id: U.uid('e') });
    log(ex ? 'event.update' : 'event.create', e.id || '', e.title); persist(); emit('event');
  };
  S.deleteEvent = (id) => { state.events = state.events.filter((x) => x.id !== id); log('event.delete', id, ''); persist(); emit('event'); };
  S.savePartner = (p) => {
    const ex = state.partners.find((x) => x.id === p.id);
    if (ex) Object.assign(ex, p); else state.partners.push({ ...p, id: U.uid('p'), order: state.partners.length + 1 });
    log(ex ? 'partner.update' : 'partner.create', p.id || '', p.name); persist(); emit('partner');
  };
  S.deletePartner = (id) => { state.partners = state.partners.filter((x) => x.id !== id); log('partner.delete', id, ''); persist(); emit('partner'); };
  S.movePartner = (id, dir) => {
    const list = state.partners.sort((a, b) => a.order - b.order);
    const i = list.findIndex((x) => x.id === id); const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i].order, list[j].order] = [list[j].order, list[i].order];
    persist(); emit('partner');
  };

  EDP.store = S;
})(window.EDP);
