-- Applied through MCP on 1 Jan 2027 (docs/billing-recovery.md). Custom-size credit packs + billing event log.
create table if not exists public.billing_config (key text primary key, value text not null);
alter table public.billing_config enable row level security;
insert into public.billing_config (key, value) values ('run_token', encode(gen_random_bytes(24), 'hex')) on conflict (key) do nothing;
create table if not exists public.custom_credit_orders (
  session_id text primary key, user_token text not null, credits integer not null, amount_cents integer not null,
  reason text, created_at timestamptz default now());
alter table public.custom_credit_orders enable row level security;
create table if not exists public.custom_credit_grants (
  payment_id text primary key, user_token text not null, credits integer not null, amount_cents integer,
  granted_at timestamptz default now());
alter table public.custom_credit_grants enable row level security;
create table if not exists public.billing_events_log (
  key text primary key, event text not null, user_token text, created_at timestamptz default now());
alter table public.billing_events_log enable row level security;
create or replace function public.grant_custom_credits(p_payment_id text, p_token text, p_credits integer, p_amount integer)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into custom_credit_grants(payment_id, user_token, credits, amount_cents) values (p_payment_id, p_token, p_credits, p_amount);
  -- total_credit is a generated column (credits + protected_credits): never set it.
  update linkfinderai_users set protected_credits = coalesce(protected_credits,0) + p_credits, is_unlimited = true where token = p_token;
  if not found then raise exception 'no user for token'; end if;
  return true;
exception when unique_violation then return false;
end $$;
revoke all on function public.grant_custom_credits(text,text,integer,integer) from public, anon, authenticated;
grant execute on function public.grant_custom_credits(text,text,integer,integer) to service_role;
-- Crons (pg_cron): dodo-sync-15min (*/15), billing-grant-5min (*/5).
