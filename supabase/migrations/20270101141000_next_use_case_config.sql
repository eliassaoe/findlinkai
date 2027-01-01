-- Run token for the next-use-case edge function (generated in the database, never in git).
create table if not exists public.next_use_case_config (key text primary key, value text not null);
alter table public.next_use_case_config enable row level security;
insert into public.next_use_case_config (key, value) values ('run_token', encode(gen_random_bytes(24), 'hex')) on conflict (key) do nothing;
