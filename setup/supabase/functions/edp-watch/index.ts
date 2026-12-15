// Optional scheduled watcher. Only make, model and years go to the search engine.
// Server only. No imports, remote HTML parsing, private forum access, or customer data.
const env = (name:string) => Deno.env.get(name) || "";
const enc = new TextEncoder();
const digest = async (x:string)=>new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(x)));
async function authentic(req:Request) {
  const ref = env("EDP_WATCH_SECRET");
  if(ref.length<32) return false;
  const [a,b]=await Promise.all([digest(ref),digest(req.headers.get("X-EDP-Secret") || "")]);
  return a.reduce((n,x,i)=>n|(x^b[i]),0)===0;
}
async function rpc(name:string,args:Record<string,unknown>={}) {
  const key=env("SUPABASE_SERVICE_ROLE_KEY");
  const res=await fetch(env("SUPABASE_URL")+"/rest/v1/rpc/edp_watch_"+name,{
    method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},
    redirect:"error",signal:AbortSignal.timeout(8000),body:JSON.stringify(args)
  });
  if(!res.ok)throw Error("database operation failed");
  const raw=await res.text();
  return raw?JSON.parse(raw):null;
}
type Order={job:string,version:number,make:string,model:string,y1?:string,y2?:string};
const markets=[
 ["mobile.de","autoscout24.de","classic-trader.com","willhaben.at"],
 ["leboncoin.fr","autoscout24.fr","luxauto.lu","anibis.ch"],
 ["subito.it","autoscout24.it","autoscout24.es","coches.net"],
 ["carandclassic.com","marktplaats.nl","2ememain.be","autoscout24.be"]
];
const clean=(s:string)=>String(s||'').replace(/[^\p{L}\d +./-]/gu," ").trim().slice(0,70);
const day=Math.floor(Date.now()/86400000);
Deno.serve(async(req:Request)=>{
 if(req.method!=="POST"||!(await authentic(req)))return new Response("Forbidden",{status:403});
 if(!env('BRAVE_SEARCH_KEY')||!env('SUPABASE_SERVICE_ROLE_KEY')||!env('SUPABASE_URL'))return new Response("Missing configuration",{status:503});
 let searched=0,added=0,failed=0;
 try{
  const orders:Order[]=await rpc("orders");
  for(const order of orders){
   try{
    const car=[clean(order.make),clean(order.model)].join(" ").trim();
    if(car.length<2)throw Error("Missing model");
    const years=[order.y1,order.y2].filter(s=>/^(18|19|20)\d\d$/.test(String(s))).join("..");
    const base=car+" "+years;
    const queries=[0,2].map(n=>base+" ("+markets[(day+n)%4].map(s=>"site:"+s).join(" OR ")+")");
    queries.push(base+' (forum OR club) ("à vendre" OR "for sale" OR "zu verkaufen" OR "vendesi" OR "se vende")');
    const seen=new Set<string>();
    for(const q of queries){
     if(searched)await new Promise(r=>setTimeout(r,1100));
     searched++;
     const url=new URL("https://api.search.brave.com/res/v1/web/search");
     url.search=new URLSearchParams({q,count:"8",country:"ALL",text_decorations:"false"}).toString();
     const res=await fetch(url,{headers:{Accept:"application/json","X-Subscription-Token":env("BRAVE_SEARCH_KEY")},redirect:"error",signal:AbortSignal.timeout(8000)});
     if(!res.ok)throw Error("Search API unavailable");
     const results=(await res.json()).web?.results||[];
     for(const r of results.slice(0,8)){
      let u:URL;try{u=new URL(r.url)}catch{continue}
      const headline=String(r.title||"").replace(/<[^>]*>/g,"").trim().slice(0,240);
      if(!headline||u.protocol!=="https:"||u.username||u.password||u.href.length>1600)continue;
      u.hash="";
      for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid|gclid)/i.test(k))u.searchParams.delete(k);
      if(seen.has(u.href))continue;
      seen.add(u.href);
      if(await rpc("hit",{job:order.job,version:order.version,link:u.href,headline}))added++;
     }
    }
    await rpc("done",{job:order.job});
   }catch{failed++}
  }
 }catch{failed++}
 return Response.json({searched,added,failed},{status:failed?502:200});
});
