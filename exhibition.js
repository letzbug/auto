/* Only explicit, display-ready fields leave the Garage. No CRM data or signed URLs. */
(function(EDP){
 'use strict';
 const X=EDP.expo={selection:null};
 const origins={'Italie':'alfa romeo|fiat|lancia|maserati|ferrari|autobianchi|lamborghini|de tomaso','Royaume-Uni':'mini|bentley|jaguar|lotus|land rover|mg|triumph|austin healey|austin|morris|aston martin|rolls royce','Allemagne':'bmw|opel|volkswagen|mercedes benz|porsche|audi','France':'peugeot|renault|citroen|alpine|bugatti','Suède':'saab|volvo','États-Unis':'ford|chevrolet|cadillac|dodge','Japon':'honda|toyota|nissan|mazda|datsun'};
 X.country=v=>v.country||Object.keys(origins).find(k=>origins[k].split('|').includes(fold(v.make)))||'Autre';
 const photoReady=v=>v.photos?.length&&!v.photos[0].placeholder;
 const inline=async ref=>{
   if(Object.hasOwn(STOCK,ref))return STOCK[ref];
   const u=await EDP.media.url(ref);
   if(!u)throw Error('Image non disponible. Remplacez la photo puis recommencez.');
   if(asPhoto(u))return u;
   if(!u.startsWith('blob:')&&!/^https:\/\/static\.wixstatic\.com\//.test(u))throw Error('Photo non locale. Importez la photo dans le Garage.');
   const r=await fetch(u);if(!r.ok)throw Error('Image manquante.');
   const blob=await r.blob();const data=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(blob)});
   if(!asPhoto(data))throw Error('Format d’image non pris en charge.');
   return data
 };
 X.build=async(list,label='Sélection du showroom',seconds=12)=>{
   if(!list.length)throw Error('Sélectionnez au moins une voiture avec photo.');
   const cars=[];
   for(const v of list){
     if(!photoReady(v))throw Error('Photo manquante pour '+v.make+' '+v.model);
     const url=safeUrl(v.listing)||(!DEMO&&['published','reserved','sold'].includes(v.status)?safeUrl(new URL('../voiture.html?id='+encodeURIComponent(v.slug),location.href).href):'');
     const c={name:[v.make,v.model].join(' ').trim(),subtitle:(v.tagline||'').slice(0,125),year:String(v.year||''),km:v.mileageKm!=null?EDP.util.fmtKm(v.mileageKm):'',price:v.status==='sold'?'Vendu':v.price&&!v.priceOnRequest?EDP.util.fmtPrice(v.price):'Sur demande',power:String(v.power||'').slice(0,55),engine:String(v.engine||'').slice(0,78),gearbox:({manual:'Manuelle',auto:'Automatique',semi:'Semi-automatique'})[v.transmission]||v.transmission||'',fuel:v.fuel||'',qr:qrData(url),images:[],cutouts:[]};
     for(const p of v.photos.filter(p=>!p.placeholder).slice(0,3)){
       c.images.push(await inline(p.src));c.cutouts.push(!!p.cutout)
     }
     cars.push(c)
   }
   return {format:'EDP-1',label:String(label||'Exposition').slice(0,70),seconds:Number(seconds)||12,cars}
 };
 X.open=pack=>{
   const full=document.createElement('dialog');full.className='screen-dialog';document.body.appendChild(full);
   const target=full.attachShadow?document.createElement('div'):null;full.appendChild(target);const root=target.attachShadow({mode:'open'});
   full.showModal();const close=()=>full.close();
   const dispose=playShowroom(root,pack,BRAND,close);
   full.onclose=()=>{dispose();full.remove()}
 };
 X.preview=async list=>{try{X.open(await X.build(list))}catch(e){EDP.util.toast(e.message,'error')}};
 async function publish(pack){
  if(DEMO||!EDP.cloud.staff)throw Error('Connexion au Garage requise.');
  const file=new Blob([JSON.stringify(pack)],{type:'application/json'});
  if(file.size>48000000)throw Error('Sélection supérieure à 48 Mo. Réduisez-la ou utilisez le mode USB.');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))).map(n=>n.toString(16).padStart(2,'0')).join(''),key=uid()+'.json';
  must(await db.storage.from('edp-display').upload(key,file,{contentType:'application/json'}));
  must(await db.from('edp_screen').upsert({id:'main',filename:key,sha256:hash,stamp:new Date().toISOString()}))
 }
 EDP.garage.register('display',{render(host){
   const {title,panel,select,input,words,carTitle,no}=EDP.crm;
   const S=EDP.store,M=EDP.media,cars=S.vehicles().filter(v=>v.status!=='archived'&&photoReady(v)).sort((a,b)=>carTitle(a).localeCompare(carTitle(b)));
   const byId=id=>cars.find(v=>v.id===id);
   let lists=S.getCRM().lists,listId='';
   const demoIds=['v_real_3','porsche-te','peugeot-404'];
   const preferred=X.selection|| (DEMO?demoIds:cars.filter(v=>v.status==='published').slice(0,3).map(v=>v.id));
   X.selection=null;
   let selected=preferred.filter(byId);
   const missed=preferred.length-selected.length;
   host.innerHTML=title('Exposition','Composez une sélection pour une clé USB ou un Raspberry Pi.',EDP.crm.link('#/collection','Collection','car'))+
   `<div class="split expo"><div>${panel('Voitures avec photo',`<div class="entry"><div class="formgrid">${select('origin','Pays de la marque','',[['','Tous les pays'],...[...new Set(cars.map(X.country))].sort()])}${input('query','Rechercher','','search')}</div>
    <div class="actions"><button class="btn btn--small" id="allCars">Prendre cette sélection</button><button class="btn btn--small" id="addCars">Ajouter les résultats</button><button class="btn btn--small" id="none">Vider</button></div><p class="meta">Les brouillons et les véhicules sans photo sont exclus. Les voitures vendues restent disponibles sur demande.</p>${missed?`<p class="formerror">${missed} véhicule(s) indisponible(s) ou sans photo.</p>`:''}</div><div id="pick"></div>`)}</div>
   <div>${panel('Programme',`<div class="entry">${select('program','Sélection enregistrée','',[])}${input('playlist','Nom','Sélection du showroom')}${select('seconds','Durée par voiture','12',[['8','8 secondes'],['12','12 secondes'],['18','18 secondes'],['24','24 secondes'],['30','30 secondes']])}
    <div id="chosen"></div><div class="actions"><button class="btn btn--small" id="saveList">Enregistrer</button><button class="btn btn--small" id="preview">Aperçu</button></div>
    <div class="actions"><button class="btn btn--primary" id="usb">${ico('download')} Export USB</button><button class="btn" id="pi" ${DEMO?'disabled':''}>Raspberry Pi</button></div>
    <p id="exportMsg" role="status" class="meta">${DEMO?'USB autonome · Le transfert réseau nécessite Supabase et le récepteur Pi.':'Le Pi récupère le dernier programme envoyé et le garde hors ligne.'}</p></div>`)}</div></div>`;
   const pick=$('#pick'), chosen=$('#chosen'),menu=$('[name=program]'),label=$('[name=playlist]'),sec=$('[name=seconds]'),origin=$('[name=origin]'),query=$('[name=query]'),msg=$('#exportMsg');
   function programs(){lists=S.getCRM().lists;menu.innerHTML='<option value="">Nouvelle sélection</option>'+lists.map(l=>`<option value="${l.id}">${esc(l.label)}</option>`).join('');menu.value=listId}
   const filtered=()=>cars.filter(v=>v.status!=='draft'&&(!origin.value||origin.value===X.country(v))&&matches(words(carTitle(v),v.year,X.country(v),v.colorExt),query.value));
   function paint(){
     selected=selected.filter(id=>byId(id)?.status!=='draft');
     pick.innerHTML=filtered().map(v=>`<label class="show-option"><input type="checkbox" data-car="${v.id}" ${selected.includes(v.id)?'checked':''}><img alt="" ${M.imgAttrs(v.photos[0],v,'thumb')}><span><strong>${esc(carTitle(v))}</strong><small>${esc(words(X.country(v),v.year,EDP.i18n.t('status.'+v.status)))}</small></span></label>`).join('')||no('Aucune photo disponible pour ce filtre.');
     M.hydrate(pick);
     chosen.innerHTML=`<h3>${selected.length} véhicule(s)</h3>`+selected.map((id,i)=>`<div class="sortcar"><b>${i+1}</b><span>${esc(carTitle(byId(id)))}</span><button aria-label="Monter" data-move="${i}:-1" ${i?'':'disabled'}>↑</button><button aria-label="Descendre" data-move="${i}:1" ${i===selected.length-1?'disabled':''}>↓</button><button aria-label="Retirer" data-move="${i}:0">×</button></div>`).join('');
   }
   pick.onchange=e=>{const el=e.target;if(el.dataset.car){if(el.checked)selected.push(el.dataset.car);else selected=selected.filter(x=>x!==el.dataset.car);paint()}};
   chosen.onclick=e=>{if(!e.target.dataset.move)return;const [i,n]=e.target.dataset.move.split(':').map(Number);if(n)[selected[i],selected[i+n]]=[selected[i+n],selected[i]];else selected.splice(i,1);paint()};
   origin.onchange=query.oninput=paint;
   $('#allCars').onclick=()=>{selected=filtered().map(x=>x.id);paint()};
   $('#addCars').onclick=()=>{selected=[...new Set([...selected,...filtered().map(x=>x.id)])];paint()};
   $('#none').onclick=()=>{selected=[];paint()};
   menu.onchange=()=>{listId=menu.value;const list=lists.find(l=>l.id===listId);selected=(list?.ids||[]).filter(byId);label.value=list?.label||'Sélection du showroom';sec.value=list?.seconds||'12';paint()};
   for(const task of ['preview','usb','saveList','pi'])$('#'+task).onclick=async e=>{
     const b=e.currentTarget;b.disabled=true;msg.classList.remove('bad');msg.textContent='Préparation…';
     try{
      if(!selected.length)throw Error('Sélectionnez une voiture avec photo.');
      if(task==='saveList'){
       const result=await S.change('lists',{id:listId,label:label.value||'Exposition',ids:[...selected],seconds:sec.value});listId=result.id;programs();msg.textContent='Sélection enregistrée.';return
      }
      const pack=await X.build(selected.map(byId),label.value,sec.value);
      if(task==='preview'){X.open(pack);msg.textContent='Aperçu du programme.'}
      if(task==='usb'){const file=new Blob([standalone(pack)],{type:'text/html;charset=utf-8'});saveFile('Eau-de-Petrole-Expo.html',file);msg.textContent='Copiez le fichier HTML sur la clé et ouvrez-le dans un navigateur. Taille '+(file.size/1048576).toFixed(1)+' Mo.'}
      if(task==='pi'){
       if(!confirm('Remplacer le programme destiné au Raspberry Pi ?')){msg.textContent='Envoi annulé.';return}
       await publish(pack);msg.textContent='Programme déposé. Réception à vérifier sur le Pi.'
      }
     }catch(err){msg.textContent=err.message;msg.classList.add('bad')}finally{b.disabled=false}
   };
   programs();paint()
 }});
})(window.EDP);
