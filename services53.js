(function(E){
'use strict';
const V=E.services={};
const specs={
 ct:['Contrôle technique','Échéance'],
 service:['Entretien','Révision',['serviceKm','Kilométrage prévu','number']],
 depot:['Dépôt-vente','Fin du mandat',['depotFrom','Entrée en dépôt','date'],['depotPlace','Emplacement'],['depotPrice','Prix souhaité (€)','number'],['commission','Commission (%)','number']],
 storage:['Gardiennage','Restitution',['storageFrom','Entrée','date'],['storagePlace','Emplacement']],
 winter:['Hivernage','Restitution',['winterFrom','Entrée','date'],['winterPlace','Emplacement']],
 insurance:['Assurance','Échéance',['insurer','Compagnie']],
 valuation:['Expertise','Rendez-vous',['reportRef','Référence du rapport']],
 transport:['Transport','Enlèvement',['pickup','Lieu de départ'],['destination','Destination'],['delivery','Livraison','date']]
};
V.keys=Object.keys(specs);
V.label=k=>specs[k][0];
V.active=(v,k)=>!v.former&&v[k+'On']===true;
V.pending=v=>!v.former&&V.keys.filter(k=>v[k]&&v[k+'On']==null).map(V.label).join(', ');
V.ready=x=>x.date<=day(x.kind==='task'?30:Number(x.notice??30));
V.tone=d=>d<=day(7)?'late':d<=day(30)?'today':'positive';
V.detail=(v,k)=>specs[k].slice(2).map(([field,label,t])=>v[field]?label+' · '+(t==='date'?nice(v[field]):v[field]):'').filter(Boolean).join(' · ');
V.summary=v=>V.keys.filter(k=>V.active(v,k)).map(k=>`<div class="svc-line"><span class="flag ${v[k]?V.tone(v[k]):'positive'}">${V.label(k)}${v[k]?' · '+specs[k][1]+' '+esc(nice(v[k])):''}</span><small>${esc(V.detail(v,k))}</small></div>`).join('');
V.form=v=>{
 const {input,select,tick}=E.crm;
 return `<section class="full svc"><h3>Services & conciergerie</h3><p class="meta">Cochez uniquement les prestations confiées par le client. Le rappel apparaît dans le tableau de bord.</p>${V.keys.map(k=>{
 const [title,date,...extra]=specs[k],on=v[k+'On']===true,optional=['depot','winter','storage'].includes(k);
 return `<div class="svc-option">${tick(k+'On',title,on)}
 ${v[k]&&v[k+'On']==null?`<small class="legacy">Ancienne date · ${esc(nice(v[k]))} · à confirmer</small>`:''}
 <div class="formgrid" data-svc="${k}" ${on?'':'hidden'}>
 ${extra.map(([field,label,t='text'])=>input(field,label,v[field],t,t==='number'?'min="0" step="0.01" '+(field==='commission'?'max="100"':''):field.endsWith('From')?'required':'')).join('')}
 ${input(k,date+(optional?' (facultatif)':' *'),v[k],'date',optional?'':'required')}
 ${select(k+'Lead','Rappel avant échéance',String(v[k+'Lead']??30),['60','30','14','7','1','0'].map(n=>[n,n==='0'?'Le jour même':n+' j']))}
 </div></div>`}).join('')}</section>`
};
V.bind=f=>{
 for(const k of V.keys){
 const check=f.elements[k+'On'],body=$('[data-svc="'+k+'"]',f);
 const toggle=()=>{body.hidden=!check.checked;$$('input,select',body).forEach(i=>i.disabled=body.hidden)};
 check.onchange=toggle;toggle()
 }
};
V.validate=data=>{
 for(const k of V.keys){
 if(!data[k+'On'])continue;
 if(data[k+'From']&&data[k]&&data[k]<data[k+'From'])throw Error(V.label(k)+' · La sortie précède l’entrée.');
 if(k==='transport'&&data.delivery&&data.delivery<data.transport)throw Error('La livraison précède l’enlèvement.')
 }
};
})(window.EDP);
(function(E){
 const V=E.services,D=E.directory,keys=['depot','storage','winter'];
 V.query=q=>/^(depot|gardiennage|hivernage)( |$)/.test(fold(q));
 V.rows=(d,mode='all')=>d.owned.flatMap(v=>{
   const c=d.byId.get(v.clientId),ks=keys.filter(k=>V.active(v,k)&&(mode==='next'?v[k+'From']>day():!(v[k+'From']>day())&&(mode==='all'||mode===k)));
   if(!ks.length||!c)return [];
   const name=[v.model,v.year,v.plate].filter(Boolean).join(' · ');
   const text=[c.name,...ks.map(k=>[V.label(k),v[k+'Place'],v[k+'From']&&nice(v[k+'From']),v[k]?'jusqu’au '+nice(v[k]):'sans date de sortie',v[k]&&v[k]<day()?'retour à vérifier':''].filter(Boolean).join(' · '))].join(' · ');
   return [{name,text,v,c,ks}]
 });
 V.find=(d,q)=>V.rows(d).filter(x=>matches(['depot',x.name,x.text,x.c.phone,x.c.mobile,x.v.vin].join(' '),q)).map(x=>({name:x.name,text:x.text,href:'#/clients/'+x.c.id,type:'Dépôt',phones:D.numbers(x.c,'task-numbers')}));
 E.garage.register('depot',{render(host,[mode='all']){
   const R=E.crm,d=R.snapshot(),rows=V.rows(d,mode);
   const modes=[['all','Sur place'],...keys.map(k=>[k,V.label(k)]),['next','Arrivées prévues']];
   host.innerHTML=R.title('Dépôt','Les véhicules restent sur place jusqu’à confirmation de leur sortie.',R.link('#/clients','Clients','people'))+
    `<div class="pills">${modes.map(([k,t])=>`<a href="#/depot/${k}" class="${mode===k?'is-active':''}">${t} · ${V.rows(d,k).length}</a>`).join('')}</div>
    <div class="tools"><input type="search" class="input" placeholder="Modèle, plaque, client, emplacement…" aria-label="Filtrer le dépôt"></div><div class="depot-results"></div>`;
   const field=$('input',host);
   const draw=()=>{
    const list=rows.filter(x=>matches([x.name,x.text,x.v.vin,x.c.phone,x.c.mobile].join(' '),field.value));
    $('.depot-results',host).innerHTML=R.panel(list.length+' véhicule'+(list.length===1?'':'s'),list.map(({v,c,name,ks})=>`<article class="entry"><div class="headrow"><strong>${esc(name)}</strong>${R.mini('edit:owned:'+v.id,'Modifier','edit')}</div>${R.clientLink(c)}${D.numbers(c,'task-numbers')}${ks.map(k=>`<div class="svc-line"><strong>${V.label(k)}</strong><small>${esc(V.detail(v,k))}</small><div class="actions">${R.chip(v[k]?'Sortie prévue · '+nice(v[k]):'Sortie ouverte',v[k]?V.tone(v[k]):'')}${mode==='next'?'':R.mini('finish:'+k+':'+v.id,'Confirmer la sortie','check')}</div></div>`).join('')}</article>`).join('')||R.no('Aucun véhicule pour cette sélection.'))
   };field.oninput=draw;draw()
 }})
})(window.EDP);
