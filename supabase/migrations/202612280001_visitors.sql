begin;
create schema portfolio_stats;
revoke all on schema portfolio_stats from public;
create role portfolio_tracker login noinherit;
grant usage on schema portfolio_stats to portfolio_tracker;

create table portfolio_stats.visitors (
  visitor uuid primary key,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  last_download timestamptz
);
create index on portfolio_stats.visitors(last_seen);
create table portfolio_stats.limits (
  bucket text primary key,
  expires timestamptz not null,
  requests int not null default 1,
  arrivals int not null default 0,
  downloads int not null default 0
);
create index on portfolio_stats.limits(expires);
create table portfolio_stats.totals (
  singleton boolean primary key default true check(singleton),
  visitors bigint not null default 0,
  downloads bigint not null default 0
);
insert into portfolio_stats.totals default values;
alter table portfolio_stats.visitors enable row level security;
alter table portfolio_stats.limits enable row level security;
alter table portfolio_stats.totals enable row level security;
revoke all on all tables in schema portfolio_stats from public, portfolio_tracker;

-- One transaction serializes admission per network and per browser.
create function portfolio_stats.record_event(id uuid, network text, download boolean)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  budget portfolio_stats.limits%rowtype;
  last_cv timestamptz;
  bucket_id text := network || ':' || floor(extract(epoch from now()) / 600)::text;
begin
  if id is null or network is null or length(network) <> 64 then return null; end if;
  delete from portfolio_stats.limits where expires < now();
  insert into portfolio_stats.limits as l(bucket,expires)
    values(bucket_id,now()+interval '10 minutes')
    on conflict (bucket) do update set requests=l.requests+1 where l.requests<600
    returning * into budget;
  if not found then return null; end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(id::text,0));
  select last_download into last_cv from portfolio_stats.visitors where visitor=id for update;
  if not found then
    if download or budget.arrivals>=12 then return null; end if;
    insert into portfolio_stats.visitors(visitor) values(id);
    update portfolio_stats.limits set arrivals=arrivals+1 where bucket=bucket_id;
    update portfolio_stats.totals set visitors=visitors+1;
  elsif download then
    if budget.downloads<30 and (last_cv is null or last_cv<=now()-interval '1 minute') then
      update portfolio_stats.visitors set last_download=now() where visitor=id;
      update portfolio_stats.limits set downloads=downloads+1 where bucket=bucket_id;
      update portfolio_stats.totals set downloads=downloads+1;
    end if;
  else
    update portfolio_stats.visitors set last_seen=now()
      where visitor=id and last_seen<now()-interval '10 seconds';
  end if;
  return (select visitors from portfolio_stats.totals);
end $$;
revoke all on function portfolio_stats.record_event(uuid,text,boolean) from public;
grant execute on function portfolio_stats.record_event(uuid,text,boolean) to portfolio_tracker;

-- Owner-only dashboard for the Supabase SQL editor.
create view portfolio_stats.summary with (security_invoker=true) as
select visitors as unique_visitors, downloads as cv_downloads,
  (select count(*) from portfolio_stats.visitors
   where last_seen > now()-interval '90 seconds') as active_visitors
from portfolio_stats.totals;
revoke all on portfolio_stats.summary from public, portfolio_tracker;
commit;
