/* Garage startup and global search. All live routes wait for Auth and staff membership. */
(async function(EDP){
 'use strict';
 const G=EDP.garage,S=EDP.store,U=EDP.util;
 const app=$('[data-app]'),gate=$('[data-gate]'),bar=$('#omni'),hits=$('#hits');
 EDP.i18n.init();EDP.chrome.scene($('[data-gate-scene]'),{slot:'garage',root:'../'});
 const menu=[
  ['cockpit','Aujourd’hui','home'],['salon','Mode salon','edit'],['depot','Dépôt','car'],['clients','Clients','people'],['agenda','Agenda','calendar'],['orders','Recherches Europe','globe'],
  ['inbox','Demandes','mail','requests'],['collection','Collection','car'],['studio','Studio photo','camera'],['display','Exposition','tv'],
  ['chiffres','Statistiques','file'],['radar','Market Radar','search','radar'],['demandes','Suivi & alertes','check'],['evenements','Événements','calendar'],['partenaires','Partenaires','people'],['journal','Journal','file']
 ];
 G.labels=Object.fromEntries(menu);
 const quick=$('#quick-section');
 quick.innerHTML=menu.map(([key,label])=>`<option value="${key}">${label}</option>`).join('')+'<option value="site">Voir le showroom</option>';
 quick.onchange=()=>{if(quick.value==='site'){quick.value=G.current==='editor'?'collection':G.current;window.open('../index.html','_blank','noopener')}else location.hash='#/'+quick.value};
 const compact=()=>bar.placeholder=innerWidth<600?'Client, auto, note…':'Nom, téléphone, voiture, mot dans une note…';
 compact();window.addEventListener('resize',compact);
 $('.side__nav').innerHTML=menu.map(([key,label,icon,badge])=>`<a href="#/${key}" data-route="${key}">${ico(icon)}<span>${label}</span>${badge?`<span class="side__badge" data-badge="${badge}" hidden></span>`:''}</a>`).join('');
 $('#omni-icon').innerHTML=ico('search');$('#reload').innerHTML=ico('refresh');$('#exit').innerHTML=ico('lock');
 $('#exit').hidden=DEMO;
 const clear=()=>{hits.hidden=true;hits.replaceChildren();bar.value=''};
 let active=false,armed=false,last=Date.now();
 function search(){
   if(!active)return;
   const q=bar.value.trim();if(!q)return clear();
   const rs=EDP.crm.lookup(q);
   hits.hidden=false;hits.innerHTML=`<div class="hitcount">${rs.length} résultat${rs.length===1?'':'s'}${EDP.services.query(q)?' · Dépôt actuel':''}</div>`+rs.map(r=>`<div class="omni-result"><a class="open-hit" href="${esc(r.href)}"><div><strong>${esc(r.name)}</strong><small>${esc(r.text)}</small></div><b>${esc(r.type)}</b></a>${r.phones||''}</div>`).join('');
 }
 bar.oninput=search;bar.onfocus=search;
 hits.onclick=e=>{const a=e.target.closest('.open-hit');if(a){e.preventDefault();location.hash=a.hash;clear();bar.blur()}};
 document.addEventListener('keydown',e=>{
   if(!active||$('dialog[open]'))return;
   if(e.key==='/'&&!e.target.matches('input,textarea,select')){e.preventDefault();bar.focus()}
   if(e.key==='Escape'){clear();bar.blur()}
   if(document.activeElement===bar&&['Enter','ArrowDown'].includes(e.key)){let a=$('a',hits);if(a){e.preventDefault();if(e.key==='Enter')a.click();else a.focus()}}
 });
 document.addEventListener('click',e=>{if(!e.target.closest('.workbar'))clear()});
 const reroute=()=>{if(!active)return;clear();if($('#sheet').open)$('#sheet').close();G.route();quick.value=G.current==='editor'?'collection':G.current};
 window.addEventListener('hashchange',reroute);
 document.addEventListener('edp:lang',()=>{if(active)G.rerender()});
 S.on(({remote,reason})=>{if(!active)return;if(remote||reason==='reset'){
   if(G.dirty||$('dialog[open]')||['display','studio','editor'].includes(G.current)){G.badges();return}G.rerender()
 }});
 window.addEventListener('beforeunload',e=>{if(G.dirty){e.preventDefault();e.returnValue=''}});
 async function start(){
   await S.init(true);await EDP.fair.start();active=true;gate.hidden=true;app.hidden=false;
   if(DEMO){
    $('#sync').innerHTML='<b>Démo locale</b><span> · Données fictives uniquement</span>';
    $('.side__foot').insertAdjacentHTML('beforeend','<button id="restart">Réinitialiser la démo</button>');
    $('#restart').onclick=async()=>{if(confirm('Effacer uniquement les données de démonstration de ce navigateur et rétablir les exemples ?')){await S.reset();location.hash='#/cockpit';G.route()}}
   }
   reroute()
 }
 $('#reload').onclick=async()=>{
  if(G.dirty&&!confirm('Quitter la fiche sans enregistrer ?'))return;
  if(EDP.cloud.broken||DEMO){G.dirty=false;location.reload();return}
  try{G.dirty=false;await S.refresh();G.route();U.toast('Données actualisées.','success')}catch(e){U.toast(e.message,'error')}
 };
 $('#exit').onclick=async()=>{if(G.dirty&&!confirm('Quitter la fiche sans enregistrer ?'))return;await S.flush().catch(()=>{});G.dirty=false;await EDP.cloud.logout()};
 if(DEMO){await start();return}
 $('.gate__card').innerHTML=`<img src="../assets/marque.svg" alt="" width="50"><h1 class="gate__title">Central Garage</h1><p>Accès réservé à l’équipe d’Eau de Pétrole.</p>
 <form id="login"><label class="control">Adresse e-mail<input name="email" type="email" required autocomplete="username"></label>
 <label class="control">Mot de passe<input name="password" type="password" required autocomplete="current-password"></label>
 <p role="alert" id="login-error"></p><button class="btn btn--primary">Se connecter</button></form>`;
 try{connect()}catch(err){$('#login-error').textContent=err.message;$('#login button').disabled=true;return}
 $('#login').onsubmit=async e=>{
   e.preventDefault();const f=e.target;$('#login button').disabled=true;
   try{await EDP.cloud.signin(f.elements.email.value,f.elements.password.value);last=Date.now();await start()}
   catch(err){$('#login-error').textContent='Connexion refusée. Vérifiez le compte, les droits et la connexion.'}
   finally{f.elements.password.value='';$('#login button').disabled=false}
 };
 function lock(){if(!active||armed)return;armed=true;active=false;document.body.replaceChildren();db.auth.signOut({scope:'local'}).catch(()=>{});location.reload()}
 const check=()=>{if(Date.now()-last>30*60*1000)lock()};
 for(const event of ['pointerdown','keydown','input','wheel'])document.addEventListener(event,()=>{check();last=Date.now()},{passive:true});
 setInterval(check,15000);document.addEventListener('visibilitychange',check);
 window.addEventListener('pageshow',e=>{if(e.persisted)lock()});
 db.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'&&active){active=false;document.body.replaceChildren();location.reload()}});
})(window.EDP).catch(err=>{document.body.innerHTML='<main style="padding:3rem"><h1>Central Garage</h1><p>Ouverture impossible.</p><p>'+esc(err.message)+'</p></main>'});
