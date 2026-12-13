-- Audience bonus (owner, 8 Dec 2026): anyone who signs up through a partner's link gets 500 extra free
-- credits, so the partner has something concrete to tell their audience ("my link = 500 bonus credits").
-- Applied with the Supabase MCP (apply_migration), never `supabase db push`.
--
-- Granted by the database, not the browser: when the referral worker writes the attribution row.
-- Guards: the attribution is not flagged (same-domain / self-referral), the account is new (created in the
-- last 7 days, so an existing user clicking a link later gets nothing), and the account started with credits
-- (13 Dec 2026: now credits >= 50, the allowlist grant; non-allowlist countries start at 25 and get nothing). One grant per account, ever.

create table if not exists public.referral_audience_bonus (
  referred_email text primary key,
  code text,
  credits numeric not null,
  granted_at timestamptz not null default now()
);
alter table public.referral_audience_bonus enable row level security;

create or replace function public.grant_referral_audience_bonus() returns trigger
language plpgsql security definer set search_path = public as $$
declare bonus constant numeric := 500; n int;
begin
  if new.flagged_reason is not null or new.referred_email is null then return new; end if;
  if exists (select 1 from referral_audience_bonus where referred_email = lower(new.referred_email)) then return new; end if;
  update linkfinderai_users set credits = coalesce(credits, 0) + bonus
   where lower(email) = lower(new.referred_email)
     and created_at > now() - interval '7 days'
     and coalesce(credits, 0) >= 50;
  get diagnostics n = row_count;
  if n > 0 then
    insert into referral_audience_bonus(referred_email, code, credits) values (lower(new.referred_email), new.code, bonus);
  end if;
  return new;
end $$;

drop trigger if exists referral_audience_bonus_trg on public.referral_attributions;
create trigger referral_audience_bonus_trg after insert on public.referral_attributions
  for each row execute function public.grant_referral_audience_bonus();
