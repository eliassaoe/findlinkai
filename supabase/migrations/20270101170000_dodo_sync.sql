-- Dodo mirror (owner, 1 Jan 2027): read-only copy of Dodo subscriptions and payments, so churn, the
-- pack/subscription split and "who cancelled and what did they do" can be answered in SQL.
-- Filled by the edge function dodo-sync (GET calls only). RLS on, no policies: service role / SQL only.
create table if not exists public.dodo_subscriptions (
  subscription_id text primary key,
  status text,
  customer_id text,
  email text,
  product_id text,
  amount_cents integer,
  currency text,
  interval text,
  created_at timestamptz,
  cancelled_at timestamptz,
  next_billing_date timestamptz,
  raw jsonb,
  synced_at timestamptz default now()
);
create table if not exists public.dodo_payments (
  payment_id text primary key,
  status text,
  customer_id text,
  email text,
  subscription_id text,
  product_ids text[],
  total_cents integer,
  currency text,
  created_at timestamptz,
  raw jsonb,
  synced_at timestamptz default now()
);
alter table public.dodo_subscriptions enable row level security;
alter table public.dodo_payments enable row level security;
create index if not exists dodo_subscriptions_email on public.dodo_subscriptions (lower(email));
create index if not exists dodo_payments_email on public.dodo_payments (lower(email));

create table if not exists public.dodo_sync_config (key text primary key, value text not null);
alter table public.dodo_sync_config enable row level security;
insert into public.dodo_sync_config (key, value) values ('run_token', encode(gen_random_bytes(24), 'hex')) on conflict (key) do nothing;
