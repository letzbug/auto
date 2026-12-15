/* Albums du client. Only references on owned records, no links to the public inventory. */
(function(EDP){
 'use strict';
 const P=EDP.albums={},M=EDP.media;
 const items=v=>Array.isArray(v.album)?v.album.filter(p=>p&&p.src):[];
 const count=n=>n+' photo'+(n>1?'s':'');
 const thumb=(src,props,label,badge='')=>`<button type="button" class="photo-mini" ${props} aria-label="${esc(label)}"><img alt="" data-media="${esc(src)}">${badge?`<span>${esc(badge)}</span>`:''}</button>`;
 P.card=v=>{
   const photos=items(v),n=photos.length;
   const buttons=photos.slice(0,4).map((p,i)=>thumb(p.thumb||p.src,`data-do="album:${esc(v.id)}:${i}"`,v.model+' · photo '+(i+1)+' sur '+n,i===3&&n>4?'+'+(n-4):'')).join('');
   return `<div class="vehicle-photos">${n?`<div class="photo-row">${buttons}</div>`:''}
    ${EDP.crm.mini('album:'+v.id,n?count(n)+' · Gérer':'Ajouter des photos','camera')}</div>`
 };
 P.editor=()=>`<section class="full album" aria-label="Photos du véhicule">
    <div class="headrow"><strong>Photos du véhicule</strong><span class="album-counter meta"></span></div>
    <div class="album-stage"></div><div class="photo-row"></div>
    <div class="album-tools">
     <button type="button" class="btn btn--small" data-pick>${ico('plus')} Ajouter des photos</button>
     <button type="button" class="btn btn--small" data-camera>${ico('camera')} Prendre une photo</button>
     <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden data-files>
     <input type="file" accept="image/*" capture="environment" hidden data-capture>
    </div>
    <p class="meta album-help">Album privé de la fiche client. JPEG, PNG ou WebP, 25 Mo par photo au maximum. Aucun envoi vers le showroom.</p>
    <div role="status" aria-live="polite" class="album-progress"></div>
   </section>`;
 P.bind=(form,v,start=0)=>{
   const root=$('.album',form),stage=$('.album-stage',root),strip=$('.photo-row',root),info=$('.album-progress',root),dialog=form.closest('dialog');
   let photos=items(v).slice(),pos=start,processing=false;
   const pending=new Set();
   function render(){
    const n=photos.length;pos=Math.max(0,Math.min(n-1,pos));
    $('.album-counter',root).textContent=n?(pos+1)+' / '+n:'';
    strip.innerHTML=photos.map((p,i)=>thumb(p.thumb||p.src,`data-photo="${i}" aria-pressed="${i===pos}"`,'Photo '+(i+1)+(i===0?' · couverture':''))).join('');
    stage.innerHTML=!n?'':`<div class="photo-current">
       <img data-media="${esc(photos[pos].src)}" alt="${esc(v.model||'Véhicule')} · ${pos+1}">
       ${n>1?`<button type="button" data-step="-1" aria-label="Photo précédente">${ico('prev')}</button><button type="button" data-step="1" aria-label="Photo suivante">${ico('next')}</button>`:''}</div>
      <div class="photo-actions">${pos===0?EDP.crm.chip('Couverture','positive'):'<button type="button" class="local-link" data-front>Choisir comme couverture</button>'}
       <button type="button" data-remove>Retirer de l’album</button></div>`;
    M.hydrate(root);
    const current=$('[aria-pressed=true]',strip);
    if(current)strip.scrollLeft=Math.max(0,current.offsetLeft-strip.clientWidth/2+current.offsetWidth/2)
   }
   function release(p){
    if(p.file&&pending.delete(p.src))URL.revokeObjectURL(p.src)
   }
   function closed(){
    if(dialog.open&&dialog.contains(form))return;
    dialog.removeEventListener('close',closed);pending.forEach(url=>URL.revokeObjectURL(url));pending.clear()
   }
   dialog.addEventListener('close',closed);
   async function load(input){
    const files=[...input.files];input.value='';if(!files.length||processing||form.dataset.busy)return;
    processing=true;root.setAttribute('aria-busy','true');info.classList.remove('invalid');
    let failures=0,added=0;
    try{
     for(let i=0;i<files.length;i++){
       const file=files[i];
       info.textContent='Préparation de la photo '+(i+1)+' sur '+files.length+'…';
       if(!/^image\/(?:jpeg|png|webp)$/i.test(file.type)||file.size>25*1024*1024){failures++;continue}
       try{
         const p=await M.prepareImage(file);
         if(!dialog.open||!root.isConnected)return;
         const url=URL.createObjectURL(p.web);pending.add(url);
         photos.push({file:p,src:url});pos=photos.length-1;added++;
       }catch{failures++}
     }
     render();
     info.classList.toggle('invalid',!!failures);
     info.textContent=[added?count(added)+' à enregistrer.':'',failures?count(failures)+' non importée'+(failures>1?'s':'')+'. Vérifiez le format et la taille.':''].filter(Boolean).join(' ')
    }finally{processing=false;root.removeAttribute('aria-busy')}
   }
   const picker=$('[data-files]',root),camera=$('[data-capture]',root);
   picker.onchange=()=>load(picker);camera.onchange=()=>load(camera);
   root.onclick=e=>{
    const b=e.target.closest('button');
    if(!b||processing||form.dataset.busy)return;
    if(b.hasAttribute('data-pick'))return picker.click();
    if(b.hasAttribute('data-camera'))return camera.click();
    if(b.dataset.step)pos=(pos+Number(b.dataset.step)+photos.length)%photos.length;
    else if(b.dataset.photo!=null)pos=Number(b.dataset.photo);
    else if(b.hasAttribute('data-front')){photos.unshift(...photos.splice(pos,1));pos=0;info.textContent='Nouvelle couverture à enregistrer.'}
    else if(b.hasAttribute('data-remove')){release(photos.splice(pos,1)[0]);info.textContent='Retrait à confirmer avec « Enregistrer ».'}
    else return;
    render();
    if(b.dataset.step)$('[data-step="'+b.dataset.step+'"]',root)?.focus({preventScroll:true});
    else if(b.dataset.photo!=null)$('[aria-pressed=true]',strip)?.focus({preventScroll:true})
   };
   render();
   return {async commit(){
     if(processing)throw Error('La préparation des photos est en cours.');
     const album=[];
     for(const p of photos){
       if(!p.file){album.push(p);continue}
       info.textContent='Enregistrement de la photo '+(album.length+1)+' sur '+photos.length+'…';
       try{
        p.stored ||= await M.put(p.file.web);
        p.small ||= await M.put(p.file.thumb);
        album.push({src:p.stored,thumb:p.small,w:p.file.w,h:p.file.h})
       }catch{info.textContent='';throw Error('Enregistrement impossible. Vérifiez la connexion et l’espace disponible.')}
     }
     info.textContent='';return album
   }}
 };
 P.open=(v,index=0)=>{
   if(!v)return;
   const R=EDP.crm;
   const form=R.dialog('Photos · '+v.model,P.editor(),R.submit('Enregistrer'),async()=>{
     const photos=await album.commit();
     await EDP.store.change('owned',{...v,album:photos});
     $('#sheet').close();EDP.garage.route();EDP.util.toast('Album enregistré.','success')
   });
   form.closest('dialog').classList.add('album-editor');
   const album=P.bind(form,v,index)
 };
})(window.EDP);
