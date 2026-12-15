/* Separate, on-demand bank details. No bank fields in the searchable CRM snapshot. */
(function(EDP){
 'use strict';
 const A=EDP.accounts={},key='edp-bank-demo-v51';
 const blank=()=>({rev:0,doc:{}});
 const bankKeys=['holder','bank','iban','bic'];
 const normal=v=>String(v||'').replace(/\s/g,'').toUpperCase();
 function ibanOK(n){
   if(!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(n)||n.startsWith('LU')&&n.length!==20)return false;
   let r=0;
   for(const c of n.slice(4)+n.slice(0,4)){
     if(c>='A')r=(r*100+c.charCodeAt(0)-55)%97;else r=(r*10+Number(c))%97
   }
   return r===1
 }
 function prepare(form){
   const doc=Object.fromEntries(bankKeys.map(k=>[k,String(form[k]||'').trim()]));
   doc.iban=normal(doc.iban);doc.bic=normal(doc.bic);
   if(doc.iban&&!ibanOK(doc.iban))throw Error('IBAN incorrect. Vérifiez le format et les chiffres de contrôle.');
   if(doc.bic&&!/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(doc.bic))throw Error('Le BIC doit comporter 8 ou 11 caractères valides.');
   return doc
 }
 A.reset=()=>{if(DEMO)try{sessionStorage.removeItem(key)}catch{}};
 const changed='Le compte a été modifié. Rouvrez les coordonnées bancaires.';
 const limited='Coordonnées indisponibles. Vérifiez la connexion, les droits Banque et la configuration du Garage.';
 async function access(id,rev,doc){
   if(DEMO){
     const rows=JSON.parse(sessionStorage.getItem(key)||'{}');
     const prev=Object.hasOwn(rows,id)?rows[id]:blank();
     if(!doc)return prev;
     if(rev!==prev.rev)throw Error(changed);
     sessionStorage.setItem(key,JSON.stringify({...rows,[id]:{rev:rev+1,doc}}));
     return
   }
   if(!EDP.cloud.staff)throw Error(limited);
   const result=doc?await db.rpc('edp_account_save',{client:id,expected:rev,payload:doc}):await db.rpc('edp_account_get',{client:id});
   if(result.error)throw Error(result.error.code==='40001'?changed:limited);
   return result.data
 }
 A.open=async c=>{
   if(!c)return;
   const R=EDP.crm,title='Coordonnées bancaires · '+c.name;
   const sheet=$('#sheet'),wait=R.dialog(title,'<p class="meta" role="status">Ouverture du compte…</p>','',()=>{});
   let account;
   try{account=await access(c.id);if(!account||!Number.isInteger(account.rev)||!account.doc)throw Error(limited)}
   catch{
     if(wait.isConnected&&sheet.open)$('.sheetbody',wait).textContent=DEMO?'Stockage de session indisponible.':limited;
     return
   }
   if(!wait.isConnected||!sheet.open)return;
   const note=DEMO?'Données fictives uniquement. Les coordonnées bancaires de démo restent dans cet onglet jusqu’à sa fermeture.':'Accès réservé aux personnes autorisées. Ces coordonnées sont exclues de la recherche et des documents de vente.';
   const {doc,rev}=account;
   const info=`<div class="bank-note">${ico('lock')}<span>${esc(note)}</span></div>`;
   function view(){
     const last=doc.iban?'•••• •••• •••• '+doc.iban.slice(-4):'Non renseigné';
     const f=R.dialog(title,info+`<div class="masked-bank"><span>IBAN</span><strong>${esc(last)}</strong></div>`,'<button type="button" class="btn" data-done>Fermer</button><button type="button" class="btn btn--primary" data-reveal>Afficher et modifier</button>',()=>{});
     $('[data-reveal]',f).onclick=()=>edit(true);
     $('[data-done]',f).onclick=()=>sheet.close()
   }
   function edit(existing){
     const field=(k,title,limit,wide=false)=>R.input(k,title,doc[k]||'','text',`maxlength="${limit}" spellcheck="false" autocomplete="off"${k==='iban'||k==='bic'?' autocapitalize="characters"':''}`,wide);
     const body=info+'<div class="formgrid">'+field('holder','Titulaire du compte',160)+field('bank','Banque',160)+field('iban','IBAN',50,true)+field('bic','BIC / SWIFT',14,true)+'</div><p class="meta">Ne saisissez aucun mot de passe, code d’accès ou numéro de carte.</p>';
     const extra=existing?'<button type="button" class="btn btn--danger" data-nosubmit value="clear">Effacer</button><button type="button" class="btn" data-hide>Masquer</button>':'';
     const f=R.dialog(title,body,extra+R.submit('Enregistrer'),async(data,action)=>{
       if(action==='clear'&&!confirm('Effacer les coordonnées bancaires de cette fiche ?'))return;
       const payload=action==='clear'?{}:prepare(data);
       try{await access(c.id,rev,payload)}
       catch(e){throw Error(e.message===changed?changed:'Enregistrement impossible. Vérifiez la connexion et les droits du compte.')}
       if(f.isConnected){sheet.close();EDP.util.toast('Coordonnées bancaires enregistrées.','success')}
     });
     if(existing)$('[data-hide]',f).onclick=view
   }
   if(bankKeys.some(k=>doc[k]))view();else edit(false)
 };
})(window.EDP);
