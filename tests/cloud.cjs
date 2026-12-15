// Exercise the real browser SDK against simulated Supabase replies, never use a real URL or account.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const dir=path.resolve(__dirname,'..'),dist=fs.existsSync(dir+'/dist/index.html')?dir+'/dist':dir;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let account={rev:0,doc:{}};
 let staff=false;const rows=new Map(),calls=[];
 const fake=async (address,options={})=>{
   const u=new URL(String(address));calls.push(u.pathname);
   assert.equal(u.host,'example-test.supabase.co');
   const data=options.body?JSON.parse(options.body):{};
   if(u.pathname.endsWith('/token'))return Response.json({access_token:'test.token.value',refresh_token:'test',expires_in:3600,token_type:'bearer',user:{id:'local-test'}});
   if(u.pathname.endsWith('/edp_staff'))return Response.json(staff);
   if(u.pathname.endsWith('/logout'))return new Response(null,{status:204});
   if(u.pathname.endsWith('/edp_records')){assert(staff);return Response.json(Array.from(rows.values()))}
   if(u.pathname.endsWith('/edp_showroom'))return Response.json([]);
   if(u.pathname.endsWith('/edp_account_get')){assert(staff&&rows.has(data.client));return Response.json(account)}
   if(u.pathname.endsWith('/edp_account_save')){
    assert(staff&&rows.has(data.client));assert.equal(data.expected,account.rev);
    account={rev:account.rev+1,doc:data.payload};return new Response(null,{status:204})
   }
   if(u.pathname.endsWith('/edp_apply')){
    assert(staff);
    for(const c of data.changes){
      const old=rows.get(c.id);
      if(c.rev!==(old?.rev||0)) return Response.json({message:'revision conflict'},{status:409});
      if(c.remove)rows.delete(c.id);else rows.set(c.id,{id:c.id,kind:c.kind,rev:c.rev+1,doc:c.doc});
    }
    return new Response(null,{status:204});
   }
   if(u.pathname.endsWith('/edp_request'))return new Response(null,{status:204});
   throw Error('Unexpected request '+u.pathname);
 };
 async function page(filename,configured=true){
   const f=path.resolve(dist,filename),html=fs.readFileSync(f,'utf8');
   const dom=new JSDOM(html,{url:'https://demo.invalid/'+filename,runScripts:'outside-only',pretendToBeVisual:true});
   const w=dom.window,d=w.document;
   Object.assign(w,{scrollTo(){},matchMedia:()=>({matches:false,addEventListener(){}}),TextEncoder,TextDecoder,structuredClone,fetch:fake,Response,Request,Headers,AbortSignal,AbortController,ReadableStream,WritableStream,TransformStream,CSS:{escape:x=>x}});
   Object.assign(w,require("fake-indexeddb"));Object.defineProperty(w.crypto,"subtle",{value:require("node:crypto").webcrypto.subtle});
   w.HTMLElement.prototype.scrollIntoView=()=>{};
   w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
   w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
   for(const el of d.querySelectorAll('script[src]')){
     const src=el.getAttribute('src').split('?')[0];let code=fs.readFileSync(path.resolve(path.dirname(f),src),'utf8');
     if(src.endsWith('config.js'))code="window.EDP_CONFIG="+JSON.stringify({mode:'supabase',url:configured?'https://example-test.supabase.co':'',publishableKey:'sb_publishable_TEST_0'});
     vm.runInContext(code,dom.getInternalVMContext(),{filename:src});
   }
   await pause(80);return w
 }
 const bad=await page('garage/index.html',false);
 assert(bad.document.querySelector('#login button').disabled);assert(bad.document.querySelector('[data-app]').hidden);bad.close();
 const visitor=await page('index.html');
 assert.deepEqual(calls,['/rest/v1/edp_showroom']);
 assert.equal(visitor.EDP.store.publicVehicles().length,0);
 assert(await visitor.EDP.cloud.ask('mandates',{name:'Test'}));
 assert(calls.at(-1).endsWith('/edp_request'));
 visitor.close();
 const w=await page('garage/index.html'),d=w.document,f=d.querySelector('#login');
 assert(f&&d.querySelector('[data-app]').hidden);
 const login=async()=>{f.elements.email.value='test@example.com'; f.elements.password.value='test';await f.onsubmit({preventDefault(){},target:f});await pause(60)};
 await login();assert(d.querySelector('[data-app]').hidden);assert(!calls.includes('/rest/v1/edp_records'));
 staff=true;await login();assert(!d.querySelector('[data-app]').hidden,d.querySelector('#login-error').textContent);
 const S=w.EDP.store;assert.equal(S.getCRM().clients.length,0);
 w.history.replaceState(null,'','#/salon');w.EDP.garage.route();
 Object.defineProperty(w.navigator,'onLine',{value:false,configurable:true});
 w.EDP.fair.quick();
 const fast=d.querySelector('#crmForm');
 fast.elements.notes.value='Offline-53-Unique';
 fast.requestSubmit();await pause(160);
 assert(!d.querySelector('#sheet[open]'),d.querySelector('.formerror')?.textContent);
 assert(!JSON.stringify([...rows.values()]).includes('Offline-53-Unique'));
 assert(!JSON.stringify(w.localStorage).includes('Offline-53-Unique'));
 assert(d.querySelector('[data-waiting]').textContent.includes('1 en attente'));
 Object.defineProperty(w.navigator,'onLine',{value:true});
 w.dispatchEvent(new w.Event('online'));await pause(180);
 assert.equal([...rows.values()].filter(r=>r.doc.notes==='Offline-53-Unique').length,1);
 w.dispatchEvent(new w.Event('online'));await pause(70);
 assert.equal([...rows.values()].filter(r=>r.doc.notes==='Offline-53-Unique').length,1);
 console.log('PASS • encrypted offline note, simulated reconnect, no duplicate');
 const client=await S.change('clients',{name:'Sample',email:'sample@example.com',active:true});
 await S.change('clients',{...client,notes:'New note'});
 assert.equal(rows.get(client.id).rev,2);assert.equal(rows.get(client.id).doc.notes,'New note');
 assert(!JSON.stringify(w.localStorage).includes('sample@example.com'));
 assert(!calls.some(path=>path.includes('/edp_account_')));
 await w.EDP.crm.act('bank:'+client.id);
 const bankForm=d.querySelector('#crmForm');
 bankForm.elements.holder.value='Private details';bankForm.requestSubmit();await pause(50);
 assert.equal(account.doc.holder,'Private details');
 assert(!JSON.stringify([...rows.values()]).includes('Private details'));
 for(const disk of [w.localStorage,w.sessionStorage])assert(!JSON.stringify(disk).includes('Private details'));
 const w2=await page('garage/index.html');
 await w2.EDP.cloud.signin('test@example.com','test');
 await w2.EDP.store.init(true);assert.equal(w2.EDP.crm.lookup('New note')[0].name,'Sample');
 await w2.EDP.accounts.open(client);
 assert(!w2.document.body.textContent.includes('Private details'));
 w2.document.querySelector('[data-reveal]').click();
 assert.equal(w2.document.querySelector('[name=holder]').value,'Private details');
 w2.document.querySelector('#sheet').close();
 await S.change('clients',{...client,notes:'Newer note'});
 await assert.rejects(w2.EDP.store.change('clients',{...client,notes:'Stale'}));
 assert.equal(rows.get(client.id).doc.notes,'Newer note');
 w2.close();w.close();console.log('PASS • SDK, empty live stock, closed login, staff, revision checks, two instances, no persisted CRM in live mode');
})().catch(err=>{console.error(err.message,err.stack?.split('\n').slice(-4));process.exit(1)})
