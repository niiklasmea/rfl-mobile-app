-- Only the account Edge Function uses these RPCs. No password storage here.
begin;
create schema if not exists rfl_private;
revoke all on schema rfl_private from public, anon, authenticated;
grant usage on schema rfl_private to service_role;
grant select(user_id,username) on public.rfl_profiles to service_role;
create table if not exists rfl_private.recovery (
  user_id uuid primary key references auth.users(id) on delete cascade,
  digest text not null unique check (digest ~ '^[0-9a-f]{64}$')
);
create table if not exists rfl_private.limits (
  bucket text primary key,
  expires timestamptz not null,
  attempts integer not null
);
alter table rfl_private.recovery enable row level security;
alter table rfl_private.limits enable row level security;
revoke all on rfl_private.recovery, rfl_private.limits from public, anon, authenticated;
grant select,insert,update,delete on rfl_private.recovery,rfl_private.limits to service_role;

create or replace function public.rfl_account_limit(p_bucket text,p_max integer,p_seconds integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare hits integer;
begin
  delete from rfl_private.limits where expires < now();
  insert into rfl_private.limits as l values(p_bucket,now()+make_interval(secs=>p_seconds),1)
  on conflict(bucket) do update set attempts=l.attempts+1
  returning attempts into hits;
  return hits<=p_max;
end;
$$;
create or replace function public.rfl_account_code(p_uid uuid,p_digest text)
returns void language sql security invoker set search_path = '' as $$
  insert into rfl_private.recovery(user_id,digest) values(p_uid,p_digest)
  on conflict(user_id) do update set digest=excluded.digest;
$$;
create or replace function public.rfl_account_consume(p_uid uuid,p_digest text)
returns boolean language sql security invoker set search_path = '' as $$
  with used as (
    delete from rfl_private.recovery where user_id=p_uid and digest=p_digest returning user_id
  ) select exists(select 1 from used);
$$;
create or replace function public.rfl_account_has_code(p_uid uuid)
returns boolean language sql stable security invoker set search_path = '' as $$
  select exists(select 1 from rfl_private.recovery where user_id=p_uid);
$$;
revoke all on function public.rfl_account_limit(text,integer,integer),public.rfl_account_code(uuid,text),public.rfl_account_consume(uuid,text),public.rfl_account_has_code(uuid) from public,anon,authenticated;
grant execute on function public.rfl_account_limit(text,integer,integer),public.rfl_account_code(uuid,text),public.rfl_account_consume(uuid,text),public.rfl_account_has_code(uuid) to service_role;
create or replace function public.rfl_account_restore(p_uid uuid,p_digest text)
returns void language sql security invoker set search_path = '' as $$
  insert into rfl_private.recovery(user_id,digest) values(p_uid,p_digest)
  on conflict(user_id) do nothing;
$$;
revoke all on function public.rfl_account_restore(uuid,text) from public,anon,authenticated;
grant execute on function public.rfl_account_restore(uuid,text) to service_role;
commit;
