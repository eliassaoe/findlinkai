-- Insta Finder AI (29 Dec 2026): list exports (followers, following, post
-- commenters, post likers, hashtag posters, keyword account search) and the
-- charged name -> Instagram lookup. Edge function `insta-finder`.
-- docs/insta-finder.md. Service role only: RLS on, no policies.

create table if not exists public.insta_finder_runs (
    id uuid primary key default gen_random_uuid(),
    user_token text not null,
    kind text not null,
    input jsonb not null default '{}'::jsonb,
    max_items integer not null default 0,
    credits_reserved numeric not null default 0,
    credits_charged numeric,
    status text not null default 'starting',
    apify_run_id text,
    dataset_id text,
    items jsonb,
    items_count integer,
    error text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists insta_finder_runs_user_idx on public.insta_finder_runs (user_token, created_at desc);
alter table public.insta_finder_runs enable row level security;

-- Values the function needs that must not sit in this public repo
-- (e.g. key 'name_webhook_url'). Filled by hand in SQL.
create table if not exists public.insta_finder_config (
    key text primary key,
    value text not null
);
alter table public.insta_finder_config enable row level security;

-- Contact lookups (email / phone) are cached per username so the same account
-- is never paid for twice at the provider (owner rule, 4 Dec 2026). 30 days.
create table if not exists public.insta_contact_cache (
    username text primary key,
    data jsonb not null,
    fetched_at timestamptz not null default now()
);
alter table public.insta_contact_cache enable row level security;
