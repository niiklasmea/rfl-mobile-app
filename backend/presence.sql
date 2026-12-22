begin;
create table if not exists public.rfl_bot_presence(
  singleton boolean primary key default true check(singleton),
  lease uuid, until_at timestamptz not null default now(),
  sid text, gateway text, seq bigint, last_seen timestamptz,
  state text not null default 'starting',
  starts integer not null default 0, resumes integer not null default 0,
  last_start timestamptz
);
alter table public.rfl_bot_presence enable row level security;
revoke all on public.rfl_bot_presence from public,anon,authenticated;
grant select,update on public.rfl_bot_presence to service_role;
insert into public.rfl_bot_presence(singleton) values(true) on conflict do nothing;
create or replace function public.rfl_presence_claim() returns setof public.rfl_bot_presence
language sql security invoker set search_path='' as $$
  update public.rfl_bot_presence set lease=gen_random_uuid(),until_at=now()+interval '120 seconds',state='connecting'
  where singleton and until_at<=now() and state<>'stopped'
    and (sid is not null or last_start is null or last_start<now()-interval '4 minutes')
  returning *
$$;
revoke all on function public.rfl_presence_claim() from public,anon,authenticated;
grant execute on function public.rfl_presence_claim() to service_role;
select cron.schedule('rfl-discord-presence','10 seconds',$worker$
  select net.http_post(url:='https://wecrosfultwswyswwkwt.supabase.co/functions/v1/rfl-presence',headers:=jsonb_build_object('Content-Type','application/json','x-rfl-worker',(select worker_token from public.rfl_push_config where id=1)),body:='{}'::jsonb,timeout_milliseconds:=20000) as id
  where exists(select 1 from public.rfl_bot_presence where singleton and until_at<=now() and state<>'stopped'
    and (sid is not null or last_start is null or last_start<now()-interval '4 minutes'));
$worker$);
commit;
