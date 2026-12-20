-- Rate limiting for the public analyze-image Edge Function.
-- analyze-image runs with verify_jwt disabled (guest captures), so without a
-- cap anyone who finds the URL can spend the Anthropic budget. The function
-- calls consume_analysis_quota() with the service role before every model call.

create table if not exists public.analysis_rate_limits (
  bucket       text        not null,
  window_start timestamptz not null,
  hits         integer     not null default 0,
  primary key (bucket, window_start)
);

alter table public.analysis_rate_limits enable row level security;
-- No policies: only the service role (which bypasses RLS) touches this table.

create or replace function public.consume_analysis_quota(
  p_bucket text,
  p_limit integer,
  p_window_seconds integer
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  insert into analysis_rate_limits (bucket, window_start, hits)
  values (p_bucket, v_window, 1)
  on conflict (bucket, window_start) do update set hits = analysis_rate_limits.hits + 1
  returning hits into v_hits;

  -- Opportunistic cleanup of old windows.
  delete from analysis_rate_limits where window_start < now() - interval '2 days';

  return v_hits <= p_limit;
end;
$$;

revoke all on function public.consume_analysis_quota(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_analysis_quota(text, integer, integer) to service_role;
