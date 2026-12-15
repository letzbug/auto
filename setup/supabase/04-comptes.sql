-- Central Garage 5.1. Run once after 01-schema.sql, including on an existing v5.0 installation.
-- The contact form and albums work without bank permission. No user is authorised by this file.
begin;

create unique index if not exists edp_customer_number
 on public.edp_records (lower(btrim(doc->>'customerNo')))
 where kind='clients' and btrim(doc->>'customerNo')<>'';

create table if not exists public.edp_bank_users(
 uid uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.edp_client_accounts(
 client_id text primary key references public.edp_records(id) on delete cascade,
 doc jsonb not null check(jsonb_typeof(doc)='object' and octet_length(doc::text)<=4096),
 rev integer not null check(rev>0), modified timestamptz not null default now(), actor uuid
);
alter table public.edp_bank_users enable row level security;
alter table public.edp_client_accounts enable row level security;
revoke all on public.edp_bank_users, public.edp_client_accounts from public, anon, authenticated;

create or replace function public.edp_account_get(client text)
 returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not public.edp_staff() or not exists(select 1 from public.edp_bank_users where uid=auth.uid())
     or not exists(select 1 from public.edp_records where id=client and kind='clients') then
   raise exception 'forbidden' using errcode='42501';
 end if;
 select jsonb_build_object('rev',a.rev,'doc',a.doc) into result
 from public.edp_client_accounts a where a.client_id=client;
 return coalesce(result,'{"rev":0,"doc":{}}'::jsonb);
end $$;

create or replace function public.edp_account_save(client text, expected integer, payload jsonb)
 returns void language plpgsql security definer set search_path='' as $$
declare current_rev integer;
begin
 if not public.edp_staff() or not exists(select 1 from public.edp_bank_users where uid=auth.uid()) then
   raise exception 'forbidden' using errcode='42501';
 end if;
 perform 1 from public.edp_records where id=client and kind='clients' for update;
 if not found then raise exception 'forbidden' using errcode='42501';end if;
 select rev into current_rev from public.edp_client_accounts where client_id=client;
 if coalesce(current_rev,0) is distinct from expected then
   raise exception 'revision conflict' using errcode='40001';
 end if;
 if jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>4096 then
   raise exception 'invalid account';
 end if;
 if exists (select 1 from jsonb_each(payload) e where e.key not in ('bank','holder','iban','bic')
    or jsonb_typeof(e.value)<>'string' or length(payload->>e.key)>160)
   or (coalesce(payload->>'iban','')<>'' and payload->>'iban' !~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$')
   or (coalesce(payload->>'bic','')<>'' and payload->>'bic' !~ '^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$') then
   raise exception 'invalid account';
 end if;
 insert into public.edp_client_accounts(client_id,doc,rev,actor)
 values(client,payload,expected+1,auth.uid())
 on conflict(client_id) do update set doc=excluded.doc, rev=excluded.rev, modified=now(), actor=excluded.actor;
end $$;

revoke all on function public.edp_account_get(text),public.edp_account_save(text,integer,jsonb) from public,anon,authenticated;
grant execute on function public.edp_account_get(text),public.edp_account_save(text,integer,jsonb) to authenticated;
commit;
-- Separate opt-in as project owner (replace the placeholder with an existing staff user UUID).
-- insert into public.edp_bank_users (uid) values ('<UUID>'::uuid) on conflict do nothing;
-- To revoke access: delete from public.edp_bank_users where uid='<UUID>'::uuid;

