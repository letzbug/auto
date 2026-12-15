-- Optional. Install after 01-schema, then install the Edge Function and schedule.
begin;
create table public.edp_watch_clock (
 order_id text primary key references public.edp_records(id) on delete cascade,
 checked_at timestamptz not null default '-infinity', locked_until timestamptz not null default '-infinity'
);
alter table public.edp_watch_clock enable row level security;
revoke all on public.edp_watch_clock from public,anon,authenticated;
-- Claim up to four enabled mandates, oldest first. Five-minute lease on failure.
create function public.edp_watch_orders() returns table (job text,version integer,make text,model text,y1 text,y2 text)
language plpgsql security definer set search_path='' as $$
begin
 insert into public.edp_watch_clock(order_id)
 select r.id from public.edp_records r where r.kind='orders' and r.doc->'watch'='true'::jsonb
 on conflict do nothing;
 return query
 with selected as (
   select c.order_id from public.edp_watch_clock c join public.edp_records r on r.id=c.order_id
   where r.kind='orders' and r.doc->'watch'='true'::jsonb and r.doc->>'state' in ('Ouvert','En discussion')
   and c.checked_at<now()-interval '23 hours' and c.locked_until<now()
   order by c.checked_at,c.order_id limit 4 for update of c skip locked
 ), claimed as (
   update public.edp_watch_clock c set locked_until=now()+interval '5 minutes'
   from selected s where c.order_id=s.order_id returning c.order_id
 )
 select r.id,r.rev,r.doc->>'make',r.doc->>'model',r.doc->>'yearFrom',r.doc->>'yearTo'
 from claimed c join public.edp_records r on r.id=c.order_id;
end $$;
create function public.edp_watch_hit(job text,version integer,link text,headline text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if length(link)>1600 or link !~ '^https://[^/@[:space:]]+/' or coalesce(length(headline),0)=0 then return false;end if;
 perform 1 from public.edp_records r where r.id=job and r.rev=version and r.kind='orders'
 and r.doc->'watch'='true'::jsonb and r.doc->>'state' in ('Ouvert','En discussion') for update;
 if not found then return false;end if;
 insert into public.edp_records(id,kind,doc) values('hit_'||md5(job||'|'||link),'findings',
   jsonb_build_object('orderId',job,'title',left(headline,240),'url',link,'date',(now() at time zone 'Europe/Luxembourg')::date,
   'state','À vérifier','notes','','createdAt',now(),'origin','watch')) on conflict(id) do nothing;
 return found;
end $$;
create function public.edp_watch_done(job text) returns void language sql security definer set search_path='' as $$
 update public.edp_watch_clock set checked_at=now(),locked_until=now() where order_id=job
$$;
revoke all on function public.edp_watch_orders(),public.edp_watch_hit(text,integer,text,text),public.edp_watch_done(text) from public,anon,authenticated;
grant execute on function public.edp_watch_orders(),public.edp_watch_hit(text,integer,text,text),public.edp_watch_done(text) to service_role;
commit;
