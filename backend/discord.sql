-- Only future public news gets queued. No previous release or private push jobs.
begin;
create table if not exists public.rfl_discord_target (
  singleton boolean primary key default true check(singleton),
  guild_id text not null check (guild_id ~ '^[0-9]{17,20}$'),
  channel_id text not null check (channel_id ~ '^[0-9]{17,20}$')
);
alter table public.rfl_discord_target enable row level security;
revoke all on public.rfl_discord_target from public,anon,authenticated,service_role;
grant select on public.rfl_discord_target to service_role;
create table if not exists public.rfl_discord_outbox (
  news_id text primary key references public.rfl_push_news(id) on delete cascade,
  queued_at timestamptz not null default now(),
  next_attempt timestamptz not null default now(),
  attempts integer not null default 0,
  state text not null default 'pending',
  message_id text
);
alter table public.rfl_discord_outbox add column if not exists mentioned_everyone boolean;
alter table public.rfl_discord_outbox enable row level security;
revoke all on public.rfl_discord_outbox from public,anon,authenticated;
grant select,insert,update on public.rfl_discord_outbox to service_role;
create or replace function public.rfl_discord_enqueue() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  insert into public.rfl_discord_outbox(news_id) values(new.id) on conflict do nothing;
  return new;
end $$;
create or replace trigger rfl_discord_new after insert on public.rfl_push_news
for each row execute function public.rfl_discord_enqueue();

create or replace function public.rfl_discord_claim()
returns setof public.rfl_discord_outbox language sql security invoker set search_path='' as $$
  update public.rfl_discord_outbox set state='sending',attempts=attempts+1,next_attempt=now()+interval '2 minutes'
  where news_id=(
    select news_id from public.rfl_discord_outbox
    where state in ('pending','retry','sending') and attempts<6 and next_attempt<=now()
      and queued_at>now()-interval '2 days' order by queued_at for update skip locked limit 1
  ) returning *
$$;
revoke all on function public.rfl_discord_enqueue(),public.rfl_discord_claim() from public,anon,authenticated;
grant execute on function public.rfl_discord_enqueue(),public.rfl_discord_claim() to service_role;
-- Call only when an update is waiting. The shared scheduler token never leaves Supabase.
select cron.schedule('rfl-discord-updates','* * * * *',$cron$
  select net.http_post(url:='https://wecrosfultwswyswwkwt.supabase.co/functions/v1/rfl-discord',
    headers:=jsonb_build_object('Content-Type','application/json','x-rfl-worker',(select worker_token from public.rfl_push_config where id=1)),
    body:='{}'::jsonb,timeout_milliseconds:=40000)
  where exists(select 1 from public.rfl_discord_outbox where state in ('pending','retry','sending')
    and attempts<6 and next_attempt<=now() and queued_at>now()-interval '2 days');
$cron$);
commit;
