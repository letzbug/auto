-- Eau de Pétrole 5.0 • Install once on a dedicated, empty Supabase project.
-- Execute as project owner via SQL editor. No accounts, credentials or demo rows here.
begin;
create table public.edp_members (
 uid uuid primary key references auth.users(id) on delete cascade,
 role text not null check (role in ('staff','screen'))
);
create table public.edp_records (
 id text primary key check (id ~ '^[A-Za-z0-9_-]{1,100}$'),
 kind text not null check (kind in ('clients','owned','activity','tasks','orders','lists','vehicles','events','partners','visits','mandates','alerts','outbox','audit','findings')),
 doc jsonb not null check (jsonb_typeof(doc)='object' and not doc ? 'id' and octet_length(doc::text)<=200000),
 rev integer not null default 1 check (rev>0), changed_at timestamptz not null default now()
);
create index edp_kind on public.edp_records(kind,changed_at);
create unique index edp_mail on public.edp_records(lower(btrim(doc->>'email'))) where kind='clients' and btrim(doc->>'email')<>'';
create unique index edp_slug on public.edp_records((doc->>'slug')) where kind='vehicles';
create table public.edp_showroom (
 id text primary key references public.edp_records(id) on delete cascade,
 kind text not null check(kind in ('vehicles','events','partners')),
 doc jsonb not null, rev integer not null, media text[] not null default '{}'
);
create index edp_media on public.edp_showroom using gin(media);
create table public.edp_screen (
 id text primary key check(id='main'),
 filename text not null check(filename ~ '^[a-f0-9-]{36}[.]json$'),
 sha256 text not null check(sha256 ~ '^[a-f0-9]{64}$'), stamp timestamptz not null default now()
);
alter table public.edp_members enable row level security;
alter table public.edp_records enable row level security;
alter table public.edp_showroom enable row level security;
alter table public.edp_screen enable row level security;
revoke all on public.edp_members,public.edp_records,public.edp_showroom,public.edp_screen from public,anon,authenticated;
grant select on public.edp_showroom to anon,authenticated;
grant select on public.edp_records to authenticated;
grant select,insert,update on public.edp_screen to authenticated;

create function public.edp_staff() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.edp_members m where uid=auth.uid() and role='staff')
$$;
create function public.edp_screen_reader() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.edp_members m where uid=auth.uid() and role in ('staff','screen'))
$$;
revoke all on function public.edp_staff(),public.edp_screen_reader() from public,anon,authenticated;
grant execute on function public.edp_staff(),public.edp_screen_reader() to authenticated;
create policy edp_staff_read on public.edp_records for select to authenticated using ((select public.edp_staff()));
create policy edp_public_read on public.edp_showroom for select to anon,authenticated using (true);
create policy edp_monitor_read on public.edp_screen for select to authenticated using ((select public.edp_screen_reader()));
create policy edp_monitor_insert on public.edp_screen for insert to authenticated with check ((select public.edp_staff()));
create policy edp_monitor_update on public.edp_screen for update to authenticated using ((select public.edp_staff())) with check ((select public.edp_staff()));

-- Only this projection reaches visitors. The three editorial notes belong to the public vehicle description.
create function public.edp_project() returns trigger language plpgsql security definer set search_path='' as $$
declare allowed text[]; body jsonb; files text[];
begin
 if new.kind='vehicles' and new.doc->>'status' in ('published','reserved','sold') then
   allowed:=array['slug','status','make','model','year','body','colorHex','colorExt','colorInt','engine','power','transmission','gears','mileageKm','price','priceOnRequest','condition','restoration','highlights','notes','history','audio','photos','isNewManual','firstPublishedAt','publishedAt','country','fuel','tagline'];
 elsif new.kind='events' and new.doc->>'status'='published' then
   allowed:=array['title','date','time','place','description','link','status','image'];
 elsif new.kind='partners' and new.doc->'visible'='true'::jsonb then
   allowed:=array['name','category','description','website','logo','order','visible'];
 else
   delete from public.edp_showroom where id=new.id;
   return new;
 end if;
 select jsonb_object_agg(key,value) into body from jsonb_each(new.doc) where key=any(allowed);
 select coalesce(array_agg(distinct substr(v,5)),'{}') into files from (
   select p->>'src' v from jsonb_array_elements(coalesce(body->'photos','[]')) p
   union all select p->>'thumb' from jsonb_array_elements(coalesce(body->'photos','[]')) p
   union all select body#>>'{audio,src}' union all select body->>'logo' union all select body->>'image'
 ) keys where v ~ '^sbm:[0-9a-f-]{36}$';
 insert into public.edp_showroom(id,kind,doc,rev,media) values(new.id,new.kind,body,new.rev,files)
 on conflict(id) do update set doc=excluded.doc,kind=excluded.kind,rev=excluded.rev,media=excluded.media;
 return new;
end $$;
revoke all on function public.edp_project() from public,anon,authenticated;
create trigger edp_sync after insert or update on public.edp_records for each row execute function public.edp_project();

-- A stale revision cancels the entire batch. There is no client-side override.
create function public.edp_apply(changes jsonb) returns void language plpgsql security definer set search_path='' as $$
declare item jsonb; keyid text; k text; expected integer;
begin
 if not public.edp_staff() then raise exception 'forbidden' using errcode='42501';end if;
 if jsonb_typeof(changes) is distinct from 'array' or jsonb_array_length(changes)>500 then raise exception 'invalid batch';end if;
 for item in select value from jsonb_array_elements(changes) loop
   keyid:=item->>'id'; k:=item->>'kind';expected:=(item->>'rev')::integer;
   if item->'remove'='true'::jsonb then
     delete from public.edp_records where id=keyid and kind=k and rev=expected;
   elsif expected=0 then
     insert into public.edp_records(id,kind,doc) values(keyid,k,item->'doc');
   else
     update public.edp_records set doc=item->'doc',rev=rev+1,changed_at=now() where id=keyid and kind=k and rev=expected;
   end if;
   if not found then raise exception 'revision conflict' using errcode='40001'; end if;
 end loop;
end $$;
revoke all on function public.edp_apply(jsonb) from public,anon,authenticated;
grant execute on function public.edp_apply(jsonb) to authenticated;

-- Append-only public forms. Never trust a status, recipient, time, customer ID or kind in the form.
create function public.edp_request(category text,payload jsonb) returns void language plpgsql security definer set search_path='' as $$
declare mail text:=lower(btrim(payload->>'email')); docout jsonb; k text;
begin
 if category is null or category not in ('mandates','visits') or jsonb_typeof(payload) is distinct from 'object'
    or octet_length(payload::text)>16000 or coalesce(length(btrim(payload->>'name')),0) not between 1 and 150
    or mail is null or length(mail)>254 or mail !~ '^[^[:space:]@<>]+@[^[:space:]@<>]+[.][^[:space:]@<>]+$'
    or length(payload->>'message')>6000 then raise exception 'invalid request'; end if;
 for k in select jsonb_object_keys(payload) loop
   if jsonb_typeof(payload->k) not in ('number','string','null') then raise exception 'invalid field'; end if;
 end loop;
 perform pg_advisory_xact_lock(hashtext(mail));
 if (select count(*) from public.edp_records where kind in ('mandates','visits') and changed_at>now()-interval '10 minutes' and doc->>'email'=mail)>=5 then
   return;
 end if;
 docout:=jsonb_build_object('name',btrim(payload->>'name'),'email',mail,'phone',left(coalesce(payload->>'phone',''),60),
   'message',coalesce(payload->>'message',''),'createdAt',now(),'consentAt',now(),'status','new');
 if category='visits' then
   if not exists(select 1 from public.edp_showroom where kind='vehicles' and id=payload->>'vehicleId' and doc->>'status' in ('published','reserved')) then raise exception 'unavailable';end if;
   docout:=docout||jsonb_build_object('vehicleId',payload->>'vehicleId','preferred',left(payload->>'preferred',200));
 else
   if coalesce(length(btrim(payload->>'make')),0) not between 1 and 100 then raise exception 'invalid make'; end if;
   docout:=docout||jsonb_build_object('make',btrim(payload->>'make'),'model',left(coalesce(payload->>'model',''),150),
    'body',left(coalesce(payload->>'body',''),50),'linkedVehicleId',null,
    'yearFrom',nullif(payload->>'yearFrom','')::integer,'yearTo',nullif(payload->>'yearTo','')::integer,'budget',nullif(payload->>'budget','')::bigint);
 end if;
 insert into public.edp_records(id,kind,doc) values(gen_random_uuid()::text,category,docout);
end $$;
revoke all on function public.edp_request(text,jsonb) from public,anon,authenticated;
grant execute on function public.edp_request(text,jsonb) to anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('edp-garage','edp-garage',false,32000000,array['image/webp','image/jpeg','image/png','audio/mpeg','audio/mp4','audio/ogg','audio/webm','audio/wav','audio/x-wav','audio/aac','audio/x-m4a']),
 ('edp-display','edp-display',false,48000000,array['application/json']);
create policy edp_media_add on storage.objects for insert to authenticated with check (
  (select public.edp_staff()) and ((bucket_id='edp-garage' and name ~ '^[a-f0-9-]{36}$') or (bucket_id='edp-display' and name ~ '^[a-f0-9-]{36}[.]json$')));
create policy edp_staff_media on storage.objects for select to authenticated using (bucket_id in ('edp-garage','edp-display') and (select public.edp_staff()));
create policy edp_site_media on storage.objects for select to anon,authenticated using (
 bucket_id='edp-garage' and exists(select 1 from public.edp_showroom s where s.media @> array[storage.objects.name]));
create policy edp_monitor_file on storage.objects for select to authenticated using (
 bucket_id='edp-display' and exists(select 1 from public.edp_screen s where s.filename=storage.objects.name));
commit;
