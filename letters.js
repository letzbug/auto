/* Individual drafts only. E-mail is opened in the user's own mail application. */
(function(EDP){
 'use strict';
 const R=EDP.crm, L=EDP.letters={};
 const signature='Luca Turci\nEau de Pétrole · Classic Cars & More\n22, rue du Luxembourg · L-8440 Steinfort\n+352 661 333 330 · contact@eaudepetrole.com';
 const normalize=s=>String(s||'').normalize('NFC').replace(/[\u202f\u00a0]/g,' ').replace(/[‐‑]/g,'-').replace(/\t/g,'    ').replace(/\r/g,'');
 L.pdf=async({to,subject,body})=>{
   const {PDFDocument,StandardFonts,rgb}=PDFLib;
   const pdf=await PDFDocument.create();pdf.setTitle(subject);pdf.setAuthor('Eau de Pétrole');
   const font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
   const ink=rgb(.082,.184,.306),dark=rgb(.13,.21,.3),mint=rgb(.55,.74,.65),white=rgb(1,1,1);
   const avail=new Set(font.getCharacterSet());
   const clean=s=>Array.from(normalize(s)).map(c=>c==='\n'||avail.has(c.codePointAt(0))?c:'?').join('');
   let page,y;
   function start(){
    page=pdf.addPage([595.28,841.89]);page.drawRectangle({x:0,y:735,width:596,height:107,color:ink});
    const text=(s,x,y,size,weight=font,color=white)=>page.drawText(clean(s),{x,y,size,font:weight,color});
    text('EAU DE PÉTROLE',46,786,20,bold);text('CLASSIC CARS & MORE',47,765,10,font,mint);text('STEINFORT    /    '+nice(day()),412,781,10);
    page.drawLine({start:{x:46,y:59},end:{x:549,y:59},thickness:1,color:mint});
    text('EAU DE PÉTROLE     /     +352 661 333 330     /     contact@eaudepetrole.com',46,38,9,font,ink);
    text(String(pdf.getPageCount()),535,38,10,bold,ink);y=696
   }
   function write(str,size=12,f=font,space=19,col=dark){
     for(const para of clean(str).split('\n')){
       let row='';
       const send=()=>{if(y<83)start();page.drawText(row.trimEnd(),{x:46,y,size,font:f,color:col});row='';y-=space};
       for(const piece of para.split(/(\s+)/)){
         if(row&&f.widthOfTextAtSize(row+piece,size)>500)send();
         if(!row&&!piece.trim())continue;
         for(const ch of piece){if(f.widthOfTextAtSize(row+ch,size)>500)send();row+=ch}
       }
       send()
     }
   }
   start();write('PROPOSITION DE VÉHICULE   /   CONFIDENTIEL',10,bold,20,ink);
   if(to)write('Destinataire   '+to,10,font,18);
   y-=15;write(subject,21,bold,26,ink);y-=18;write(body);return pdf.save()
 };
 function compose({to,subject,body},dealer){
   const actions='<button type="button" class="btn" data-nosubmit value="copy">Copier</button>'+(dealer?'<button type="button" class="btn" data-nosubmit value="pdf">PDF</button>':'')+R.submit('Ouvrir l’e-mail','mail');
   R.dialog(dealer?'Proposition à un marchand':'Relance individuelle',`<div class="formgrid">${R.input('to','Destinataire',to,'email','',true)}${R.input('subject','Objet',subject,'text','required',true)}${R.area('body','Message à vérifier avant envoi',body,13)}</div><p class="meta">${dealer?'Les coordonnées du propriétaire, la plaque, le numéro de châssis et les notes internes sont exclus du modèle. Joignez le PDF manuellement si nécessaire. ':''}Aucun envoi automatique.</p><span id="copymsg" role="status"></span>`,actions,async(values,action)=>{
     if(action==='copy'){
       try{await navigator.clipboard.writeText(values.subject+'\n\n'+values.body);$('#copymsg').textContent='Copié.'}catch{const area=$('[name=body]',$('#sheet'));area.focus();area.select();$('#copymsg').textContent='Texte sélectionné. Copiez-le avec votre appareil.'}return
     }
     if(action==='pdf'){saveFile('Eau-de-Petrole-Proposition.pdf',await L.pdf(values),'application/pdf');$('#copymsg').textContent='PDF généré.';return}
     if(!EDP.util.validEmail(values.to)||/[\r\n,;]/.test(values.to))throw Error('Indiquez une seule adresse e-mail.');
     const url='mailto:'+encodeURIComponent(values.to).replace('%40','@')+'?subject='+encodeURIComponent(values.subject)+'&body='+encodeURIComponent(values.body);
     if(url.length>4000)throw Error('Message trop long pour le logiciel de messagerie. Utilisez Copier ou PDF.');
     location.href=url
   })
 }
 L.dealerTemplate=v=>({to:'',subject:'Proposition de reprise · '+R.words(v.model,v.year),
   body:'Bonjour,\n\nUn de nos clients souhaite céder son véhicule. Souhaitez-vous nous faire parvenir une offre de reprise ?\n\n'+[v.model,v.year&&'Année    '+v.year,v.km&&'Kilométrage    '+EDP.util.fmtKm(+v.km),v.ct&&'Contrôle technique    '+nice(v.ct)].filter(Boolean).join('\n')+'\n\nJe reste disponible pour vous communiquer les photos, le dossier d’entretien et convenir d’une visite à Steinfort.\n\nBien cordialement,\n'+signature});
 L.dealer=v=>compose(L.dealerTemplate(v),true);
 L.follow=c=>{
  if(!c.follow||c.active||!c.email)return;
  const [subject,body]=c.lang==='DE'?['Ihre Klassiker-Suche','Guten Tag '+c.name+',\n\nsuchen Sie noch nach einem bestimmten Klassiker? Wenn Sie mir Modell und Wünsche nennen, halte ich gerne Ausschau für Sie.\n\nFalls Sie keine weiteren Nachrichten wünschen, genügt eine kurze Antwort.\n\nMit freundlichen Grüßen']:c.lang==='EN'?['Your classic car search','Hello '+c.name+',\n\nAre you still looking for a classic? Let me know what you have in mind and I will keep an eye out.\n\nIf you prefer no further messages, just reply to let me know.\n\nBest regards']:['Votre projet automobile','Bonjour '+c.name+',\n\nVotre recherche d’une voiture de collection est-elle toujours d’actualité ? Je serais heureux de faire le point sur vos envies.\n\nSi vous ne souhaitez plus recevoir de messages, une simple réponse suffit.\n\nBien cordialement'];
  compose({to:c.email,subject,body:body+',\n'+signature},false)
 }
})(window.EDP);
