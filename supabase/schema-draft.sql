-- =========================================================================
-- EAU DE PÉTROLE — Datenbank-ENTWURF für Phase B (Supabase / Postgres)
-- !! Nicht getestet. Vor Einsatz prüfen, migrieren und RLS-Tests schreiben. !!
-- Grundsätze: interne Daten in eigener Tabelle, RLS überall, minimale GRANTs.
-- =========================================================================

create type vehicle_status as enum ('draft','published','reserved','sold','archived');
create type note_source as enum ('luca','documented','previous-owner');

-- Rolle des Personals: auth.users.raw_app_meta_data ->> 'role' = 'staff'
create or replace function is_staff() returns boolean language sql stable as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'staff', false)
$$;

create table vehicles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  status vehicle_status not null default 'draft',
  make text not null, model text not null, year int, body text,
  color_ext text, color_int text, color_hex text,
  engine text, power text, transmission text, gears text, mileage_km int,
  price numeric(12,0), price_on_request boolean not null default false,
  condition text, restoration text, highlights text[] default '{}',
  notes jsonb not null default '{}'::jsonb,        -- {tete:{text,source}, coeur:{...}, fond:{...}, lang...}
  history jsonb not null default '[]'::jsonb,      -- [{year,text,source}]
  audio_path text, audio_transcript text,
  is_new_manual boolean not null default false,
  first_published_at timestamptz, published_at timestamptz, notified_at timestamptz, sold_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- Interne Angaben: KEINE öffentliche Policy, kein anon-GRANT.
create table vehicle_private (
  vehicle_id uuid primary key references vehicles(id) on delete cascade,
  purchase_price numeric(12,0), supplier text, notes text
);

create table vehicle_media (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  path_web text not null, path_thumb text not null, angle text, position int not null default 0,
  created_at timestamptz not null default now()
);

create table mandates (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  name text not null, email text not null, phone text,
  make text not null, model text, year_from int, year_to int, budget numeric(12,0), body text, message text,
  status text not null default 'new' check (status in ('new','progress','proposed','closed')),
  linked_vehicle_id uuid references vehicles(id) on delete set null,
  consent_at timestamptz not null, consent_version text not null
);

create table visit_requests (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  vehicle_id uuid references vehicles(id) on delete set null,
  name text not null, email text not null, phone text, preferred text, message text,
  status text not null default 'new', consent_at timestamptz not null, consent_version text not null
);

create table alerts (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  email text not null, criteria jsonb not null,            -- {all:true} | {make,model,yearFrom,yearTo,priceMax}
  status text not null default 'pending' check (status in ('pending','confirmed','inactive')),
  token_hash text not null,                                 -- Token nur gehasht speichern
  consent_at timestamptz not null, consent_version text not null, confirmed_at timestamptz, last_notified_at timestamptz
);

create table outbox (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  kind text not null check (kind in ('confirm','match')), alert_id uuid references alerts(id) on delete set null,
  vehicle_id uuid references vehicles(id) on delete set null, to_email text,
  dedup_key text unique not null,                            -- verhindert Doppelversand
  status text not null default 'queued', provider_id text, error text, sent_at timestamptz
);

create table events (
  id uuid primary key default gen_random_uuid(), title text not null, date date not null, time text,
  place text, description text, link text, image_path text,
  status text not null default 'draft' check (status in ('draft','published','cancelled'))
);

create table partners (
  id uuid primary key default gen_random_uuid(), name text not null, category text, description text,
  website text, logo_path text, position int not null default 0, visible boolean not null default true
);

-- Datensparsame Suchereignisse (Einwilligungsfrage klären, siehe docs/04-ARCHITEKTUR.md)
create table search_events (
  id bigint generated always as identity primary key, ts timestamptz not null default now(),
  visitor_hash text, make text, model text, year_from int, year_to int, price_max numeric(12,0), result_count int
);

create table audit_log (
  id bigint generated always as identity primary key, ts timestamptz not null default now(),
  user_id uuid, action text not null, target text, detail jsonb
);

-- ---------- RLS ----------
alter table vehicles enable row level security;
alter table vehicle_private enable row level security;
alter table vehicle_media enable row level security;
alter table mandates enable row level security;
alter table visit_requests enable row level security;
alter table alerts enable row level security;
alter table outbox enable row level security;
alter table events enable row level security;
alter table partners enable row level security;
alter table search_events enable row level security;
alter table audit_log enable row level security;

create policy pub_read_vehicles on vehicles for select to anon, authenticated
  using (status in ('published','reserved','sold'));
create policy staff_all_vehicles on vehicles for all to authenticated using (is_staff()) with check (is_staff());
create policy staff_all_private on vehicle_private for all to authenticated using (is_staff()) with check (is_staff());
create policy pub_read_media on vehicle_media for select to anon, authenticated
  using (exists (select 1 from vehicles v where v.id = vehicle_id and v.status in ('published','reserved','sold')));
create policy staff_all_media on vehicle_media for all to authenticated using (is_staff()) with check (is_staff());
create policy pub_read_events on events for select to anon, authenticated using (status = 'published');
create policy staff_all_events on events for all to authenticated using (is_staff()) with check (is_staff());
create policy pub_read_partners on partners for select to anon, authenticated using (visible);
create policy staff_all_partners on partners for all to authenticated using (is_staff()) with check (is_staff());
-- Formulare (mandates, visit_requests, alerts, search_events) schreibt NUR der Worker mit Service-Key.
create policy staff_read_mandates on mandates for all to authenticated using (is_staff()) with check (is_staff());
create policy staff_read_visits on visit_requests for all to authenticated using (is_staff()) with check (is_staff());
create policy staff_read_alerts on alerts for all to authenticated using (is_staff()) with check (is_staff());
create policy staff_read_outbox on outbox for select to authenticated using (is_staff());
create policy staff_read_search on search_events for select to authenticated using (is_staff());
create policy staff_read_audit on audit_log for select to authenticated using (is_staff());

-- ---------- Minimale GRANTs ----------
revoke all on all tables in schema public from anon, authenticated;
grant select on vehicles, vehicle_media, events, partners to anon, authenticated;
grant select, insert, update, delete on vehicles, vehicle_private, vehicle_media, events, partners,
  mandates, visit_requests, alerts to authenticated;   -- durch RLS auf staff begrenzt
grant select on outbox, search_events, audit_log to authenticated;
-- vehicle_private: bewusst KEIN Grant an anon.

-- Öffentliche Felder explizit (verhindert, dass neue interne Spalten versehentlich herausgegeben werden)
create view public_vehicles with (security_invoker = on) as
  select id, slug, status, make, model, year, body, color_ext, color_int, color_hex, engine, power, transmission, gears,
         mileage_km, case when price_on_request then null else price end as price, price_on_request, condition, restoration,
         highlights, notes, history, audio_path, audio_transcript, is_new_manual, first_published_at, published_at
  from vehicles where status in ('published','reserved','sold');
grant select on public_vehicles to anon, authenticated;
