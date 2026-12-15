/* Central Garage — people, organisations, contact links and addresses.
   The bank record has a separate read path and never enters a contact or its index. */
(function(EDP){
 'use strict';
 const D=EDP.directory={};
 const R=()=>EDP.crm;
 const join=(...p)=>p.filter(Boolean).join(' ');
 const sep=(...p)=>p.filter(Boolean).join(' · ');
 const clean=s=>String(s||'').trim();
 const lower=s=>clean(s).toLowerCase();
 const postcode=c=>join(c.zip,c.city);
 const street=c=>[c.address,c.address2].filter(Boolean).join(', ');
 const options=[['','Sans préférence'],['mobile','Mobile'],['phone','Fixe'],['email','E-mail'],['workPhone','Bureau'],['sms','SMS']];
 const labelOf=k=>options.find(([x])=>x===k)?.[1];
 D.number=c=>{
   if(c.customerNo)return c.customerNo;
   if(!c.id)return '';
   if(/^c[0-4]$/.test(c.id))return 'EDP-000'+(+c.id.slice(1)+1);
   return 'EDP-'+c.id.replace(/^crm_/,'').replace(/[^a-zA-Z0-9]/g,'').slice(0,8).toUpperCase()
 };
 D.seedContact=i=>({
   firstName:['Marc','Élise','Giulia','Tom','Anne'][i],lastName:['Weber','Muller','Rossi','Becker','Simon'][i],
   phone:'+352 00 20 1'+(i+1),mobile:'+352 000 100 00'+(i+1),preferred:i===1?'mobile':'',country:'Luxembourg',
   address:(i+1)+', rue de la Démonstration',zip:['8440','4010','1000','7500','8300'][i],
   type:'Particulier',customerNo:'EDP-000'+(i+1),website:i===1?'https://example.com':''
 });
 D.seedPhotos=()=>['stock-3','stock-4','stock-5'].map(src=>({src,thumb:src}));
 D.upgrade=state=>{
   if(!DEMO||state.directoryVersion>=51)return false;
   // Only initialise original, unedited examples. No reset of user entries, photos or tasks.
   for(const c of state.clients||[]){
     if(!/^c[0-4]$/.test(c.id))continue;
     const i=+c.id[1],sample=D.seedContact(i);
     if(c.email!=='demo'+(i+1)+'@example.com'||c.name!==join(sample.firstName,sample.lastName)||c.phone||
        !/^\d{4}-\d\d-\d\d$/.test(c.modified||''))continue;
     for(const [k,v] of Object.entries(sample))if(k==='phone'||!(k in c))c[k]=v
   }
   const car=state.owned?.find(v=>v.id==='a0'&&v.clientId==='c0'&&v.model==='Porsche 911 TE');
   if(car&&!car.modified&&!('album' in car))car.album=D.seedPhotos();
   state.directoryVersion=51;return true
 };
 D.dial=raw=>{
   let x=clean(raw);
   if(!/^(?:\+|00)?[0-9 ()./-]+$/.test(x))return '';
   if(/^(\+|00)/.test(x))x=x.replace(/\(0\)/,'');
   const n=x.replace(/[^\d+]/g,'').replace(/^00/,'+');
   return /^\+?\d{3,18}$/.test(n)?n:''
 };
 D.numbers=(c,mode='')=>{
   if(!c)return '';
   const keys=['phone','mobile','workPhone'];
   if(c.preferred==='mobile'||c.preferred==='sms')keys.unshift(keys.splice(1,1)[0]);
   if(c.preferred==='workPhone')keys.unshift(keys.pop());
   const cells=keys.map(k=>{
    const value=clean(c[k]);if(!value)return '';
    const n=D.dial(value),type=labelOf(k),icon=k==='mobile'?'mobile':k==='phone'?'phone':'office';
    const caption=type+' · '+value;
    const inside=ico(icon)+'<span class="dial-label">'+esc(type)+'</span><bdi>'+esc(value)+'</bdi>';
    if(!n)return `<span class="tel-link plain" title="${esc(caption)}">${inside}</span>`;
    return `<a class="tel-link" data-channel="${k}" href="tel:${n}" title="${esc(caption)}" aria-label="${esc('Appeler '+c.name+' · '+caption)}">${inside}</a>`
   }).join('');
   return cells?`<div class="tel-group ${mode}">${cells}</div>`:''
 };
 D.site=s=>{
   const value=clean(s);if(!value||/[\s\\<>]/.test(value))return '';
   if(/^[a-z][\w+.-]*:/i.test(value)&&!/^https?:\/\//i.test(value))return '';
   const url=safeUrl(/^https?:\/\//i.test(value)?value.replace(/^http:/i,'https:'):'https://'+value);
   return url&&new URL(url).hostname.includes('.')?url:''
 };
 const website=c=>D.site(c.website)?`<a class="web-link" rel="noopener noreferrer" target="_blank" href="${esc(D.site(c.website))}">${ico('globe')}${esc(D.site(c.website).replace(/^https:\/\//,'').replace(/\/$/,''))}</a>`:'';
 const mail=x=>x?`<a class="mail-link" href="mailto:${encodeURIComponent(x).replace('%40','@')}">${ico('mail')}${esc(x)}</a>`:'';
 D.address=c=>sep(street(c),postcode(c),c.country);
 D.index=c=>[D.number(c),...['phone','mobile','workPhone'].map(k=>D.dial(c[k]).replace(/\D/g,''))].join(' ');
 D.emailList=c=>[...new Set([lower(c.email),lower(c.email2)].filter(Boolean))];
 D.subtitle=c=>sep(D.number(c),c.type,c.company,c.position,c.lang);
 D.contactCard=c=>{
   const detail=(label,value)=>value?`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`:'';
   const details=[
     detail('N° de compte interne',c.accountNo),detail('N° de TVA',c.vat),detail('N° RCS',c.companyReg),
     detail('Contact privilégié',c.preferred?labelOf(c.preferred):''),detail('Disponibilités',c.availability),
     detail('Adresse de facturation',c.billOther?sep(c.billName,c.billStreet,c.billExtra,join(c.billZip,c.billCity),c.billCountry):''),
     detail('Origine',c.origin),detail('Client depuis',c.since&&nice(c.since)),detail('Anniversaire',c.birthday&&nice(c.birthday))
   ].join('');
   const address=D.address(c);
   return `<section class="contact-card" aria-label="Coordonnées">
    <div class="contact-row">
     <div class="personal-lines">${D.numbers(c,'top-numbers')||'<span class="meta">Téléphone non renseigné</span>'}
      <div class="electronic">${mail(c.email)}${mail(c.email2)}${website(c)}</div>
      ${address?`<div class="postal">${ico('pin')}<span>${esc(address)}</span></div>`:''}
     </div>
     <div class="profile-tools">${R().mini('bank:'+c.id,'Coordonnées bancaires','lock')}${!c.active&&c.follow&&c.email?R().mini('mail:'+c.id,'Relancer','mail'):''}</div>
    </div>
    ${details?`<dl class="facts">${details}</dl>`:''}
   </section>`
 };
 D.row=(c,g,q,hint,flag,action)=>{
   const href='#/clients/'+esc(c.id);
   const town=postcode(c),cars=g.owned.filter(v=>!v.former).map(v=>v.model).join(', ');
   const location=sep(town,c.country&&c.country!=='Luxembourg'?c.country:'');
   return `<article class="directory-row">
     <div class="who"><a class="who-link" href="${href}">${esc(c.name)}</a>${c.company?`<span>${esc(c.company)}</span>`:''}${mail(c.email)}${website(c)}</div>
     <div class="reach">${D.numbers(c,'list-numbers')||`<a class="local-link" href="${href}">Téléphone à compléter</a>`}</div>
     <div class="where">${street(c)?`<span>${esc(street(c))}</span>`:''}${location?`<span>${esc(location)}</span>`:''}<small>${esc(q?hint:cars||D.number(c))}</small></div>
     ${flag}<div class="rowaction">${action}</div></article>`
 };
 D.form=(v)=>{
   const {input,select,tick,area}=R();
   const field=(k,label,type='text',extra='',wide=false)=>input(k,label,v[k],type,extra,wide);
   const telephone=(k,label)=>field(k,label,'tel','inputmode="tel" maxlength="40"');
   const section=(text,contents)=>`<fieldset class="full customer-group"><legend>${text}</legend><div class="formgrid">${contents}</div></fieldset>`;
   const num=D.number(v)||'EDP-'+uid().slice(0,8).toUpperCase();
   const contact=section('Identité',
     field('firstName','Prénom')+input('name','Nom ou raison sociale *',v.lastName||v.name,'text','required')+
     field('company','Société')+field('position','Fonction')+
     select('type','Type de client',v.type||'Particulier',['Particulier','Société','Marchand','Collectionneur','Club / association','Autre'])+
     select('lang','Langue',v.lang||'FR',['FR','DE','EN','IT','LU','NL','PT','ES']))+
    section('Coordonnées',
     telephone('phone','Téléphone fixe')+telephone('mobile','Téléphone mobile')+
     telephone('workPhone','Téléphone professionnel')+field('website','Site web','text','inputmode="url" placeholder="www.exemple.lu"')+
     field('email','E-mail','email')+field('email2','E-mail secondaire','email')+
     select('preferred','Contact privilégié',v.preferred||'',options)+field('availability','Jours et heures de contact'));
   const address=section('Adresse principale',field('address','Numéro et rue','text','',true)+field('address2','Complément d’adresse','text','',true)+
    field('zip','Code postal')+field('city','Localité')+input('country','Pays',v.country??(v.id?'':'Luxembourg'),'text','',true)+
    tick('billOther','Adresse de facturation différente',v.billOther))+
    `<div class="full" data-invoice ${v.billOther?'':'hidden'}>${section('Adresse de facturation',field('billName','Nom ou raison sociale','text','',true)+field('billStreet','Numéro et rue','text','',true)+field('billExtra','Complément','text','',true)+field('billZip','Code postal')+field('billCity','Localité')+field('billCountry','Pays','text','',true))}</div>`;
   const profile=section('Références',input('customerNo','N° client *',num,'text','required maxlength="45"')+field('accountNo','N° de compte interne')+
    field('vat','N° de TVA')+field('companyReg','N° RCS')+input('since','Client depuis',v.since??(v.id?'':day()),'date')+
    field('birthday','Date de naissance','date')+field('origin','Origine du contact','text','',true))+
    section('Suivi',area('notes','Notes et préférences',v.notes,4)+tick('active','Client actif',v.active??true)+tick('follow','Relance commerciale autorisée et vérifiée',v.follow));
   const parts=[['Contact',contact],['Adresses',address],['Dossier',profile]];
   return `<nav class="full customer-tabs" aria-label="Rubriques du client">${parts.map(([name],i)=>`<button type="button" aria-pressed="${!i}" aria-controls="cs-${i}" data-tab="${i}">${name}</button>`).join('')}</nav>`+
    parts.map(([name,body],i)=>`<div class="full customer-pane" id="cs-${i}" data-pane="${i}" ${i?'hidden':''}>${body}</div>`).join('')
 };
 D.bind=form=>{
   const pane=n=>{
     $$('[data-pane]',form).forEach(el=>el.hidden=el.dataset.pane!==String(n));
     $$('[data-tab]',form).forEach(el=>el.setAttribute('aria-pressed',el.dataset.tab===String(n)));
     $('.sheetbody',form).scrollTop=0
   };
   $$('[data-tab]',form).forEach(b=>b.onclick=()=>pane(b.dataset.tab));
   const billing=form.elements.billOther;
   billing.onchange=()=>$('[data-invoice]',form).hidden=!billing.checked;
   form.addEventListener('invalid',e=>{
    if(form.invalidBusy)return;
    const p=e.target.closest('[data-pane]');
    if(p){form.invalidBusy=true;pane(p.dataset.pane);queueMicrotask(()=>form.invalidBusy=false)}
   },true);
   form.closest('dialog').classList.add('contact-editor')
 };
 D.validate=(data,id,clients,form)=>{
   function reject(name,msg){
    const target=form.elements.namedItem(name),n=target.closest('[data-pane]').dataset.pane;
    $$('[data-pane]',form).forEach(el=>el.hidden=el.dataset.pane!==n);
    $$('[data-tab]',form).forEach(el=>el.setAttribute('aria-pressed',el.dataset.tab===n));
    target.focus();throw Error(msg)
   }
   data.lastName=data.name;
   data.name=join(data.firstName,data.lastName);
   if(!data.lastName)reject('name','Renseignez le nom du client.');
   for(const k of ['customerNo','accountNo'])if(/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(data[k]?.replace(/\s/g,'').toUpperCase()||''))reject(k,'Saisissez un IBAN uniquement dans « Coordonnées bancaires ».');
   if(!data.customerNo||clients.some(c=>c.id!==id&&lower(D.number(c))===lower(data.customerNo)))reject('customerNo','Le numéro client doit être unique.');
   for(const key of ['email','email2']){
    if(data[key]&&clients.some(c=>c.id!==id&&D.emailList(c).includes(lower(data[key]))))reject(key,'Cette adresse correspond déjà à une fiche client.')
   }
   if(data.email&&lower(data.email)===lower(data.email2))reject('email2','Ces deux adresses sont identiques.');
   if(data.website&&!D.site(data.website))reject('website','Indiquez un site valide, par exemple www.exemple.lu.');
   data.website=D.site(data.website);
   for(const k of ['phone','mobile','workPhone'])if(data[k]&&!D.dial(data[k])&&data[k]!==clients.find(c=>c.id===id)?.[k])reject(k,'Vérifiez le numéro de téléphone et son indicatif.');
   if(data.birthday>day())reject('birthday','Vérifiez la date de naissance.');
   if(!data.billOther)for(const k of ['billName','billStreet','billExtra','billZip','billCity','billCountry'])data[k]='';
   if(data.follow&&!data.email)reject('email','Indiquez un e-mail principal pour les relances.');
 };
})(window.EDP);
