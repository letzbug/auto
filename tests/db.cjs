// npm i --no-save @electric-sql/pglite@0.6.3
// Isolated PostgreSQL. Supabase-specific auth.uid() and Storage schema are simulated.
const {PGlite}=require('@electric-sql/pglite'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const p=new PGlite(),exec=s=>p.exec(s),rows=async s=>(await p.query(s)).rows;
 const one=async s=>Object.values((await rows(s))[0])[0];
 const uuid=i=>'00000000-0000-4000-8000-00000000000'+i;
 const auth=async i=>exec("reset role; set role "+(i?'authenticated':'anon')+"; set request.jwt.claim.sub='"+(i?uuid(i):'')+"';");
 const apply=a=>p.query('select public.edp_apply($1::jsonb)',[JSON.stringify(a)]);
 const insert=[{id:'secret',kind:'clients',doc:{name:'Example',email:'private@example.com'},rev:0},{id:'draft',kind:'vehicles',doc:{status:'draft',slug:'draft'},rev:0},{id:'car',kind:'vehicles',doc:{status:'published',slug:'test',make:'Opel',internal:{supplier:'PRIVATE'},photos:[{src:'sbm:'+uuid(4),thumb:'sbm:'+uuid(4)}]},rev:0}];
 await exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(bucket_id text,name text);
 alter table storage.objects enable row level security; grant usage on schema storage,auth to authenticated,anon;
 grant insert,select on storage.objects to anon,authenticated;
 insert into auth.users values ('${uuid(1)}'),('${uuid(2)}'),('${uuid(3)}');`);
 for(const sql of ['01-schema.sql','02-watch.sql','04-comptes.sql']){
  const file=__dirname+'/../setup/supabase/'+sql;
  if(fs.existsSync(file))await exec(fs.readFileSync(file,'utf8'))
 }
 await exec(`insert into public.edp_members values ('${uuid(1)}','staff'),('${uuid(2)}','screen')`);
 await auth(1);
 assert.equal(await one('select edp_staff()'),true);
 await apply(insert);
 await exec(`insert into storage.objects values ('edp-garage','${uuid(4)}'),('edp-garage','${uuid(5)}'),('edp-display','${uuid(6)}.json'),('edp-display','${uuid(7)}.json');
 insert into public.edp_screen values ('main','${uuid(6)}.json',repeat('c',64),now());`);
 await assert.rejects(apply([{...insert[0],rev:1,doc:{name:'cancelled'}},{...insert[2],rev:88}]),/revision conflict/);
 assert.equal(await one("select doc->>'name' from edp_records where id='secret'"),'Example');
 await assert.rejects(exec('delete from edp_records'),/permission/);
 await auth(0);
 assert.equal((await rows('select * from edp_showroom')).length,1);
 assert(!JSON.stringify(await rows('select * from edp_showroom')).includes('PRIVATE'));
 assert.equal((await rows('select * from storage.objects')).length,1);
 await assert.rejects(exec('select * from edp_records'),/permission/);
 await assert.rejects(exec('select * from edp_screen'),/permission/);
 await assert.rejects(apply(insert),/permission/);
 await exec(`select edp_request('visits','{"name":"Jean","email":"a@example.com","vehicleId":"car","status":"closed","secret":"ignore"}');
 select edp_request('mandates','{"name":"Jean","email":"b@example.com","make":"Opel","model":"GT","yearFrom":1968}');`);
 await assert.rejects(exec(`select edp_request('visits','{"name":"Jean","email":"b@example.com","vehicleId":"draft"}')`),/unavailable/);
 await assert.rejects(exec(`select edp_request('clients','{}')`),/invalid/);
 await auth(2);
 assert.equal((await rows('select * from edp_screen')).length,1);
 assert.equal((await rows('select * from edp_records')).length,0);
 assert.equal((await rows("select * from storage.objects where bucket_id='edp-display'")).length,1);
 await assert.rejects(apply(insert),/forbidden/);
 await assert.rejects(exec(`insert into storage.objects values ('edp-display','${uuid(8)}.json')`),/row-level/);
 await auth(3);
 for(const tbl of ['edp_records','edp_screen'])assert.equal((await rows('select * from '+tbl)).length,0);
 await assert.rejects(exec("insert into edp_members values ('"+uuid(3)+"','staff')"),/permission/);
 await auth(1);
 assert.equal((await rows('select * from edp_records')).length,5);
 const v=await one("select doc from edp_records where kind='visits'");
 assert.equal(v.status,'new');assert(!v.secret);
 await apply([{...insert[2],rev:1,doc:{status:'draft',slug:'test'}}]);
 await auth(0);assert.equal((await rows('select * from edp_showroom')).length,0);
 assert.equal((await rows('select * from storage.objects')).length,0);
 if(fs.existsSync(__dirname+'/../setup/supabase/02-watch.sql')){
   await auth(1);await apply([{id:'order1',kind:'orders',rev:0,doc:{state:'Ouvert',watch:true,notes:'PRIVATE',make:'Lancia',model:'Fulvia',clientId:'secret'}}]);
   await assert.rejects(exec('select * from edp_watch_orders()'),/permission/);
   await exec('reset role;set role service_role;');
   const jobs=await rows('select * from edp_watch_orders()');assert.equal(jobs.length,1);assert(!JSON.stringify(jobs).includes('PRIVATE'));
   for(let i=0;i<2;i++)await exec("select edp_watch_hit('order1',1,'https://example.com/car','Possible offer')");
   await auth(1);assert.equal((await rows("select id from edp_records where kind='findings'")).length,1)
 }
 // Bank data is fetched independently, with both a staff and a bank grant.
 const get="select edp_account_get('secret')",save=`select edp_account_save('secret',0,'{"holder":"Example bank record"}')`;
 await auth(1);
 await assert.rejects(exec('select * from edp_bank_users'),/permission/);
 await assert.rejects(exec('select * from edp_client_accounts'),/permission/);
 await assert.rejects(exec(get),/forbidden/);await assert.rejects(exec(save),/forbidden/);
 await exec(`reset role; insert into edp_bank_users values ('${uuid(1)}'),('${uuid(2)}'),('${uuid(3)}');`);
 for(const i of [0,2,3]){
  await auth(i);await assert.rejects(exec(get),/permission|forbidden/);await assert.rejects(exec(save),/permission|forbidden/);
 }
 await auth(1);assert.equal((await one(get)).rev,0);
 await assert.rejects(exec("select edp_account_get('car')"),/forbidden/);
 await assert.rejects(exec(`select edp_account_save('secret',0,'{"other":"test"}')`),/invalid account/);
 await exec(save);assert.equal((await one(get)).doc.holder,'Example bank record');
 await assert.rejects(exec(save),/revision conflict/);
 assert(!JSON.stringify(await rows('select * from edp_records')).includes('Example bank record'));
 await exec("select edp_account_save('secret',1,'{}')");assert.deepEqual((await one(get)).doc,{});
 await apply([{kind:'clients',id:'n1',doc:{customerNo:'ABC'},rev:0},{kind:'owned',id:'own',doc:{clientId:'secret',album:[{src:'sbm:'+uuid(5)}]},rev:0}]);
 await assert.rejects(apply([{kind:'clients',id:'n2',doc:{customerNo:' abc '},rev:0}]),/duplicate key/);
 await auth(0);assert.equal((await rows('select * from storage.objects')).length,0);
 console.log('PASS • private album, account isolation, permissions, versions, client numbers');
 await p.close();console.log('PASS • staff, public, unlisted account, Pi, RLS, forms, atomic writes, media withdrawal, optional watch');
})().catch(e=>{console.error(e.message,e.position,e.query?.slice(+e.position-90,+e.position+80));process.exit(1)})
