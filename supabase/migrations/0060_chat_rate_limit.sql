-- Renovision AnA — hard rate limit on the public AI estimator (/api/chat).
--
-- Every message sent to the estimator is a paid call to the AI model, and the
-- endpoint is open to anyone. The owner asked (19 Dec 2026) for a hard limit so
-- a bot or a curious visitor can't run up the bill.
--
-- One row per counted event. `bucket` names what is counted and for whom:
-- "msg:<hmac of the visitor's IP>" for messages, "est:<hmac>" for finished
-- estimates, "unlock:<hmac>" for email unlocks, and "global:day" for the
-- sitewide message cap. The raw IP is never stored.
-- Rows older than two days are deleted as new ones come in, so the table stays
-- small without a cron.

create table if not exists public.chat_rate_hits (
  id bigint generated always as identity primary key,
  bucket text not null,
  hit_at timestamptz not null default now()
);

create index if not exists chat_rate_hits_bucket_idx
  on public.chat_rate_hits (bucket, hit_at);
create index if not exists chat_rate_hits_hit_at_idx
  on public.chat_rate_hits (hit_at);

alter table public.chat_rate_hits enable row level security;
grant all on public.chat_rate_hits to service_role;

-- Count-and-record in one call. Returns 0 when the message is allowed (and the
-- hit is recorded), otherwise the number of seconds until a slot frees up.
-- The advisory lock makes two simultaneous requests from the same bucket queue
-- up instead of both reading "one slot left" and both getting in.
create or replace function public.chat_rate_limit_hit(
  p_bucket text,
  p_window_seconds integer,
  p_limit integer
) returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_since timestamptz := now() - make_interval(secs => p_window_seconds);
  v_count integer;
  v_oldest timestamptz;
begin
  perform pg_advisory_xact_lock(hashtext(p_bucket));

  delete from public.chat_rate_hits where hit_at < now() - interval '2 days';

  select count(*), min(hit_at) into v_count, v_oldest
  from public.chat_rate_hits
  where bucket = p_bucket and hit_at >= v_since;

  if v_count >= p_limit then
    return greatest(
      1,
      ceil(extract(epoch from (v_oldest + make_interval(secs => p_window_seconds) - now())))::integer
    );
  end if;

  insert into public.chat_rate_hits (bucket) values (p_bucket);
  return 0;
end;
$$;

revoke all on function public.chat_rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.chat_rate_limit_hit(text, integer, integer) to service_role;

notify pgrst, 'reload schema';

-- Read-only count for a bucket, used to see how many estimates a visitor has
-- already had today without recording anything.
create or replace function public.chat_rate_count(
  p_bucket text,
  p_window_seconds integer
) returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer
  from public.chat_rate_hits
  where bucket = p_bucket and hit_at >= now() - make_interval(secs => p_window_seconds);
$$;

revoke all on function public.chat_rate_count(text, integer) from public, anon, authenticated;
grant execute on function public.chat_rate_count(text, integer) to service_role;

notify pgrst, 'reload schema';
