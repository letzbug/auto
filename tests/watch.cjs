// Node 24+. Fake the Deno runtime, API, database. No network.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {stripTypeScriptTypes}=require('node:module');
const src=fs.readFileSync(__dirname+'/../setup/supabase/functions/edp-watch/index.ts','utf8');
const env={EDP_WATCH_SECRET:'s'.repeat(48),SUPABASE_URL:'https://demo.invalid',SUPABASE_SERVICE_ROLE_KEY:'server-example',BRAVE_SEARCH_KEY:'brave-example'};
let handler,queries=[],hits=[],done=0,broken=false;
const Deno={env:{get:k=>env[k]},serve:fn=>handler=fn};
async function fake(url,opts){
  if(String(url).endsWith('watch_orders'))return Response.json([{job:'order001',version:2,make:'Lancia',model:'Fulvia',y1:'1966',y2:'1969',notes:'private',clientId:'private'}]);
  if(String(url).endsWith('watch_hit')){hits.push(JSON.parse(opts.body));return Response.json(true)}
  if(String(url).endsWith('watch_done')){done++;return new Response(null,{status:204})}
  assert.equal(url.host,'api.search.brave.com');assert.equal(opts.headers['X-Subscription-Token'],env.BRAVE_SEARCH_KEY);
  queries.push(url.searchParams.get('q'));
  if(broken)return new Response('fail',{status:429});
  return Response.json({web:{results:[{url:'https://example.com/car?utm_campaign=x',title:'<strong>Fulvia</strong>'},{url:'http://example.org/',title:'invalid'},{url:'https://example.com/car#data',title:'duplicate'}]}});
}
vm.runInNewContext(stripTypeScriptTypes(src),{Deno,TextEncoder,crypto,URL,URLSearchParams,fetch:fake,Response,AbortSignal,setTimeout:fn=>fn()});
(async()=>{
 const options={method:'POST',headers:{'X-EDP-Secret':env.EDP_WATCH_SECRET}};
 assert.equal((await handler(new Request('https://demo.invalid/',{method:'POST'}))).status,403);
 assert.equal(queries.length,0);
 const result=await handler(new Request('https://demo.invalid/',options));
 assert.equal(result.status,200);assert.equal(done,1);
 assert.equal(queries.length,3);assert(queries.every(q=>q.includes('Lancia Fulvia')&&!/private|order001/i.test(q)));
 assert.equal(hits.length,1);assert.equal(hits[0].link,'https://example.com/car');assert.equal(hits[0].headline,'Fulvia');
 broken=true;assert.equal((await handler(new Request('https://demo.invalid/',options))).status,502);assert.equal(done,1);
 console.log('PASS • search gate, car-only criteria, deduplication, retry after API error')
})().catch(err=>{console.error(err);process.exit(1)})
