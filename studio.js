/* Greenscreen studio. The source stays in this tab, the server receives only the accepted image. */
(function(EDP){
 'use strict';
 const G=EDP.garage,S=EDP.store,M=EDP.media;
 const T=EDP.studio={};
 const clamp=x=>Math.min(1,Math.max(0,x));
 T.sample=({width:w,height:h,data:p})=>{
   const greens=[];let n=0;
   for(let y=0;y<h;y+=Math.max(1,Math.floor(h/90)))for(let x=0;x<w;x+=Math.max(1,Math.floor(w/90))){
    if(x>w*.075&&x<w*.925&&y>h*.075&&y<h*.925)continue;
    const i=4*(y*w+x);n++;if(p[i+3]&&p[i+1]>Math.max(p[i],p[i+2])+24)greens.push([p[i],p[i+1],p[i+2]])
   }
   return {enabled:greens.length>n*.12,rgb:[0,1,2].map(k=>greens.map(a=>a[k]).sort((a,b)=>a-b)[Math.floor(greens.length/2)]??[25,210,65][k])}
 };
 T.process=(src,out,v)=>{
   const p=src.data,d=out.data,w=src.width,h=src.height;
   const [sr,sg,sb]=v.rgb,tot=Math.max(1,sr+sg+sb);
   const area=w*h,m=new Float32Array(area);
   const lim=v.tolerance/220,feather=Math.max(.005,v.soft/250);
   if(v.key)for(let k=0;k<area;k++){
     const i=k*4,r=p[i],g=p[i+1],b=p[i+2],sum=Math.max(1,r+g+b);
     const dist=Math.sqrt((r/sum-sr/tot)**2+(g/sum-sg/tot)**2+(b/sum-sb/tot)**2);
     const t=clamp((lim+feather-dist)/feather)*clamp((g-Math.max(r,b)-4)/24);
     m[k]=t*t*(3-2*t)
   }
   if(v.key&&v.border){
    const mask=new Uint8Array(area),queue=new Int32Array(area);let begin=0,end=0;
    function put(i){if(!mask[i]&&m[i]>.002){mask[i]=1;queue[end++]=i}}
    for(let x=0;x<w;x++){put(x);put((h-1)*w+x)}
    for(let y=0;y<h;y++){put(y*w);put(y*w+w-1)}
    while(begin<end){let i=queue[begin++];if(i%w>0)put(i-1);if(i%w<w-1)put(i+1);if(i>=w)put(i-w);if(i<area-w)put(i+w)}
    for(let j=0;j<area;j++)if(!mask[j])m[j]=0
   }
   const exposure=2**(v.exposure/100),contrast=1+v.contrast/100,sat=1+v.saturation/100,warm=v.temp*.5;
   let gone=0;
   for(let k=0;k<area;k++){
    const i=k*4,a=m[k],r=p[i],b=p[i+2],g=p[i+1]-Math.max(0,p[i+1]-Math.max(r,b))*v.spill*.01*Math.min(1,a*3);
    const y=.2126*r+.7152*g+.0722*b;
    d[i]=((y+(r-y)*sat)*exposure-128)*contrast+128+warm;
    d[i+1]=((y+(g-y)*sat)*exposure-128)*contrast+128;
    d[i+2]=((y+(b-y)*sat)*exposure-128)*contrast+128-warm;
    d[i+3]=p[i+3]*(1-a);if(d[i+3]<120)gone++
   }
   return gone/area
 };
 const ranges=[['tolerance','Tolérance',0,85,32],['soft','Bords doux',1,70,19],['spill','Reflets verts',0,100,75],['exposure','Exposition',-100,100,0],['contrast','Contraste',-70,80,0],['saturation','Saturation',-100,90,0],['temp','Température',-70,70,0]];
 function render(host,receive){
   const R=EDP.crm,vehicles=S.vehicles().filter(v=>v.status!=='archived'&&v.status!=='sold').sort((a,b)=>R.carTitle(a).localeCompare(R.carTitle(b)));
   const standalone=!receive;
   host.innerHTML=(standalone?R.title('Studio photo','Détourage local et étalonnage avant publication.',R.link('#/collection/new','Ajouter un véhicule','plus')):'')+`<div class="studio-layout"><div><div class="mat" data-bg="night"><canvas hidden width="1" height="1" aria-label="Aperçu du détourage"></canvas><label class="import">${ico('camera')}<strong>Importer une photo</strong><span>JPEG, PNG ou WebP · 35 Mo max.</span><input type="file" accept="image/jpeg,image/png,image/webp" hidden id="greensrc"></label></div>
    <div class="actions"><label class="btn btn--small" for="greensrc">Changer la photo</label><button type="button" class="btn btn--small" id="compare" aria-pressed="false">Voir l’original</button><button type="button" class="btn btn--small" id="autoKey">Réglage auto</button></div><p class="meta">Cliquez sur le fond vert pour en prélever la couleur. Le fond de contrôle ne sera pas exporté.</p>
    <div class="formgrid">${R.select('background','Fond de contrôle','night',[['night','Bleu nuit'],['cream','Ivoire'],['grid','Damier'],['hall','Showroom']])}${R.select('look','Filtre','natural',[['natural','Naturel'],['warm','Chaud'],['crisp','Contraste'],['mono','Noir et blanc']])}</div>
    <div id="photo-status" role="status" class="meta"></div></div>
    <div class="box"><header><h2>Réglages</h2><i class="swatch"></i></header><div class="entry">
    ${R.tick('key','Retirer le fond vert',true)}${R.tick('border','Protéger les verts isolés du décor',true)}
    ${ranges.map(([k,label,min,max,val])=>`<label class="srange">${label}<output id="out-${k}">${val}</output><input type="range" min="${min}" max="${max}" name="${k}" value="${val}"></label>`).join('')}
    ${standalone?R.select('vehicle','Fiche de destination','',[['','Choisir une voiture…'],...vehicles.map(v=>[v.id,R.words(R.carTitle(v),v.year)])]):''}
    <div class="actions"><button type="button" id="acceptPhoto" disabled class="btn btn--primary">${standalone?'Envoyer au carrousel':'Utiliser en couverture'}</button><button type="button" disabled id="takePng" class="btn">PNG</button></div>
    <p class="meta">${standalone?'Une fiche publiée est mise à jour après votre confirmation. Un brouillon restera privé jusqu’à sa publication.':'Enregistrez ensuite la fiche pour appliquer la couverture.'}</p>
   </div></div></div>`;
   const $s=q=>$(q,host),val=k=>$s('[name="'+k+'"]');
   const canvas=$s('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true}),info=$s('#photo-status'),go=$s('#acceptPhoto'),png=$s('#takePng'),compare=$s('#compare');
   let frame,full,src,rgb=[20,200,30],before=false,busy=false;
   const control=(k,v)=>{if(v!==undefined)val(k).value=v;return +val(k).value};
   const settings=()=>({...Object.fromEntries(ranges.map(([k])=>[k,control(k)])),rgb,key:val('key').checked,border:val('border').checked});
   const notice=(s,bad=false)=>{info.textContent=s;info.classList.toggle('bad',bad)};
   function draw(){
    for(const [k] of ranges)$s('#out-'+k).value=control(k);
    $s('.swatch').style.backgroundColor='rgb('+rgb.join(',')+')';
    if(!src)return;
    const out=ctx.createImageData(src.width,src.height),portion=T.process(src,out,settings());
    ctx.putImageData(before?src:out,0,0);
    compare.textContent=before?'Voir le résultat':'Voir l’original';compare.setAttribute('aria-pressed',before);
    notice(portion>.94?'Presque toute la photo est transparente. Réduisez la tolérance.':before?'Original affiché.':val('key').checked?'Surface transparente · '+Math.round(portion*100)+' %':'Fond conservé.',portion>.94)
   }
   function auto(){if(!src)return;const s=T.sample(src);rgb=s.rgb;val('key').checked=s.enabled;val('border').checked=true;before=false;for(const [k,,,v] of ranges)control(k,v);val('look').value='natural';draw()}
   $s('#autoKey').onclick=auto;compare.onclick=()=>{before=!before;draw()};
   $s('#greensrc').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try{
     if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>35*1024*1024)throw Error('Choisissez une image JPEG, PNG ou WebP de moins de 35 Mo.');
     const img=await createImageBitmap(f,{imageOrientation:'from-image'});
     function pixels(max,c,context){const scale=Math.min(1,max/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));context.drawImage(img,0,0,c.width,c.height);return context.getImageData(0,0,c.width,c.height)}
     const work=document.createElement('canvas');full=pixels(2200,work,work.getContext('2d'));src=pixels(900,canvas,ctx);img.close();
     $s('.import').hidden=true;canvas.hidden=false;go.disabled=png.disabled=false;auto()
    }catch(err){notice(err.message,true)}
   };
   canvas.onclick=e=>{
    if(!src)return;const r=canvas.getBoundingClientRect();
    const i=(Math.floor((e.clientY-r.top)*src.height/r.height)*src.width+Math.floor((e.clientX-r.left)*src.width/r.width))*4;
    const sample=Array.from(src.data.slice(i,i+3));if(sample[1]<=Math.max(sample[0],sample[2])+4)return notice('Choisissez une zone de fond verte.',true);
    rgb=sample;val('key').checked=true;before=false;draw()
   };
   val('background').onchange=e=>$s('.mat').dataset.bg=e.target.value;
   val('look').onchange=e=>{const [contrast,saturation,temp]=({natural:[0,0,0],warm:[6,5,21],crisp:[15,12,-2],mono:[13,-100,0]})[e.target.value];control('contrast',contrast);control('saturation',saturation);control('temp',temp);before=false;draw()};
   for(const k of [...ranges.map(x=>x[0]),'key','border'])val(k).oninput=()=>{before=false;cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)};
   async function finish(onlyFile){
    if(!full||busy)return;
    const v=standalone&&S.vehicle(val('vehicle').value);
    if(!onlyFile&&standalone&&!v)return notice('Sélectionnez une fiche de destination.',true);
    if(!onlyFile&&standalone&&v.status!=='draft'&&!confirm('Remplacer la couverture publique de '+R.carTitle(v)+' ? L’image précédente reste dans la galerie.'))return;
    if(!onlyFile&&before){before=false;draw();return notice('Vérifiez le résultat puis validez à nouveau.',true)}
    busy=true;go.disabled=png.disabled=true;
    try{
     const c=document.createElement('canvas');c.width=full.width;c.height=full.height;
     const x=c.getContext('2d'),out=x.createImageData(c.width,c.height);
     const part=T.process(full,out,settings());
     if(part>.97)throw Error('Image vide. Réduisez la tolérance.');
     x.putImageData(out,0,0);
     const blob=(canvas,type)=>new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('Image illisible.')),type,.94));
     if(onlyFile){saveFile('Eau-de-Petrole.png',await blob(c,'image/png'));return}
     const sm=document.createElement('canvas');sm.width=Math.min(420,c.width);sm.height=Math.max(1,Math.round(c.height*sm.width/c.width));sm.getContext('2d').drawImage(c,0,0,sm.width,sm.height);
     const photo={src:await M.put(await blob(c,'image/webp')),thumb:await M.put(await blob(sm,'image/webp')),angle:'front34',cutout:part>.015};
     if(receive){await receive(photo);$('#sheet').close();return}
     const result=S.saveVehicle({...v,photos:[photo,...v.photos]});
     if(!result.ok)throw Error('Complétez la fiche avant publication.');
     await S.flush();Utoast(v.status==='draft'?'Couverture enregistrée. Publiez la fiche pour la rendre visible.':'Nouvelle couverture publiée.');location.hash='#/collection/'+v.id
    }catch(e){notice(e.message,true)}finally{go.disabled=png.disabled=false;busy=false}
   }
   go.onclick=()=>finish(false);png.onclick=()=>finish(true)
 }
 function Utoast(s){EDP.util.toast(s,'success')}
 T.open=receive=>{
    const form=EDP.crm.dialog('Studio photo','<div id="editorPhoto"></div>','',async()=>{});$('#sheet').classList.add('studio-modal');render($('#editorPhoto',form),receive)
 };
 G.register('studio',{render:h=>render(h,null)});
})(window.EDP);
