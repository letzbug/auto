// npm i --no-save jsdom@27 fake-indexeddb@6
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const dir=path.resolve(__dirname,'..'),dist=fs.existsSync(dir+'/dist/index.html')?dir+'/dist':dir;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const html=fs.readFileSync(dist+'/garage/index.html','utf8');
 const dom=new JSDOM(html,{url:'https://demo.invalid/garage/index.html',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,d=w.document;
 Object.assign(w,{scrollTo(){},matchMedia:()=>({matches:false,addEventListener(){}}),TextEncoder,TextDecoder,structuredClone,fetch,Response,Request,Headers, ...require('fake-indexeddb'),CSS:{escape:x=>x}});
 w.HTMLCanvasElement.prototype.getContext=()=>({}); w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
 const errors=[];w.addEventListener('error',e=>errors.push(e.message));
 for(const el of d.querySelectorAll('script[src]')){
   const src=el.getAttribute('src').split('?')[0];if(src.endsWith('supabase.js'))continue;
   vm.runInContext(fs.readFileSync(path.resolve(dist+'/garage',src),'utf8'),dom.getInternalVMContext(),{filename:src});
 }
 await pause(80);
 console.log('Landing',d.querySelector('[data-view]')?.innerText?.slice(0,40)||d.body.textContent.trim().slice(0,90));
 const {store:S,garage:G,crm:R,letters:L,studio:T,expo:X}=w.EDP;
 assert(d.querySelector('[data-view] h1'),d.body.textContent.trim().slice(0,220));
 for(const [q,expected] of [['Schiebedach','Marc Weber'],['EDP 071','Marc Weber'],['Marc 911','Marc Weber'],['elise','Élise Muller'],['Cromodora','Marc Weber']])assert.equal(R.lookup(q)[0]?.name,expected,q);
 for(const key of [...Object.keys(G.views).filter(k=>k!=='editor'),'collection/new','collection/v_real_3','clients/c0','orders/q0']){
   w.history.replaceState({},'','#/'+key);G.route();await pause(8);G.dirty=false;
   const desk=d.querySelector('[data-view]');assert(desk.textContent.length>15,key);
   console.log(key,desk.querySelector('h1,h2')?.textContent?.trim().slice(0,60))
 }
 const go=async key=>{w.history.replaceState({},'','#/'+key);G.route();await pause(15)};
 const fill=async values=>{
  const f=d.querySelector('#sheet[open] form');assert(f);
  for(const [name,value] of Object.entries(values)){
    const el=f.elements[name];assert(el,name);
    if(el.type==='checkbox')el.checked=value;else el.value=value
  }
  assert(f.checkValidity(),'invalid form');
  f.requestSubmit();await pause(35);assert(!d.querySelector('#sheet[open]'),d.querySelector('.formerror')?.textContent)
 };
 const {directory:D,media:M}=w.EDP;
 assert.equal(D.dial('0033 (0)1-22.00.20.13'),'+33122002013');
 assert.equal(D.dial('tel:invalid'),'');
 assert.equal(D.site('javascript:alert(123)'), '');
 const legacy={clients:[{id:'c0',name:'Marc Weber',phone:'',email:'demo1@example.com',modified:'2026-12-01'},{id:'c1',name:'Élise Muller',email:'demo2@example.com',phone:'unchanged',modified:'2026-12-01'}]};
 assert(D.upgrade(legacy));assert(legacy.clients[0].mobile);assert.equal(legacy.clients[1].phone,'unchanged');assert(!D.upgrade(legacy));
 assert.equal(R.lookup('+352 000 100 002').length,1);
 const omni=d.querySelector('#omni');omni.value='Elise';omni.oninput();
 assert.equal(d.querySelectorAll('#hits a[href^="tel:"]').length,2);omni.value='';omni.oninput();
 await go('clients');assert.equal(d.querySelectorAll('.directory-row a[href^="tel:"]').length,10);
 await go('clients/c1');await R.act('edit:clients:c1');
 const contactForm=d.querySelector('#crmForm');
 const addr=contactForm.querySelector('[data-tab="1"]');addr.click();
 assert(!contactForm.querySelector('#cs-1').hidden);
 contactForm.elements.billOther.click();assert(!d.querySelector('[data-invoice]').hidden);
 await fill({mobile:'+352 000 111 049',workPhone:'00352 00 19 02',email2:'alias@example.com',company:'Nébuleuse',position:'Test',website:'www.example.com',zip:'1234',address:'Rue du Film',billOther:true,billCity:'Echternach',accountNo:'EDPF-90182'});
 assert.equal(d.querySelector('.desk__title').textContent,'Élise Muller');
 for(const q of ['000111049','nebuleuse','alias@example.com','Rue du Film','EDPF90182','Echternach'])assert.equal(R.lookup(q)[0]?.name,'Élise Muller',q);
 assert.equal(d.querySelector('.contact-card .web-link').href,'https://www.example.com/');
 for(const section of ['cockpit','agenda','clients','clients/c1']){
   await go(section);
   const area=section==='clients'?'.list-numbers':'.task-numbers';
   assert(d.querySelector(area+' [href="tel:+352000111049"]'),section);
   assert(d.querySelector(area+' [href="tel:+352001902"]'));
   assert(d.querySelector(area+' [data-channel="phone"]'));
 }
 await R.act('bank:c1');
 const iban='LU'+String(98-Number(213000n%97n)).padStart(2,'0')+'0'.repeat(16);
 let bank=d.querySelector('#crmForm');
 bank.elements.iban.value='LU123';bank.requestSubmit();await pause(5);
 assert(d.querySelector('.formerror').textContent.includes('IBAN'));
 await fill({holder:'Private holder',bank:'Privatissimo',iban,bic:'TESTLULL'});
 assert(!JSON.stringify(w.localStorage).includes(iban));assert(!JSON.stringify(S.getCRM()).includes('Privatissimo'));assert.equal(R.lookup('Privatissimo').length,0);
 await R.act('bank:c1');assert(!d.querySelector('#sheet').innerHTML.includes(iban));d.querySelector('[data-reveal]').click();
 assert.equal(d.querySelector('[name=iban]').value,iban);d.querySelector('[data-hide]').click();
 assert(!d.querySelector('#sheet').innerHTML.includes(iban));d.querySelector('[data-done]').click();
 await go('clients/c0');assert.equal(d.querySelectorAll('.vehicle-photos .photo-mini').length,3);
 await R.act('album:a0:2');d.querySelector('[data-front]').click();await fill({});
 assert.equal(S.getCRM().owned.find(x=>x.id==='a0').album[0].src,'stock-5');
 await R.act('album:a0');d.querySelector('[data-remove]').click();d.querySelector('#sheet').close();
 assert.equal(S.getCRM().owned.find(x=>x.id==='a0').album.length,3);
 await go('clients/c1');await R.act('album:a1');
 const orig=M.prepareImage;let blobCount=0;
 w.URL.createObjectURL=()=>('blob:mock-'+(++blobCount));w.URL.revokeObjectURL=()=>{};
 M.prepareImage=async()=>({web:new Blob(['example']),thumb:new Blob(['tiny']),w:120,h:80});
 const files=d.querySelector('[data-files]');
 Object.defineProperty(files,'files',{value:[{type:'image/jpeg',size:1024},{type:'image/png',size:1024},{type:'text/plain',size:1024}]});
 await files.onchange();assert.equal(d.querySelectorAll('#sheet .photo-mini').length,2);
 assert.equal(S.getCRM().owned.find(x=>x.id==='a1').album,undefined);
 await fill({});M.prepareImage=orig;await S.init(true);await go('clients/c1');
 assert.equal(d.querySelectorAll('.vehicle-photos .photo-mini').length,2);
 const privatePhoto=S.getCRM().owned.find(x=>x.id==='a1').album[0];
 assert(privatePhoto.src.startsWith('idb:'));assert((await M.get(privatePhoto.src)).size>0);
 assert(!JSON.stringify(S.publicVehicles()).includes(privatePhoto.src));
 await R.act('edit:owned:a1');d.querySelector('[data-remove]').click();await fill({});
 assert.equal(S.getCRM().owned.find(x=>x.id==='a1').album.length,1);
 await go('cockpit');await R.act('new:clients');
 const fresh=d.querySelector('#crmForm');
 fresh.elements.name.value='Testcompte';fresh.elements.firstName.value='Anna';
 fresh.elements.accountNo.value=iban;fresh.requestSubmit();await pause(15);
 assert(d.querySelector('.formerror').textContent.includes('IBAN'));
 assert(!d.querySelector('#cs-2').hidden);
 fresh.elements.accountNo.value='C-5011';fresh.requestSubmit(fresh.querySelector('[value=account]'));await pause(30);
 assert(d.querySelector('#sheet[open] [name=iban]'));
 assert.equal(R.lookup('C-5011')[0].name,'Anna Testcompte');
 assert.equal(d.querySelector('.desk__title').textContent,'Anna Testcompte');
 d.querySelector('#sheet').close();
 console.log('PASS • phone shortcuts, addresses, multi-field search, bank isolation, photo staging, persistence and cover');
 await go('clients/c2');
 assert(!d.querySelector('[data-view]').textContent.includes('Contrôle technique'));
 await R.act('new:activity:c2');await fill({type:'Entretien',date:'2025-03-12',model:'Fiat 500 L',provider:'Eau de Pétrole',notes:'Vidange 2025'});
 const hf=d.querySelector('#historyFilters');hf.querySelector('[name=year]').value='2025';hf.querySelector('[name=service]').value='Entretien';hf.onchange();
 const historyRows=[...d.querySelectorAll('[data-history]')].filter(e=>e.style.display!=='none');
 assert.equal(historyRows.length,1);assert(historyRows[0].textContent.includes('Eau de Pétrole'));assert(historyRows[0].textContent.includes('Vidange 2025'));
 assert.equal(R.lookup('depot').length,2);assert.equal(R.lookup('dépôt Fiat')[0].name,'Fiat 500 L · 1971');
 assert.equal(R.lookup('depot 911').length,1);
 await go('depot');assert(d.querySelector('.depot-results').textContent.includes('Hall B'));
 await R.act('finish:storage:a2');await fill({notes:'Retour confirmé'});
 assert.equal(R.lookup('depot Fiat').length,0);
 assert(R.lookup('Retour confirmé').some(x=>x.name==='Giulia Rossi'));
 await go('clients/c2');await R.act('edit:owned:a2');
 let veh=d.querySelector('#crmForm');
 assert(veh.elements.ct.disabled&&veh.elements.service.disabled);
 veh.elements.ctOn.click();assert(!veh.elements.ct.disabled);
 const dueIn45=vm.runInContext('day(45)',dom.getInternalVMContext());
 await fill({ct:dueIn45,ctLead:'60'});
 await go('cockpit');assert(d.querySelector('.taskline [data-do="finish:ct:a2"]'));
 await R.act('edit:owned:a2');d.querySelector('[name=ctOn]').click();await fill({});
 assert(!d.querySelector('[data-do="finish:ct:a2"]'));
 await R.act('quick');await fill({notes:'Pneus insolites'});
 assert.equal(R.lookup('insolites')[0].type,'Salon');
 await go('salon');await R.act('quick');
 await fill({name:'Note test',event:'Salon Test',mobile:'+352 000 100 001',callback:vm.runInContext('day()',dom.getInternalVMContext()),interest:'Vente',priority:'Chaud',notes:'Rougecinabre'});
 let lead=S.getCRM().activity.find(x=>x.notes==='Rougecinabre');
 assert(lead&&lead.event==='Salon Test');
 await R.act('lead:'+lead.id);
 assert.equal(d.querySelector('[name=customer]').value,'c0');
 d.querySelector('#crmForm [value=link]').click();await pause(45);
 assert(S.getCRM().tasks.some(t=>t.leadId===lead.id&&t.clientId==='c0'));
 assert.equal(R.lookup('Rougecinabre')[0].name,'Marc Weber');
 await go('salon');await R.act('quick');await fill({name:'Prospect Quatre',notes:'Flugrot'});
 lead=S.getCRM().activity.find(x=>x.notes==='Flugrot');
 await R.act('lead:'+lead.id);d.querySelector('#crmForm [value=create]').click();await pause(20);await fill({});
 assert(R.snapshot().groups.get(S.getCRM().activity.find(x=>x.id===lead.id).clientId).activity.some(x=>x.id===lead.id));
 console.log('PASS • opt-in services, reminders, depot, handback, salon, duplicate detection, link, conversion');
 await go('clients');await R.act('new:clients');
 await fill({name:'Test Nouveau',email:'new@example.com',phone:'+352 621 000 002',active:false,follow:true,notes:'Tissu bleu'});
 const c2=R.lookup('621000002')[0];assert.equal(c2.name,'Test Nouveau');
 const cid=c2.href.split('/').pop();
 await go('clients');const filter=d.querySelector('#active');filter.value='relance';filter.onchange();
 assert(d.querySelector('#customer-list').textContent.includes('Test Nouveau'));assert(!d.querySelector('#customer-list').textContent.includes('Anne Simon'));
 await go('clients/'+cid);await R.act('new:activity:'+cid);await fill({type:'Demande',model:'Lancia',notes:'Extérieur Blu Sera'});
 assert.equal(R.lookup('Blu Sera')[0].name,c2.name);
 await R.act('new:orders:'+cid);await fill({make:'Peugeot',model:'404',budget:50000});
 const order=S.getCRM().orders.find(x=>x.clientId===cid);
 assert(order);await go('orders/'+order.id);await R.act('new:findings:'+order.id);
 await fill({title:'Possible 404',url:'https://example.com/404',notes:'Nordfrankreich'});
 assert.equal(R.lookup('Nordfrankreich')[0].name,c2.name);
 const req=S.addMandate({make:'Saab',model:'Sonett',email:'new@example.com',name:'Test Nouveau',message:'Jaune clair'});
 assert.equal(R.lookup('Jaune clair')[0].name,c2.name);
 await S.change('clients',{...S.getCRM().clients.find(x=>x.id===cid),email:'other@example.com'});
 assert.equal(R.snapshot().groups.get(cid).requests[0].id,req.id);
 await go('agenda');await R.act('finish:ct:a0');await fill({date:'2026-12-15',next:'2027-12-15',notes:'Roue de secours'});
 assert.equal(S.getCRM().owned.find(x=>x.id==='a0').ct,'2027-12-15');
 assert.equal(R.lookup('Roue de secours')[0].name,'Marc Weber');
 const temp=S.saveVehicle({make:'MG',model:'TC',year:1949,body:'coupe',price:34000,photos:[{src:'stock-1'}],internal:{purchasePrice:14000,notes:'PRIVATE'}});
 assert(temp.ok);const sid=temp.vehicle.id;assert(!S.publicVehicle(sid));assert(S.publish(sid).ok);assert(!S.publicVehicle(sid).internal);
 S.setStatus(sid,'sold');await go('collection/'+sid);await R.act('sale:'+sid);await fill({clientId:cid,price:32500,ct:'2027-04-04'});
 assert.equal(R.snapshot().groups.get(cid).owned[0].price,'32500');
 assert.equal(R.snapshot().groups.get(cid).owned[0].stockId,sid);
 assert(!S.publicVehicle(sid).clientId);
 await go('display');const origin=d.querySelector('[name=origin]');origin.value='Italie';origin.onchange();d.querySelector('#allCars').click();
 assert(d.querySelector('#chosen').textContent.includes('Lancia')&&!d.querySelector('#chosen').textContent.includes('Peugeot'));
 console.log('PASS • UI forms, handover from stock, searchable leads, linked forms, active filter, due tracking, Italian playlist');

 const c=await S.change('clients',{name:'Test β',active:false,notes:'Rekordgrün',follow:false});
 await S.init(true);assert.equal(R.lookup('rekordgrun')[0].name,c.name);
 const src={width:10,height:10,data:new Uint8ClampedArray(400)},dest={data:new Uint8ClampedArray(400)};
 for(let y=0;y<10;y++)for(let x=0;x<10;x++)src.data.set(x>1&&x<8&&y>1&&y<8&&!(x===5&&y===5)?[240,12,25,255]:[15,216,30,255],(y*10+x)*4);
 const sm=T.sample(src);assert(sm.enabled);
 const ratio=T.process(src,dest,{rgb:sm.rgb,tolerance:40,soft:10,spill:75,key:true,border:true,saturation:0,temp:0,exposure:0,contrast:0});
 assert.equal(ratio,.64);assert.equal(dest.data[3],0);assert.equal(dest.data[223],255);assert.equal(dest.data[88],240);
 const v=S.getCRM().owned.find(x=>x.id==="a0"),tmpl=L.dealerTemplate(v);
 assert(!JSON.stringify(tmpl).includes('Marc Weber'));assert(!JSON.stringify(tmpl).includes('EDP 071'));
 const pdf=await L.pdf(tmpl);assert.equal(Buffer.from(pdf).subarray(0,4).toString(),'%PDF');
 const cars=S.vehicles().filter(v=>v.source==='display');console.log(cars.map(v=>v.id));
 assert.equal(cars.length,3);const pack=await X.build(cars,'Eau de Pétrole · Démonstration',12);
 console.log(pack.cars.map(c=>[c.name,c.images.length,c.qr.slice(0,20)]));
 for(const car of pack.cars)assert(car.images.length&&car.images[0].startsWith('data:image/'));
 const usb=w.standalone(pack);
 for(const avoid of ['demo1@example.com','Marc Weber',iban,privatePhoto.src,'Privatissimo','EDPF-90182','Schiebedach','internal','<script src=','supabase.co','__EDP_DATA__'])assert(!usb.includes(avoid),avoid);
 const kiosk=new JSDOM(usb,{runScripts:'dangerously',pretendToBeVisual:true});
 assert(kiosk.window.document.querySelector('#screen img'));kiosk.window.close();
 assert.deepEqual(errors,[]);
 if(process.env.EDP_TEST_DIR){
  const out=process.env.EDP_TEST_DIR;
  for(const [k,val] of Object.entries({'dealer.pdf':pdf,'demoPack.json':JSON.stringify(pack),'screen-shell.html':w.standalone(null),'Eau-de-Petrole-Expo.html':usb}))fs.writeFileSync(path.join(out,k),val);
 }
 console.log('CRM, persistence, route rendering, keying, PDF and offline display OK.');dom.window.close()
})().catch(err=>{console.error(err);process.exit(1)})
