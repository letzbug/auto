(function(E){
'use strict';
const F=E.fair={},R=E.crm,G=E.garage,S=E.store,D=E.directory,M=E.media;
const {input,area,select,mini,chip,words,panel,title,submit,dialog}=R;
let eventName='',filter='',term='',hotOnly=false,owner='',syncing=false;
const notes=()=>S.getCRM().activity.filter(x=>x.fair);
const name=x=>x.name||x.mobile||x.email||'Note sans nom';
const priority=['À suivre','Intéressé','Chaud'];
const level=x=>chip(x.priority,x.priority==='Chaud'?'late':x.priority==='Intéressé'?'today':'');
const desc=x=>words(x.interest,x.model,x.budget&&R.nums(x.budget),x.notes);
const stamp=x=>words(x.event,nice(x.date),x.clock);
const searchText=x=>words(name(x),x.email,x.mobile,desc(x),stamp(x),x.priority);
const phone=s=>D.dial(s).replace(/^\+352/,'');
const match=x=>S.getCRM().clients.filter(c=>D.emailList(c).includes((x.email||'').toLowerCase())||phone(x.mobile)&&[c.phone,c.mobile,c.workPhone].some(t=>phone(t)===phone(x.mobile)));
F.search=(d,q,res)=>{
 for(const x of d.activity)if(x.fair&&matches(searchText(x),q))res.push({name:name(x),text:words(stamp(x),desc(x)),type:'Salon',phones:D.numbers(x),priority:1,href:'#/salon/'+x.id})
};
F.dashboard=d=>{queueMicrotask(()=>status());
 const pending=d.owned.filter(v=>E.services.pending(v)),leads=d.activity.filter(x=>x.fair&&!x.clientId&&!x.closed);
 return `<nav class="brief53">${R.sub('#/depot','Dépôt · '+E.services.rows(d).length)}${R.sub('#/salon','Salon · '+leads.length+' à traiter')}${pending.length?`<details><summary>Services à vérifier · ${pending.length}</summary>${pending.map(v=>mini('edit:owned:'+v.id,words(v.model,d.byId.get(v.clientId)?.name,E.services.pending(v)))).join('')}</details>`:''}<span data-waiting></span></nav>`
};
F.updateTask=async(t,remove=false)=>{
 const lead=notes().find(x=>x.id===t.leadId);
 const changes=[['tasks',t,remove]];
 if(lead)changes.push(['activity',{...lead,callback:remove||t.done?'':t.date}]);
 return (await S.changeMany(changes))[0]
};
function tasks(x){
 const old=S.getCRM().tasks.find(t=>t.leadId===x.id&&!t.done);
 if(!x.callback)return old?[['tasks',old,true]]:[];
 return [['tasks',{...old,id:old?.id||uid(),leadId:x.id,clientId:x.clientId||'',label:'Rappeler · '+words(name(x),x.model),date:x.callback,type:'Appel',notes:words(x.event,x.interest),done:false}]]
}
async function link(x,id,c){
 if(!x)throw Error('Note introuvable.');
 const changes=c?[['clients',c]]:[];
 changes.push(['activity',{...x,clientId:id}]);
 for(const t of S.getCRM().tasks.filter(t=>t.leadId===x.id))changes.push(['tasks',{...t,clientId:id}]);
 return (await S.changeMany(changes))[0]
}
F.create=async(id,data)=>{
 const x=notes().find(a=>a.id===id);
 if(!x||x.clientId)throw Error('Note déjà associée ou introuvable.');
 const cid=uid();return link(x,cid,{...data,id:cid})
};
F.open=id=>{
 const x=notes().find(a=>a.id===id);if(!x)return;
 const candidates=match(x),clients=S.getCRM().clients.sort((a,b)=>a.name.localeCompare(b.name));
 const body=`<div class="lead53">${level(x)}<p>${esc(stamp(x))}</p>${D.numbers(x)}${x.email?`<a class="local-link" href="mailto:${encodeURIComponent(x.email)}">${esc(x.email)}</a>`:''}
 <strong>${esc(words(x.interest,x.model,x.budget&&R.nums(x.budget)))}</strong><p class="notetext">${esc(x.notes)}</p>
 ${x.picture?`<img data-media="${esc(x.picture)}" alt="Photo de la note">`:''}
 ${x.clientId?R.clientLink(clients.find(c=>c.id===x.clientId)):`${candidates.length?'<strong>Coordonnées déjà connues · vérifier avant association</strong>':''}${select('customer','Associer à un client',candidates.length===1?candidates[0].id:'',[['','Choisir…'],...clients.map(c=>[c.id,words(c.name,c.mobile||c.email)])])}`}
 </div>`;
 const b=(t,k)=>submit(t,k,'');
 const f=dialog(name(x),body,b('Modifier','edit')+b(x.closed?'Rouvrir':'Classer','close')+(x.clientId?'':b('Créer une fiche','create')+submit('Associer','link')),async(data,a)=>{
  if(a==='edit')return F.quick(x);
  if(a==='create')return R.fromLead(x);
  if(a==='close')await S.change('activity',{...x,closed:!x.closed});
  else if(a==='link'){
   if(!data.customer)throw Error('Choisissez une fiche.');
   await link(x,data.customer)
  }else return;
  $('#sheet').close();if(a==='link')location.hash='#/clients/'+data.customer;else refresh()
 });
 M.hydrate(f)
};
function refresh(){
 if(G.current==='salon'&&location.hash!=='#/salon')history.replaceState(null,'','#/salon');
 G.route();status()
}
function dictate(f){
 const b=$('[data-dictate]',f),field=f.elements.notes,msg=$('[data-speech]',f);
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 let rec;
 b.onclick=()=>{
  field.focus();
  if(!Speech||!navigator.onLine){msg.textContent='Utilisez le micro du clavier de votre téléphone pour dicter.';return}
  if(rec){rec.stop();return}
  if(!confirm('La dictée peut transmettre votre voix au service vocal du navigateur. Continuer ?'))return;
  try{
   rec=new Speech();rec.lang='fr-FR';
   rec.onresult=e=>field.value=(field.value+' '+e.results[0][0].transcript).trim();
   rec.onerror=()=>msg.textContent='Dictée indisponible. Utilisez le micro du clavier.';
   rec.onend=()=>{rec=null;b.textContent='Dicter'};
   rec.start();b.textContent='Arrêter'
  }catch{rec=null;msg.textContent='Utilisez le micro du clavier.'}
 };
 $('#sheet').addEventListener('close',()=>{if(!f.isConnected||!$('#sheet').open)rec?.abort()},{once:true})
}
F.quick=(x={})=>{
 let pendingPhoto=null;
 const body=`<div class="formgrid quick53">
 ${area('notes','Note rapide',x.notes,2)}
 <div class="full actions"><button type="button" class="btn btn--small" data-dictate>Dicter</button><button type="button" class="btn btn--small" data-photo>${ico('camera')} Photo</button>
 <input hidden type="file" accept="image/jpeg,image/png,image/webp"><span class="meta" data-speech></span></div>
 <div class="full quick-preview" hidden></div>
 ${input('name','Nom',x.name)}${input('mobile','GSM',x.mobile,'tel')}
 <div class="full" data-match hidden></div>
 ${select('interest','Intérêt',x.interest,['','Achat','Vente','Recherche','Service'])}${input('model','Véhicule',x.model)}
 ${select('priority','Priorité',x.priority||'À suivre',priority)}${input('callback','Rappeler le',x.callback,'date')}
 ${input('event','Salon / événement',x.event||eventName,'text','placeholder="Ex. Rétromobile Paris"',true)}
 ${input('email','E-mail',x.email,'email')}${input('budget','Budget (€)',x.budget,'number','min="0"')}
 </div><p class="meta">Une note seule suffit. La date et l’heure sont ajoutées automatiquement.</p>`;
 const f=dialog(x.id?'Modifier la note':'Note rapide',body,submit('Enregistrer','save',x.id?'btn--primary':'')+(x.id?'':submit('Enregistrer & suivant','again')),async(data,a)=>{
  if(![data.notes,data.name,data.mobile,data.email,data.model,pendingPhoto,x.picture].some(Boolean))throw Error('Ajoutez une note, une photo ou un contact.');
  if(data.mobile&&!D.dial(data.mobile))throw Error('Vérifiez le GSM.');
  if(x.id&&offline())throw Error('Hors ligne. Créez une nouvelle note ou reconnectez-vous pour modifier.');
  const now=new Date(),item={id:uid(),date:day(),clock:now.toLocaleTimeString('fr-LU',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Luxembourg'}),createdAt:now.toISOString(),type:'Salon',fair:true,...x,...data,event:data.event||'Sans salon'};
  eventName=data.event;try{sessionStorage.setItem('edp-active-show',eventName)}catch{}
  const photo=await pendingPhoto;
  const saved=await save(item,photo);
  $('#sheet').close();filter='';term='';hotOnly=false;refresh();
  E.util.toast(saved?'Note enregistrée.':'Note en attente sur cet appareil.','success');
  if(a==='again')F.quick()
 });
 f.closest('dialog').classList.add('fair-sheet');
 const file=$('input[type=file]',f),preview=$('.quick-preview',f);
 if(x.picture){preview.hidden=false;preview.innerHTML=`<img data-media="${esc(x.picture)}" alt="Photo">`;M.hydrate(preview)}
 $('[data-photo]',f).onclick=()=>file.click();
 file.onchange=()=>{
  const img=file.files[0];if(!img)return;
  preview.hidden=false;preview.textContent='Préparation…';
  pendingPhoto=M.prepareImage(img).then(p=>{
   const url=URL.createObjectURL(p.thumb);preview.innerHTML=`<img src="${url}" alt="Photo">`;$('img',preview).onload=()=>URL.revokeObjectURL(url);
   return p.web
  }).catch(()=>{preview.textContent='Image non lisible. Choisissez un JPEG, PNG ou WebP de moins de 25 Mo.';return false})
 };
 const check=()=>{
  const list=match({mobile:f.elements.mobile.value,email:f.elements.email.value});
  const el=$('[data-match]',f);el.hidden=!list.length;el.textContent='Fiche existante · '+list.map(c=>c.name).join(', ')
 };
 f.elements.mobile.oninput=f.elements.email.oninput=check;dictate(f);f.elements.notes.focus()
};
G.register('salon',{render(host,[id]){
 const all=notes().sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 const events=[...new Set(all.map(x=>x.event))];
 host.innerHTML=title('Mode salon','Contacts et notes de terrain',mini('quick','Note rapide','edit'))+
 `<div class="fair-bar"><span data-waiting></span><button type="button" class="local-link" data-retry>Synchroniser</button></div>
 <div class="tools">${select('show','Événement',filter,[['','Tous les salons'],...events])}<input type="search" class="input" placeholder="Nom, véhicule, note…" value="${esc(term)}" aria-label="Rechercher une note"></div><div data-leads></div>`;
 const draw=()=>{
  const base=all.filter(x=>!filter||x.event===filter),hot=base.filter(x=>x.priority==='Chaud'&&!x.closed);
  const list=(hotOnly?hot:base).filter(x=>matches(searchText(x),term)).sort((a,b)=>Number(!!a.closed)-Number(!!b.closed)||priority.indexOf(b.priority)-priority.indexOf(a.priority));
  const stats=[[base.length,'Contacts'],[hot.length,'Chauds à suivre'],[base.filter(x=>x.interest==='Recherche').length,'Recherches'],[base.filter(x=>x.interest==='Vente').length,'Ventes']];
  $('[data-leads]',host).innerHTML=`<div class="stats">${stats.map(([n,t],i)=>`<div class="stat ${i===1?'urgent':''}"><strong>${n}</strong>${t}</div>`).join('')}</div>`+
   panel('Notes · '+list.length,list.map(x=>`<article class="entry"><div class="headrow"><button class="tasklink" data-do="lead:${esc(x.id)}">${esc(name(x))}</button>${level(x)}</div>
   <div class="meta">${esc(stamp(x))}</div>${D.numbers(x,'task-numbers')}
   <p class="notetext">${esc(desc(x))}</p><div class="actions">${mini('lead:'+x.id,'Ouvrir','edit')}${x.closed?chip('Classée'):''}${x.clientId?R.sub('#/clients/'+x.clientId,'Fiche client'):match(x).length?chip('Contact reconnu','positive'):''}${x.picture?ico('camera'):''}</div></article>`).join('')||R.no('Aucune note pour cette sélection.'),`<button class="local-link" data-hot>${hotOnly?'Tout voir':'Chauds à suivre'}</button>`);
  $('[data-hot]',host).onclick=()=>{hotOnly=!hotOnly;draw()}
 };
 $('[name=show]',host).onchange=e=>{filter=e.target.value;eventName=filter;draw()};
 $('input[type=search]',host).oninput=e=>{term=e.target.value;draw()};
 $('[data-retry]',host).onclick=()=>sync(true);
 draw();status();if(id){history.replaceState(null,'','#/salon');F.open(id)}
}});
// Only unsent, new live notes are queued. Contents are encrypted with an
// installation-local non-exportable key. Normal CRM data stays off disk.
let database,secret;
const offline=()=>!DEMO&&(!navigator.onLine||E.cloud.broken);
async function queue(){
 if(!owner)throw Error('Session indisponible.');
 if(!database)database=await new Promise((ok,no)=>{
  const req=indexedDB.open('edp-fair-53',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('queue');
  req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)
 });
}
async function run(fn){
 await queue();
 return new Promise((ok,no)=>{
  const tx=database.transaction('queue','readwrite'),req=fn(tx.objectStore('queue'));
  tx.oncomplete=()=>ok(req.result);tx.onabort=()=>no(tx.error)
 })
}
const keys=async()=>!owner?[]:(await run(s=>s.getAllKeys())).filter(k=>k.startsWith(owner+'/'));
async function localKey(){
 if(secret)return secret;
 secret=await run(s=>s.get(owner));
 if(!secret){
  const created=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  try{await run(s=>s.add(created,owner))}catch{}
  secret=await run(s=>s.get(owner));if(!secret)throw Error('Stockage local indisponible.')
 }
 return secret
}
async function seal(data){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 return {iv,cipher:await crypto.subtle.encrypt({name:'AES-GCM',iv},await localKey(),data)}
}
async function unpack(p){return crypto.subtle.decrypt({name:'AES-GCM',iv:p.iv},await localKey(),p.cipher)}
async function status(msg=''){
 let count=0;try{count=(await keys()).length}catch{msg='Stockage hors ligne indisponible.'}
 $$('[data-waiting]').forEach(el=>el.textContent=words(DEMO?'Démo locale':navigator.onLine?'En ligne':'Hors ligne',count?count+' en attente':'',msg));
 $$('[data-retry]').forEach(el=>el.hidden=DEMO||!count)
}
async function push(item,photo){
 if(notes().some(x=>x.id===item.id)&&!item.editing)return;
 const x={...item};delete x.editing;
 if(photo)x.picture=await M.put(photo);
 await S.changeMany([['activity',x],...tasks(x)])
}
async function save(item,photo){
 if(photo===false)throw Error('Sélectionnez une image valide.');
 if(DEMO||notes().some(x=>x.id===item.id)){await push({...item,editing:true},photo);return true}
 if(!offline())try{await push(item,photo);return true}catch{}
 try{
  const packed={doc:await seal(new TextEncoder().encode(JSON.stringify(item))),pic:photo?await seal(await photo.arrayBuffer()):null,mime:photo?.type};
  await run(s=>s.put(packed,owner+'/'+item.id));await status();return false
 }catch{throw Error('Sauvegarde impossible. Gardez cette fenêtre ouverte et réessayez après reconnexion.')}
}
async function sync(manual=false){
 if(DEMO||syncing||!owner)return;
 if(offline())return status(E.cloud.broken?'Rechargez et reconnectez-vous.':'Reconnexion nécessaire.');
 if($('dialog[open]')||G.dirty)return status('Fermez la saisie pour synchroniser.');
 syncing=true;let changed=false,msg='';
 try{
  for(const key of await keys()){
   const p=await run(s=>s.get(key));if(!p)continue;
   const item=JSON.parse(new TextDecoder().decode(await unpack(p.doc)));
   await push(item,p.pic?new Blob([await unpack(p.pic)],{type:p.mime}):null);
   await run(s=>s.delete(key));changed=true
  }
  if(manual)msg='Synchronisé.'
 }catch{msg='En attente · vérifiez la connexion et reconnectez-vous.'}
 finally{syncing=false;if(changed&&!$('dialog[open]')&&['cockpit','salon'].includes(G.current))G.route();status(msg)}
}
F.start=async()=>{
 try{eventName=sessionStorage.getItem('edp-active-show')||''}catch{}
 if(DEMO){
   const state=S.getCRM();
   const defaults=R.seed().owned;
   const upgrades=state.owned.filter(v=>!v.modified&&v.ctOn==null&&defaults.some(d=>d.id===v.id&&d.model===v.model&&d.clientId===v.clientId)&&state.clients.some(c=>c.id===v.clientId&&c.email==='demo'+(+v.clientId.slice(1)+1)+'@example.com'));
   if(upgrades.length)await S.changeMany(upgrades.map(v=>['owned',{...defaults.find(d=>d.id===v.id),...v}]))
 }
 if(!DEMO){
  owner=(await db.auth.getSession()).data.session?.user?.id||'';
  window.addEventListener('online',()=>sync());
  window.addEventListener('offline',()=>status());
  setInterval(()=>{if(!document.hidden&&!$('dialog[open]')&&!G.dirty)sync()},60000);
  await sync()
 }
 status()
};
})(window.EDP);
