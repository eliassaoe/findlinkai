-- Campaign clone (workers/campaign-clone): applied 10 Dec 2026 through the Supabase MCP (apply_migration), not db push.
create table if not exists public.clone_campaigns (
  id text primary key,
  explee_campaign_id integer not null,
  client text,
  armed boolean not null default false,
  budget_credits numeric not null default 0,
  daily_target integer not null default 0,
  state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.clone_leads (
  id uuid primary key default gen_random_uuid(),
  clone_id text not null references public.clone_campaigns(id) on delete cascade,
  person_key text not null,
  explee_person_id text,
  first_name text, last_name text, title text, linkedin_url text,
  company_name text, company_domain text, company_city text,
  email text, email_check text,
  subject1 text, body1 text,
  stage text not null default 'new',
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clone_id, person_key)
);
create index if not exists clone_leads_stage on public.clone_leads (clone_id, stage);
alter table public.clone_campaigns enable row level security;
alter table public.clone_leads enable row level security;
