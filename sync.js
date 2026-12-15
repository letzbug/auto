/* Supabase bridge. Never persist an authenticated snapshot to Web Storage. */
(function(EDP){
 'use strict';
 const kinds=['clients','owned','activity','tasks','orders','lists','vehicles','events','partners','visits','mandates','alerts','outbox','audit','findings'];
 const empty=()=>Object.fromEntries(kinds.map(kind=>[kind,[]]));
 const C=EDP.cloud={empty,kinds,staff:false,busy:false,broken:false};
 let before=new Map(),seq=0,tail=Promise.resolve(),revision=0;
 const urls=new Map();
 function label(text,bad=false){
  const el=document.querySelector('#sync');
  if(el){el.textContent=text;el.classList.toggle('bad',bad)}
 }
 C.signin=async(email,password)=>{
   connect();must(await db.auth.signInWithPassword({email:email.trim(),password}));
   if(must(await db.rpc('edp_staff'))!==true){
    await db.auth.signOut({scope:'local'});throw Error('Ce compte n’a pas accès au Garage.')
   }
   C.staff=true
 };
 C.logout=async()=>{if(db)await db.auth.signOut({scope:'local'});location.reload()};
 C.read=async(staff=false)=>{
   connect();
   if(staff&&!C.staff)throw Error('Accès restreint.');
   const result=empty(),version=revision;
   const map=new Map();
   for(let from=0;;from+=250){
     const rows=must(await db.from(staff?'edp_records':'edp_showroom').select('id,kind,doc,rev').order('id').range(from,from+249));
     for(const {id,kind,doc,rev} of rows){
      if(!kinds.includes(kind))continue;
      result[kind].push({...doc,id});map.set(id,{kind,rev,json:JSON.stringify(doc)})
     }
     if(rows.length<250)break;
   }
   for(const k of ['visits','mandates','alerts','outbox','audit','findings'])result[k].sort((a,b)=>String(b.createdAt||b.ts).localeCompare(String(a.createdAt||a.ts)));
   if(staff){
    if(revision!==version||C.busy||C.broken||EDP.garage?.dirty||$('dialog[open]'))return null;
    before=map;label('Synchronisé')
   }
   return result
 };
 C.save=state=>{
   if(!C.staff||C.broken)throw Error('Synchronisation suspendue. Rechargez la page.');
   const map=new Map(),batch=[];
   for(const kind of kinds)for(const rec of state[kind]||[]){
     if(!rec.id)rec.id=uid();
     const {id,...doc}=rec, json=JSON.stringify(doc),prior=before.get(id);
     const rev=prior?.rev||0,dirty=!prior||prior.json!==json;
     if(dirty)batch.push({kind,id,rev,doc});
     map.set(id,{kind,rev:dirty?rev+1:rev,json})
   }
   for(const [id,p] of before)if(!map.has(id))batch.push({kind:p.kind,id,rev:p.rev,remove:true});
   if(!batch.length)return;
   before=map;++revision;seq++;C.busy=true;label('Enregistrement…');
   tail=tail.then(async()=>{
     if(C.broken)return;
     try{must(await db.rpc('edp_apply',{changes:batch}))}
     catch(err){
      C.broken=true;label('Échec · recharger',true);
      const note=document.createElement('div');note.className='failure';note.role='alert';
      note.textContent='Enregistrement refusé ou en conflit. Copiez les modifications en cours puis rechargez pour lire la version serveur.';
      document.body.prepend(note);
     }finally{if(!--seq){C.busy=false;if(!C.broken)label('Synchronisé')}}
   })
 };
 C.flush=async()=>{await tail;if(C.broken)throw Error('Écriture non confirmée. Rechargez vos données.')};
 C.ask=async(kind,doc)=>{
   if(!['visits','mandates'].includes(kind))return false;
   try{must(await db.rpc('edp_request',{category:kind,payload:doc}));return true}
   catch{EDP.util.toast('Envoi impossible. Veuillez réessayer ou appeler le showroom.','error');return false}
 };
 C.upload=async blob=>{
   if(!C.staff)throw Error('Accès refusé.');
   const id=uid();
   must(await db.storage.from('edp-garage').upload(id,blob,{contentType:blob.type.split(';')[0],upsert:false,cacheControl:'60'}));
   return 'sbm:'+id
 };
 C.url=async ref=>{
   if(!/^sbm:[a-f0-9-]{36}$/.test(ref))return null;
   if(!urls.has(ref))urls.set(ref,db.storage.from('edp-garage').download(ref.slice(4)).then(r=>URL.createObjectURL(must(r))).catch(()=>{urls.delete(ref);return null}));
   return urls.get(ref)
 };
 window.addEventListener('beforeunload',e=>{if(C.busy){e.preventDefault();e.returnValue=''}});
 document.addEventListener('error',e=>{const el=e.target;if(el?.dataset?.fallback){const src=el.dataset.fallback;delete el.dataset.fallback;el.src=src}},true);
})(window.EDP);
