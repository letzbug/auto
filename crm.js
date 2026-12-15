/* Central Garage – carnet de clients. Dates refer to Europe/Luxembourg. */
(function(EDP){
 'use strict';
 const G=EDP.garage,S=EDP.store,U=EDP.util;
 const R=EDP.crm={},D=EDP.directory,P=EDP.albums,V=EDP.services;
 const Efair=()=>EDP.fair;
 const report=(msg,kind='success')=>U.toast(msg,kind);
 const nums=(n)=>n?new Intl.NumberFormat('fr-LU').format(n)+' €':'';
 const words=(...v)=>v.filter(Boolean).join(' · ');
 const cleanMail=v=>String(v||'').trim().toLowerCase();
 const byDate=(a,b)=>String(b.date||b.createdAt||b.modified||'').localeCompare(String(a.date||a.createdAt||a.modified||''));
 const carTitle=v=>[v.make,v.model].filter(Boolean).join(' ');
 const iconBtn=(action,label,icon='plus',cls='')=>`<button type="button" class="btn ${cls}" data-do="${esc(action)}">${icon?ico(icon):''}${esc(label)}</button>`;
 const link=(href,label,icon,primary=false)=>`<a href="${esc(href)}" class="btn ${primary?'btn--primary':''}">${icon?ico(icon):''}${esc(label)}</a>`;
 const chip=(s,cls='')=>`<span class="flag ${cls}">${esc(s)}</span>`;
 const no=s=>`<div class="no-data">${esc(s)}</div>`;
 const input=(key,title,val='',type='text',extra='',wide=false)=>`<label class="control ${wide?'full':''}">${esc(title)}<input name="${key}" type="${type}" value="${esc(val)}" ${extra} ${extra.includes('maxlength')?'':'maxlength="250"'}></label>`;
 const area=(key,title,val='',n=3)=>`<label class="control full">${esc(title)}<textarea name="${key}" rows="${n}" maxlength="10000">${esc(val)}</textarea></label>`;
 const provider=(v='')=>select('provider','Intervention réalisée par',v,[['','Non précisé / simple échange'],'Eau de Pétrole','Atelier externe','Client']);
 const select=(key,title,val,opts,extra='')=>`<label class="control">${esc(title)}<select name="${key}" ${extra}>${opts.map(a=>{let [k,t]=Array.isArray(a)?a:[a,a];return `<option value="${esc(k)}" ${k===val?'selected':''}>${esc(t)}</option>`}).join('')}</select></label>`;
 const tick=(key,title,on)=>`<label class="tick full"><input name="${key}" type="checkbox" ${on?'checked':''}><span>${esc(title)}</span></label>`;
 const title=(h,s,b='')=>`<header class="desk__head"><div><h1 class="desk__title">${esc(h)}</h1>${s?`<p class="desk__sub">${esc(s)}</p>`:''}</div><div class="desk__actions">${b}</div></header>`;
 const panel=(name,body,more='',cls='')=>`<section class="box ${cls}"><header><h2>${esc(name)}</h2>${more}</header>${body}</section>`;
 const mini=(act,txt,icon='')=>iconBtn(act,txt,icon,'btn--small');
 const status=c=>chip(c.active?'Actif':'Inactif',c.active?'positive':'');
 const route=id=>'#/clients/'+id;
 const clientLink=c=>c?`<a class="dossier" href="${route(c.id)}">${esc(c.name)}</a>`:'';
 const note=x=>x?`<p class="notetext">${esc(x)}</p>`:'';
 const defclient={name:'',phone:'',email:'',lang:'FR',active:true,follow:false,notes:''};
 R.seed=()=>{
   const base=[['Marc Weber','Steinfort','FR',true,true,'Privilégie une boîte manuelle et un toit ouvrant.'],['Élise Muller','Esch-sur-Alzette','DE',true,false,'Joignable en fin de journée.'],['Giulia Rossi','Luxembourg','FR',true,true,'Rallyes historiques en Italie. Préfère les intérieurs clairs.'],['Tom Becker','Mersch','DE',false,true,'A revendu sa Mini. Intéressé par un cabriolet anglais.'],['Anne Simon','Capellen','FR',false,false,'A demandé de ne plus être contactée.']];
   return {directoryVersion:51,clients:base.map(([name,city,lang,active,follow,notes],i)=>({id:'c'+i,name,city,lang,active,follow,notes,email:('demo'+(i+1)+'@example.com'),...D.seedContact(i),modified:day(-i)})),
   owned:[
    {id:'a0',clientId:'c0',model:'Porsche 911 TE',year:'1971',km:'87900',kind:'Achat chez nous',date:day(-249),price:119900,ct:day(4),service:day(19),notes:'Dossier de factures complet.',ctOn:true,serviceOn:false,depotOn:true,depotFrom:day(-9),depotPlace:'Hall A · 02',depotPrice:119900,commission:5,plate:'EDP 071',album:D.seedPhotos()},
    {id:'a1',clientId:'c1',model:'MG B Roadster',year:'1972',kind:'Achat chez nous',date:day(-421),price:18500,ct:day(41),service:day(2),serviceOn:true,ctOn:false,km:99800,notes:'Vidange et filtre à huile.'},
    {id:'a2',clientId:'c2',model:'Fiat 500 L',year:'1971',kind:'Véhicule du client',ct:day(9),service:day(65),ctOn:false,serviceOn:false,storageOn:true,storageFrom:day(-8),storagePlace:'Hall B · 03',km:45200}],
   activity:[
    {id:'n0',clientId:'c0',type:'Demande',date:day(-6),model:'Lancia Fulvia',notes:'Recherche une série 1. Couleur bleu marine, jantes Cromodora. Schiebedach possible.'},
    {id:'n1',clientId:'c0',type:'Appel',date:day(-2),model:'Porsche 911 TE',notes:'Rappeler au sujet du contrôle technique.'},
    {id:'n2',clientId:'c2',type:'Offre',date:day(-1),model:'Fiat 500 L',notes:'Préparer une estimation de reprise.'}],
   orders:[
    {id:'q0',clientId:'c0',make:'Lancia',model:'Fulvia',yearFrom:'1966',yearTo:'1969',budget:'40000',date:day(-6),state:'Ouvert',color:'Bleu marine',notes:'Série 1, boîte manuelle.'},
    {id:'q1',clientId:'c1',make:'Jaguar',model:'E-Type',yearFrom:'1964',yearTo:'1970',budget:'105000',date:day(-15),state:'En discussion',notes:'Coupé, conduite à gauche.'}],
   tasks:[
    {id:'t0',clientId:'c0',type:'Appel',label:'Rappeler pour la Fulvia',date:day(-1),time:'16:00'},
    {id:'t1',clientId:'c2',type:'Offre',label:'Préparer l’offre de reprise',date:day(),time:'09:30'},
    {id:'t2',clientId:'c1',type:'Appel',label:'Confirmer le passage à l’atelier',date:day(),time:'14:00'},
    {id:'t3',clientId:'c0',type:'Suivi',label:'Envoyer les photos du dossier',date:day(1)}],lists:[],findings:[]}
 };
 function snapshot(){
  const o=S.getCRM();
  const cars=S.vehicles(),byCar=new Map(cars.map(v=>[v.id,v]));
  const requests=[...S.mandates().map(x=>({...x,request:'Recherche',model:carTitle(x)})),...S.visits().map(x=>({...x,request:'Visite',model:carTitle(byCar.get(x.vehicleId)||{})||'Véhicule'}))];
  const byId=new Map(o.clients.map(c=>[c.id,c]));
  const linked=new Map(o.clients.flatMap(c=>D.emailList(c).map(address=>[address,c])));
  for(const r of requests)r.customer=r.clientId==null?linked.get(cleanMail(r.email)):byId.get(r.clientId);
  const groups=new Map(o.clients.map(c=>[c.id,{owned:[],activity:[],tasks:[],orders:[],requests:[],findings:[]}]));
  for(const kind of ['owned','activity','tasks','orders','requests']){
    for(const x of (kind==='requests'?requests:o[kind]))groups.get(kind==='requests'?x.customer?.id:x.clientId)?.[kind].push(x)
  }
  const owners=new Map(o.orders.map(x=>[x.id,x.clientId]));
  for(const x of o.findings)groups.get(owners.get(x.orderId))?.findings.push(x);
  return {...o,byId,byCar,requests,cars,groups}
 }
 const fields=x=>Object.entries(x).filter(([k,v])=>!['id','clientId','modified','customer','createdAt','stockId'].includes(k)&&typeof v!=='object').map(([,v])=>v).join(' ');
 function indexClient(c,g){
  let lines=[fields(c),D.index(c)];
  for(const key of Object.keys(g))lines.push(...g[key].map(fields));
  lines.push(...V.rows({owned:g.owned,byId:new Map([[c.id,c]])}).map(x=>x.text));return lines.join(' ')
 }
 function clientMatch(c,g,q){
   if(!q||!q.trim())return true;if(V.query(q))return V.find({owned:g.owned,byId:new Map([[c.id,c]])},q).length>0;
   const digits=D.dial(q);
   const term=digits&&digits.replace(/\D/g,'').length>=7?digits:q;
   return matches(indexClient(c,g),term)
 }
 function hint(c,g,q){
  const found=[c.notes,...[...g.activity,...g.orders,...g.owned,...g.tasks,...g.requests,...g.findings].map(x=>words(x.model,x.label,x.title,x.notes,x.message))].find(x=>x&&matches(x,q));
  return found||words(c.city,c.company,g.owned.map(v=>v.model).join(', '),g.orders.map(carTitle).join(', '))||c.email||'Fiche client'
 }
 R.lookup=q=>{
   if(!q.trim())return [];
   const a=snapshot(),results=[];if(V.query(q))return V.find(a,q);
   for(const c of a.clients){const g=a.groups.get(c.id);if(clientMatch(c,g,q))results.push({name:c.name,text:hint(c,g,q),phones:D.numbers(c,'task-numbers'),href:route(c.id),type:'Client',priority:matches(c.name,q)?0:1})}
   for(const r of a.requests)if(!r.customer&&matches(fields(r),q))results.push({name:r.name,text:words(r.request,r.model,r.message),type:'Demande',href:'#/inbox/'+r.id,priority:2});
   for(const v of a.cars)if(matches([carTitle(v),v.year,v.colorExt,v.engine,v.condition,v.internal?.notes,v.internal?.supplier,v.mileageKm,v.country,v.transmission,v.price,v.status,...Object.values(v.notes||{}).map(n=>n.text)].join(' '),q))results.push({name:carTitle(v),text:words(v.year,v.colorExt,v.internal?.notes),type:'Stock',href:'#/collection/'+v.id,priority:3});
   for(const r of a.findings)if(matches(fields(r),q))results.push({name:r.title,text:words(r.notes,r.state,r.url),type:'Piste',href:'#/orders/'+r.orderId,priority:2});
   for(const task of a.tasks)if(!task.clientId&&matches(fields(task),q))results.push({name:task.label,text:words(task.type,task.notes),href:'#/agenda/'+task.id,type:'Tâche',priority:3});
   Efair().search(a,q,results);
   return results.sort((a,b)=>a.priority-b.priority)
 };
 function upcoming(d){
  const leads=new Map(d.activity.filter(a=>a.fair).map(a=>[a.id,a]));
  const out=d.tasks.map(x=>({...x,kind:'task',client:d.byId.get(x.clientId),lead:leads.get(x.leadId)}));
  for(const v of d.owned)for(const k of V.keys)if(v[k]&&V.active(v,k)){
   const type=V.label(k);
   out.push({kind:k,id:v.id,clientId:v.clientId,client:d.byId.get(v.clientId),date:v[k],notice:v[k+'Lead'],type,label:words(type,v.model),notes:words(v.plate,V.detail(v,k))})
  }
  return out.sort((a,b)=>(a.date+(a.time||'23:59')).localeCompare(b.date+(b.time||'23:59')))
 }
 function rowTask(x){
  const badge=x.done?chip('Terminé','positive'):x.date<day()?chip('En retard','late'):x.date===day()?chip("Aujourd’hui",'today'):chip(x.type,x.kind==='task'?'':V.tone(x.date));
  return `<div class="taskline ${x.done?'complete':''}"><button type="button" title="${x.done?'Rouvrir':'Terminer'}" aria-label="${esc((x.done?'Rouvrir ':'Terminer ')+x.label)}" class="task-check" data-do="finish:${x.kind}:${x.id}">${x.done?ico('check'):''}</button>
    <div><button class="tasklink" data-do="edit:${x.kind==='task'?'tasks':'owned'}:${x.id}">${esc(x.label)}</button>
    <div class="meta">${clientLink(x.client)}${x.lead?mini('lead:'+x.lead.id,'Note salon'):''}${x.client&&x.notes?' · ':''}${esc(x.notes||'')}</div>${D.numbers(x.client||x.lead,'task-numbers')}</div><div class="taskdate">${badge}<span>${esc(words(nice(x.date),x.time))}</span></div></div>`
 }
 const listTasks=xs=>xs.map(rowTask).join('')||no('Rien à prévoir sur cette période.');
 const reqRow=r=>`<a class="pair" href="#/inbox/${r.id}"><span><strong>${esc(r.name)}</strong><small>${esc(words(r.request,r.model))}</small></span><small>${nice(r.createdAt)}</small></a>`;
 const sub=(url,text)=>`<a class="local-link" href="${url}">${esc(text)}</a>`;
 function overview(host){
   const d=snapshot(),all=upcoming(d).filter(x=>!x.done),pending=all.filter(V.ready);
   const incoming=d.requests.filter(x=>x.status==='new').sort(byDate),available=d.cars.filter(v=>v.status==='published');
   const stat=(n,label,href,kind='')=>`<a class="stat ${kind}" href="${href}"><strong>${n}</strong>${esc(label)}</a>`;
   const today=new Date(day()+'T12:00Z').toLocaleDateString('fr-LU',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
   const controls=iconBtn('quick','Note rapide','edit','btn--primary')+iconBtn('new:clients','Client','plus')+iconBtn('new:tasks','Nouvelle tâche','plus');
   host.innerHTML=title('Bonjour Luca',today[0].toUpperCase()+today.slice(1)+' · Steinfort',controls)+
     `<div class="stats">${stat(pending.filter(x=>x.date<day()).length,'En retard','#/agenda/late','urgent')}${stat(pending.filter(x=>x.date===day()).length,"Aujourd’hui",'#/agenda/today')}${stat(pending.filter(x=>x.kind!=='task').length,'Rappels de service','#/agenda/auto')}${stat(d.orders.filter(x=>x.state!=='Clos').length,'Recherches en cours','#/orders')}</div>
     ${Efair().dashboard(d)}<div class="split"><div>${panel('À faire et à venir',listTasks(pending.slice(0,8)),sub('#/agenda','Tout l’agenda'))}
     </div><div>${panel('Demandes à traiter',incoming.slice(0,4).map(reqRow).join('')||no('Pas de nouvelle demande.'),sub('#/inbox',String(incoming.length)+' à lire'))}
     <a class="garage-photo" href="#/collection"><img src="../assets/garage.webp" alt=""><span>Collection<strong>${available.length} voitures disponibles</strong></span></a>
     </div></div>`;
 }
 function browserClients(host){
  const d=snapshot();
  host.innerHTML=title('Clients',words(d.clients.length+' fiches','Achats, demandes et notes'),iconBtn('new:clients','Nouveau client','plus','btn--primary'))+`<div class="tools"><input type="search" class="input" placeholder="Nom, téléphone, e-mail, mot-clé…" aria-label="Filtrer les clients" id="filter"><select class="select" aria-label="Statut du client" id="active"><option value="">Tous les clients</option><option value="yes">Actifs</option><option value="no">Inactifs</option><option value="relance">Inactifs à recontacter</option></select></div><div class="box" id="customer-list"></div>`;
  function paint(){
   const q=$('#filter').value,st=$('#active').value;
   const list=d.clients.filter(c=>(!st||st==='yes'&&c.active||st==='no'&&!c.active||st==='relance'&&!c.active&&c.follow&&c.email)&&clientMatch(c,d.groups.get(c.id),q)).sort((a,b)=>a.name.localeCompare(b.name));
   $('#customer-list').innerHTML=`<header><h2>${list.length} résultat${list.length===1?'':'s'}</h2></header>`+(list.map(c=>{
    const g=d.groups.get(c.id);
    return D.row(c,g,q,q?hint(c,g,q):'',status(c),!c.active&&c.follow&&c.email?mini('mail:'+c.id,'Relancer','mail'):sub(route(c.id),'Fiche'))
   }).join('')||no('Aucune fiche correspondante.'))
  }
  $('#filter').oninput=paint;$('#active').onchange=paint;paint()
 }
 function due(label,date){return date?chip(label+' · '+nice(date),date<day()?'late':date<=day(30)?'today':'positive'):chip(label+' · non renseigné')}
 function dossier(host,id){
  const d=snapshot(),c=d.byId.get(id);if(!c){host.innerHTML=no('Client introuvable.');return}
  const g=d.groups.get(id);
  const contact=D.contactCard(c);
  const vehicles=g.owned.map(v=>`<article class="entry"><div class="headrow"><strong>${esc(words(v.model,v.year))}</strong>${mini('edit:owned:'+v.id,'Modifier','edit')}</div>
    <div class="meta">${esc(words(v.kind,v.date&&nice(v.date),nums(v.price),v.km&&U.fmtKm(+v.km),v.plate))}</div>
    <div class="actions">${v.former?chip('Ancien véhicule'):V.summary(v)}</div>${note(v.notes)}${P.card(v)}
    <div class="actions">${mini('dealer:'+v.id,'Proposer à un marchand','file')}${v.stockId?sub('#/collection/'+v.stockId,'Stock'):''}</div></article>`).join('');
  const events=[...g.activity,...g.tasks.filter(t=>t.done).map(t=>({...t,model:t.label,type:'Terminé',date:t.finished||t.date,from:'tasks'})),...g.owned.map(v=>({...v,type:v.kind,notes:nums(v.price),from:'owned'})),...g.orders.map(v=>({...v,type:'Recherche',model:carTitle(v),from:'orders'})),...g.requests.map(v=>({...v,date:v.createdAt,type:v.request+' · Site',notes:v.message,from:'inbox'}))].sort(byDate);
  host.innerHTML=`<div class="crumb">${sub('#/clients','Clients')} ${ico('next')} ${status(c)}</div>`+title(c.name,D.subtitle(c),iconBtn('edit:clients:'+id,'Modifier','edit')+iconBtn('new:activity:'+id,'Note / demande','plus','btn--primary'))+
    `${contact}<div class="split"><div>${panel('Véhicules et achats',vehicles||no('Aucun véhicule renseigné.'),mini('new:owned:'+id,'Véhicule','plus'))}
    ${panel('Historique',`<div class="entry formgrid" id="historyFilters">${select('year','Année','',[['','Toutes les années'],...new Set(events.map(e=>String(e.date||'').slice(0,4)).filter(x=>/^\d{4}$/.test(x)).sort().reverse())])}${select('service','Intervention','',[['','Tout l’historique'],...new Set(events.map(e=>e.type).filter(Boolean))])}<small id="historyCount" aria-live="polite"></small></div>`+events.map(e=>`<div class="entry" data-history><div class="headrow"><strong>${esc(words(e.type,e.model))}</strong><button class="local-link" data-do="${e.from==='inbox'?'inbox':('edit:'+(e.from||'activity'))}:${e.id}">${nice(e.date)} ${ico('edit')}</button></div>${e.provider?chip(esc(e.provider),"positive"):""}${note(e.notes)}</div>`).join('')||no('Aucun échange enregistré.'),mini('new:activity:'+id,'Ajouter','plus'))}</div>
    <div>${panel('Préférences',`<div class="entry">${note(c.notes)||no('Aucune note.')}${chip(c.follow?words('Relance autorisée',c.followSince&&nice(c.followSince)):'Pas de relance commerciale',c.follow?'positive':'')}</div>`)}
    ${panel('À prévoir',listTasks(upcoming(d).filter(x=>x.clientId===id&&!x.done)),mini('new:tasks:'+id,'Tâche','plus'))}
    ${panel('Recherches',g.orders.map(x=>`<a class="pair" href="#/orders/${x.id}"><span><strong>${esc(carTitle(x))}</strong><small>${esc(words(x.state,nums(x.budget)))}</small></span>${ico('next')}</a>`).join('')||no('Aucun mandat.'),mini('new:orders:'+id,'Mandat','plus'))}</div></div>`
  const filters=host.querySelector('#historyFilters');
  filters.onchange=()=>{
   const year=filters.querySelector('[name=year]').value,service=filters.querySelector('[name=service]').value;
   let n=0;
   host.querySelectorAll('[data-history]').forEach((row,i)=>{
    const e=events[i],show=String(e.date||'').startsWith(year)&&(!service||service===e.type);
    row.style.display=show?'':'none';if(show)n++;
   });
   filters.querySelector('small').textContent=n?n+' résultat(s)':'Aucune entrée enregistrée pour cette sélection.';
  };filters.onchange();
 }
 function agenda(host,st){
  const d=snapshot();let xs=upcoming(d);
  const opts=[['all','À venir'],['late','En retard'],['today','Aujourd’hui'],['auto','Rappels de service'],['done','Terminées']];
  const id=opts.some(([k])=>st===k)?st:'all';
  const keep=x=>id==='done'?x.done:!x.done&&(id==='all'||id==='late'&&x.date<day()||id==='today'&&x.date===day()||id==='auto'&&x.kind!=='task'&&V.ready(x));
  host.innerHTML=title('Agenda','Les services confiés au Garage figurent ici avec leur échéance.',iconBtn('new:tasks','Nouvelle tâche','plus','btn--primary'))+`<div class="pills">${opts.map(([k,t])=>`<a class="${id===k?'is-active':''}" href="#/agenda/${k}">${t}</a>`).join('')}</div>`+panel(opts.find(o=>o[0]===id)[1],listTasks(xs.filter(keep)));
  if(st&&id!==st&&xs.some(x=>x.id===st&&x.kind==='task'))edit('tasks',st)
 }
 function inbox(host,id){
  const d=snapshot(),r=d.requests.find(x=>x.id===id);
  if(!r){
    host.innerHTML=title('Demandes du site','Associez chaque demande à une fiche client.',link('#/demandes','Statuts et alertes'))+panel('À traiter',d.requests.filter(x=>x.status==='new').sort(byDate).map(reqRow).join('')||no('Aucune demande en attente.'))+panel('Déjà suivies',d.requests.filter(x=>x.status!=='new').sort(byDate).map(reqRow).join('')||no('Aucune autre demande.'));return
  }
  host.innerHTML=`<div class="crumb">${sub('#/inbox','Toutes les demandes')}</div>`+title(r.name,words(r.email,r.phone),r.customer?link(route(r.customer.id),'Fiche client','people'):iconBtn('import:'+id,'Créer la fiche','plus','btn--primary'))+
   panel(words(r.request,r.model),`<div class="entry">${chip(r.status)}<p>${esc(words(nice(r.createdAt),r.yearFrom,r.yearTo,nums(r.budget),r.preferred))}</p>${note(r.message)}<div class="actions">${d.clients.length?mini('link:'+id,r.customer?'Changer l’association':'Associer à un client','people'):''}${r.customer&&r.request==='Recherche'?iconBtn('convert:'+id,'Recherche Europe','globe'):''}${r.status==='new'?iconBtn('handled:'+id,'Marquer comme traitée','check'):''}${link('#/demandes','Gérer la demande')}</div></div>`)
 }
 Object.assign(R,{snapshot,title,panel,no,iconBtn,mini,link,sub,chip,words,nums,carTitle,clientLink,area,input,select,tick,upcoming});
 G.register('cockpit',{render:overview});
 G.register('clients',{render:(h,[id])=>id?dossier(h,id):browserClients(h)});
 G.register('agenda',{render:(h,[st])=>agenda(h,st)});
 G.register('inbox',{render:(h,[id])=>inbox(h,id)});

 const sources=[
 ['Mobile.de','mobile.de'],['AutoScout24','autoscout24.com OR site:autoscout24.de OR site:autoscout24.fr OR site:autoscout24.it OR site:autoscout24.be'],
 ['Classic Trader','classic-trader.com'],['Car & Classic','carandclassic.com'],['LeBonCoin','leboncoin.fr'],['Subito','subito.it'],['Marktplaats','marktplaats.nl'],['2ememain','2ememain.be'],['Luxauto','luxauto.lu'],['Coches.net','coches.net'],['Anibis','anibis.ch'],['Willhaben','willhaben.at'],['Forums & clubs','']
 ];
 function order(host,id){
  const d=snapshot(),o=d.orders.find(x=>x.id===id);
  if(!o){
   const counts=new Map();
   for(const f of d.findings)if(f.state==='À vérifier')counts.set(f.orderId,(counts.get(f.orderId)||0)+1);
   const list=d.orders.slice().sort((a,b)=>Number(a.state==='Clos')-Number(b.state==='Clos')||byDate(a,b));
   host.innerHTML=title('Recherches Europe','Mandats et pistes par client',iconBtn('new:orders','Nouveau mandat','plus','btn--primary'))+panel('Mandats',list.map(x=>`<a href="#/orders/${x.id}" class="pair"><span><strong>${esc(carTitle(x))}</strong><small>${esc(words(d.byId.get(x.clientId)?.name,nums(x.budget),x.color,counts.get(x.id)?counts.get(x.id)+' piste(s) à vérifier':''))}</small></span>${chip(x.state,x.state==='Clos'?'':'positive')}</a>`).join('')||no('Créez un premier mandat pour lancer une recherche.'));return
  }
  const customer=d.byId.get(o.clientId),q=carTitle(o);
  const hits=d.findings.filter(r=>r.orderId===id).sort(byDate);
  const match=d.cars.filter(v=>['published','reserved'].includes(v.status)&&EDP.match.matches(v,{make:o.make,model:o.model,yearFrom:+o.yearFrom,yearTo:+o.yearTo,priceMax:+o.budget}).ok);
  const search=(site,term)=>'https://www.google.com/search?q='+encodeURIComponent((site?'(site:'+site+') ':'("forum" OR "club") ("à vendre" OR "vendesi" OR "for sale" OR "zu verkaufen") ')+term);
  const term=[q,o.yearFrom&&o.yearTo?o.yearFrom+'..'+o.yearTo:o.yearFrom||o.yearTo].filter(Boolean).join(' ');
  host.innerHTML=`<div class="crumb">${sub('#/orders','Recherches Europe')} ${ico('next')} ${clientLink(customer)}</div>`+
   title(q,words(o.state,[o.yearFrom,o.yearTo].filter(Boolean).join(' – '),nums(o.budget),o.color),iconBtn('edit:orders:'+id,'Modifier','edit')+iconBtn('new:tasks:'+o.clientId,'Suivi','plus','btn--primary'))+
   `<div class="split"><div>${panel('Recherche par source',`<div class="entry"><p>Ouvrez une recherche ciblée sur les pages publiques de chaque source. Vérifiez le prix et la disponibilité auprès du vendeur.</p><div class="actions">${sources.map(([name,site])=>`<a class="btn btn--small" href="${esc(search(site,term))}" rel="noopener noreferrer" target="_blank">${name}</a>`).join('')}</div>
    <p class="meta">${o.watch&&!DEMO&&cfg.marketWatch?'Veille demandée · l’exécution dépend du serveur configuré.': 'Recherche manuelle. Veille automatique désactivée.'}</p>${note(o.notes)}</div>`)}
   ${panel('Pistes à vérifier',hits.map(x=>`<div class="entry"><div class="headrow"><strong>${esc(x.title)}</strong>${mini('edit:findings:'+x.id,'Modifier','edit')}</div><div class="meta">${esc(words(x.state,nice(x.date),nums(x.price)))}</div>${note(x.notes)}${safeUrl(x.url)?`<a target="_blank" rel="noopener noreferrer" class="local-link" href="${esc(safeUrl(x.url))}">Ouvrir l’annonce</a>`:''}</div>`).join('')||no('Aucune annonce enregistrée.'),mini('new:findings:'+id,'Piste','plus'))}</div>
    <div>${panel('Dans la collection',match.map(v=>`<a href="#/collection/${v.id}" class="pair"><span><strong>${esc(carTitle(v))}</strong><small>${esc(words(v.year,nums(v.price)))}</small></span>${ico('next')}</a>`).join('')||no('Aucune correspondance en stock.'))}
    ${panel('Contact',`<div class="entry">${clientLink(customer)}${D.numbers(customer,'task-numbers')}<p class="meta">${esc(customer?.email)}</p>${mini('new:activity:'+o.clientId,'Noter un échange','plus')}</div>`)}</div></div>`
 }
 G.register('orders',{render:(h,[id])=>order(h,id)});
 const sheet=$('#sheet');
 sheet.addEventListener('close',()=>{if(!sheet.open)sheet.replaceChildren()});
 R.dialog=(heading,body,actions,callback)=>{
  if(sheet.open)sheet.close();
  sheet.className='sheet';sheet.innerHTML=`<form id="crmForm" autocomplete="off"><header><h2 id="sheetTitle">${esc(heading)}</h2><button type="button" class="x" aria-label="Fermer">${ico('close')}</button></header><div class="sheetbody">${body}<p role="alert" class="formerror" hidden></p></div><footer>${actions}</footer></form>`;
  sheet.setAttribute('aria-labelledby','sheetTitle');
  $('.x',sheet).onclick=()=>sheet.close();
  const form=$('form',sheet);
  const send=async act=>{
    if(form.dataset.busy)return;
    const err=$('.formerror',form);err.hidden=true;
    form.dataset.busy='1';const btns=$$('button',form);btns.forEach(b=>b.disabled=true);
    try{const values=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,typeof v==='string'?v.trim():v]));await callback(values,act,form)}
    catch(e){err.hidden=false;err.textContent=e.message;err.scrollIntoView({block:'nearest'})}
    finally{delete form.dataset.busy;btns.forEach(b=>b.disabled=false)}
  };
  form.onsubmit=e=>{e.preventDefault();send(e.submitter?.value||'save')};
  $$('[data-nosubmit]',form).forEach(b=>b.onclick=()=>send(b.value));
  sheet.showModal();return form
 };
 const submit=(text,value='save',cls='btn--primary')=>`<button type="submit" class="btn ${cls}" value="${value}">${text}</button>`;
 R.submit=submit;

 const curr='min="0" step="0.01"';
 const names={clients:'Client',tasks:'Tâche',orders:'Mandat',activity:'Échange',owned:'Véhicule',findings:'Piste'};
 function edit(kind,id='',parent='',initial={}){
  const d=snapshot();if(!Object.hasOwn(names,kind))return;
  const old=d[kind].find(x=>x.id===id);
  if(id&&!old)return;
  if(!d.clients.length&&!['clients','tasks'].includes(kind))return edit('clients');
  const v=old||initial,ref=v.clientId||parent,need='required';
  const client=select('clientId','Client',ref,[['',kind==='tasks'?'Sans client':'Choisir…'],...d.clients.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(c=>[c.id,c.name])],kind==='tasks'?'':need);
  const date=(k,l,def,req='')=>input(k,l,v[k]??def,'date',req);
  let html='';
  if(kind==='clients'){
   html=D.form(v)
  }
  if(kind==='tasks')html=client+select('type','Action',v.type,['Appel','Offre','Visite','Atelier','Suivi','Autre'])+input('label','À faire *',v.label,'text',need,true)+date('date','Échéance *',day(),need)+input('time','Heure',v.time,'time')+area('notes','Notes',v.notes)+tick('done','Terminée',v.done);
  if(kind==='activity')html=client+date('date','Date *',day(),need)+select('type','Type',v.type,['Note','Demande','Appel','Visite','Offre','E-mail','Vente','Contrôle technique','Entretien'])+provider(v.provider)+input('model','Véhicule',v.model)+area('notes','Contenu *',v.notes,5);
  if(kind==='owned'){
   const cars=d.cars.slice().sort((a,b)=>carTitle(a).localeCompare(carTitle(b)));
   html=client+select('stockId','Reprendre une fiche du stock',v.stockId,[['','Saisie libre'],...cars.map(c=>[c.id,words(carTitle(c),c.year)])])+input('model','Marque et modèle *',v.model,'text',need)+input('year','Année',v.year,'number','min="1880" max="2099"')+select('kind','Origine',v.kind,['Achat chez nous','Véhicule du client','Reprise','Dépôt-vente'])+date('date','Date d’achat ou de reprise','')+input('price','Prix (€)',v.price,'number',curr)+input('km','Kilométrage',v.km,'number','min="0"')+input('plate','Immatriculation',v.plate)+input('vin','N° de châssis',v.vin)+V.form(v)+area('notes','Notes internes',v.notes)+tick('former','Ancien véhicule · arrêter les rappels',v.former)+P.editor()
  }
  if(kind==='orders')html=client+date('date','Mandat du',day(),need)+input('make','Marque *',v.make,'text',need+' maxlength="55"')+input('model','Modèle *',v.model,'text',need+' maxlength="90"')+input('yearFrom','Année min.',v.yearFrom,'number','min="1880" max="2099"')+input('yearTo','Année max.',v.yearTo,'number','min="1880" max="2099"')+input('budget','Budget max. (€)',v.budget,'number',curr)+input('color','Couleur',v.color)+select('state','Statut',v.state,['Ouvert','En discussion','Clos'])+area('notes','Critères complémentaires et notes internes',v.notes)+(cfg.marketWatch&&!DEMO?tick('watch','Demander la veille automatique sur les pages publiques. Seuls la marque, le modèle et les années sont transmis.',v.watch):'');
  if(kind==='findings')html=input('title','Intitulé *',v.title,'text',need,true)+input('url','Adresse de l’annonce (HTTPS)',v.url,'url','',true)+input('price','Prix demandé (€)',v.price,'number',curr)+date('date','Trouvée le',day(),need)+select('state','Statut',v.state,['À vérifier','Contacté','Proposée','Écartée'])+area('notes','Notes',v.notes);
  const head=(old?'Modifier · ':'Ajouter · ')+names[kind];
  const remove=old&&kind!=='clients'?'<button type="button" data-nosubmit class="btn btn--danger" value="delete">Supprimer</button>':'';
  let album;
  const more=kind==='clients'?submit('Enregistrer et ouvrir Banque','account',''):'';
  const form=R.dialog(head,`<div class="formgrid">${html}</div>`,remove+submit('Enregistrer')+more,async(data,action,f)=>{
    if(action==='delete'){
      if(!confirm('Supprimer cette entrée de la fiche ?'))return;
      if(kind==='tasks'&&v.leadId)await Efair().updateTask(v,true);else await S.change(kind,v,true);sheet.close();
      if(kind==='orders')location.hash='#/orders';else G.route();return
    }
    for(const el of $$('input[type=checkbox]',f))data[el.name]=el.checked;
    if(kind==='clients')D.validate(data,id,d.clients,f);
    for(const el of $$('[required]',f))if(!el.disabled&&!data[el.name])throw Error('Complétez les champs obligatoires.');
    if(kind==='clients'&&data.follow&&(!v.follow||cleanMail(data.email)!==cleanMail(v.email)))data.followSince=day();
    if(kind==='clients'&&!data.follow)data.followSince='';
    if(kind==='activity'&&data.provider&&data.date>day())throw Error('Une intervention réalisée ne peut pas être dans le futur.');
    if(kind==='activity'&&!data.notes)throw Error('Renseignez le contenu de la note.');
    if(kind==='tasks'&&v.leadId)data.clientId=v.clientId||'';
    if(kind==='tasks')data.finished=data.done?(v.finished||day()):'';
    if(kind==='orders'){
      if(data.yearFrom&&data.yearTo&&Number(data.yearFrom)>Number(data.yearTo))throw Error('Vérifiez les années.');
      if(data.state==='Clos'||!cfg.marketWatch)data.watch=false;
    }
    if(kind==='findings'){
      if(data.url&&!safeUrl(data.url))throw Error('Adresse HTTPS attendue.');
      data.orderId=v.orderId||parent
    }
    if(kind==='owned'){V.validate(data);data.album=await album.commit()}
    const next=kind==='tasks'&&v.leadId?await Efair().updateTask({...v,...data}):kind==='clients'&&initial.fromFair?await Efair().create(initial.fromFair,data):await S.change(kind,{...v,...data});sheet.close();report('Enregistré.');
    if(kind==='clients'&&action==='account'){
      if(location.hash!==route(next.id))history.pushState(null,'',route(next.id));
      G.route();$('#quick-section').value='clients';return EDP.accounts.open(next)
    }
    const target=kind==='clients'?route(next.id):kind==='owned'&&G.current==='editor'?route(next.clientId):kind==='orders'?'#/orders/'+next.id:'';
    if(target&&location.hash!==target)location.hash=target;else G.route()
  });
  if(kind==='clients')D.bind(form);
  if(kind==='owned'){
   V.bind(form);album=P.bind(form,v);
   form.elements.kind.onchange=()=>{
    if(form.elements.kind.value==='Dépôt-vente'&&!form.elements.depotOn.checked)form.elements.depotOn.click()
   }
  }
  const pick=$('select[name=stockId]',form);
  if(pick)pick.onchange=()=>{
   const car=d.byCar.get(pick.value);if(!car)return;
   for(const [k,value] of Object.entries({model:carTitle(car),year:car.year,km:car.mileageKm,price:car.priceOnRequest?'':car.price}))form.elements[k].value=value??''
  }
 }
 async function finish(kind,id){
   const d=snapshot();
   if(kind==='task'){
     const x=d.tasks.find(t=>t.id===id);
     const lead=x.leadId&&d.activity.find(a=>a.id===x.leadId);
     await S.changeMany([['tasks',{...x,done:!x.done,finished:x.done?'':day()}],...(lead?[['activity',{...lead,callback:x.done?x.date:''}]]:[])]);G.route();return
   }
   const v=d.owned.find(x=>x.id===id),type=V.label(kind);
   if(!v||!V.active(v,kind))return;
   if(['depot','storage','winter'].includes(kind)){
    R.dialog('Sortie · '+v.model,`<div class="formgrid">${input('date','Sortie effective',day(),'date','required max="'+day()+'"')}${area('notes','Restitution · '+type)}</div>`,submit('Confirmer la sortie'),async data=>{
      if(data.date<v[kind+'From']||data.date>day())throw Error('Vérifiez la date de sortie.');
      await S.changeMany([['activity',{date:data.date,type:'Sortie · '+type,clientId:v.clientId,model:v.model,notes:words(V.detail(v,kind),data.notes)}],['owned',{...v,[kind+'On']:false,[kind]:'',[kind+'From']:''}]]);
      sheet.close();G.route()
    });return
   }
   R.dialog(type+' · '+v.model,`<div class="formgrid">${input('date','Effectué le',day(),'date','required')}${provider()}${input('next','Prochaine échéance','','date')}${area('notes','Compte rendu')}</div><p class="meta">Une échéance vide supprime le rappel. L’intervention reste dans l’historique.</p>`,submit('Confirmer'),async data=>{
    if(data.date>day())throw Error('Date future impossible.');
    if(data.next&&data.next<=data.date)throw Error('La prochaine échéance doit être ultérieure.');
    await S.changeMany([['activity',{date:data.date,provider:data.provider,type,clientId:v.clientId,model:v.model,notes:words(data.notes||'Effectué',V.detail(v,kind))}],['owned',{...v,[kind]:data.next,[kind+'On']:!!data.next}]]);sheet.close();G.route()
   })
 }
 R.fromLead=lead=>edit('clients','','',{name:lead.name,mobile:lead.mobile,email:lead.email,origin:lead.event,fromFair:lead.id});
 R.act=async command=>{
   const [action,a,b]=command.split(':'),d=snapshot();
   if(action==='new')edit(a,'',b);
   if(action==='quick')Efair().quick();
   if(action==='lead')Efair().open(a);
   if(action==='sale'){
    if(G.dirty)return report('Enregistrez la fiche véhicule avant de la relier à un acheteur.','error');
    const v=d.byCar.get(a);
    if(!v||v.status!=='sold')return;
    if(!d.clients.length){report('Ajoutez d’abord le client dans Clients, puis revenez sur la voiture.','error');return}
    const existing=d.owned.find(r=>r.stockId===a&&!r.former&&r.kind==='Achat chez nous');
    if(existing)return edit('owned',existing.id);
    edit('owned','','',{stockId:a,model:carTitle(v),year:v.year||'',kind:'Achat chez nous',date:(v.soldAt||day()).slice(0,10),price:v.priceOnRequest?'':v.price,km:v.mileageKm??''});
   }
   if(action==='edit'&&a==='activity'&&d.activity.find(x=>x.id===b)?.fair)return Efair().open(b);
   if(action==='edit')edit(a,b);
   if(action==='bank')await EDP.accounts.open(d.byId.get(a));
   if(action==='album')P.open(d.owned.find(v=>v.id===a),Number(b)||0);
   if(action==='finish')await finish(a,b);
   if(action==='inbox')location.hash='#/inbox/'+a;
   if(action==='mail')EDP.letters.follow(d.byId.get(a));
   if(action==='dealer'){const v=d.owned.find(x=>x.id===a);EDP.letters.dealer(v,d.byId.get(v.clientId))}
   const req=d.requests.find(x=>x.id===a);
   if(req){
     if(action==='link'){
       R.dialog('Associer la demande',select('customer','Fiche client',req.customer?.id||'',[['','Aucune association'],...d.clients.map(c=>[c.id,words(c.name,c.city,c.email)])]),submit('Enregistrer'),async values=>{
        const update=req.request==='Visite'?S.updateVisit:S.updateMandate;
        update(a,{clientId:values.customer});await S.flush();sheet.close();G.route()
       });
     }
     if(action==='import')edit('clients','','',{...defclient,name:req.name,email:req.email,phone:req.phone});
     if(action==='convert'){const known=d.orders.find(x=>x.requestId===a);if(known){location.hash='#/orders/'+known.id;return}const v=S.mandates().find(m=>m.id===a);edit('orders','',req.customer.id,{make:v.make,model:v.model,yearFrom:v.yearFrom,yearTo:v.yearTo,budget:v.budget,notes:v.message,requestId:a})}
     if(action==='handled'){if(req.request==='Visite')S.updateVisit(a,{status:'confirmed'});else S.updateMandate(a,{status:'progress'});await S.flush();G.route()}
   }
 };
 document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(!b)return;e.preventDefault();R.act(b.dataset.do).catch(err=>report(err.message,'error'))});
})(window.EDP);
