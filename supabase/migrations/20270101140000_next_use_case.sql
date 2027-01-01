-- Next-use-case emails (owner, 1 Jan 2027): one email about the NEXT thing a person can do with what
-- they already use. workers/next-use-case/README.md.
create table if not exists public.next_use_case_log (
    id bigserial primary key,
    token text not null,
    play text not null,
    detail text,
    captured_at timestamptz not null default now()
);
create index if not exists next_use_case_log_token on public.next_use_case_log (token, captured_at desc);
alter table public.next_use_case_log enable row level security;

-- One row per person who is due a next-use-case email, with the play picked for them.
-- Active in the last 14 days, confirmed email (auth.users.confirmed_at, docs/email-verified-is-wrong.md),
-- never sent this play, nothing from this series in the last 14 days.
create or replace function public.next_use_case_candidates()
returns table (token text, email text, first_name text, play text, detail text, uses int, is_subscriber boolean)
language sql security definer set search_path = public, auth as $$
with u as (
    select lu.token, lu.email, lu.first_name, (lu.subscription_id is not null) as is_subscriber
    from linkfinderai_users lu
    join auth.users au on lower(au.email) = lower(lu.email) and au.confirmed_at is not null
    where lu.email is not null and lu.email like '%@%'
),
eh as (
    select user_id, type, source, count(*) n, max("timestamp") last_at
    from enrichment_history where "timestamp" > now() - interval '30 days' group by 1, 2, 3
),
act as (select user_id from eh group by 1 having max(last_at) > now() - interval '14 days'
        union select user_token from insta_finder_runs where created_at > now() - interval '14 days'
        union select user_token from lead_finder_runs where created_at > now() - interval '14 days' and user_token not like 'anon:%'),
ig_single as (select user_id, sum(n) n from eh where type in ('lead_full_name_to_instagram_url','instagram_profile_to_instagram_info','instagram_profile_to_email','instagram_profile_to_phone','phone_to_instagram_url') group by 1),
ig_export as (select user_token, count(*) n from insta_finder_runs where status = 'done' group by 1),
ig_email as (select distinct user_id from enrichment_history where type = 'instagram_profile_to_email'),
leads as (select user_token, count(*) n, bool_or(criteria->>'_kind' = 'salesnav') sn from lead_finder_runs where user_token not like 'anon:%' and status = 'done' group by 1),
li_top as (
    select distinct on (user_id) user_id, type, n from eh
    where source = 'app' and type ~ '^(lead_full_name|email|linkedin_profile|company_name|company_domain|linkedin_company)_to_'
    order by user_id, n desc
),
csv_any as (select user_id, array_agg(distinct type) types from csv_enrichment_batches group by 1),
api_any as (select distinct user_id from enrichment_history where source = 'api'),
picked as (
    select u.*,
        case
            when le.user_token is not null and not le.sn then 'leads_salesnav'
            when le.user_token is not null then 'leads_enrich'
            when ie.user_token is not null and iem.user_id is null then 'ig_emails'
            when isg.user_id is not null and ie.user_token is null then 'ig_export'
            when lt.user_id is not null and lt.n >= 2 and not (lt.type = any(coalesce(ca.types, '{}'))) then 'li_list'
            when ca.user_id is not null and aa.user_id is null then 'li_api'
        end as play,
        case when lt.user_id is not null then lt.type end as detail,
        coalesce(le.n, ie.n, isg.n, lt.n, 0)::int as uses
    from u
    join act on act.user_id = u.token
    left join leads le on le.user_token = u.token
    left join ig_export ie on ie.user_token = u.token
    left join ig_email iem on iem.user_id = u.token
    left join ig_single isg on isg.user_id = u.token
    left join li_top lt on lt.user_id = u.token
    left join csv_any ca on ca.user_id = u.token
    left join api_any aa on aa.user_id = u.token
)
select p.token, p.email, p.first_name, p.play, p.detail, p.uses, p.is_subscriber from picked p
where p.play is not null
  and not exists (select 1 from next_use_case_log l where l.token = p.token and (l.play = p.play or l.captured_at > now() - interval '14 days'));
$$;
revoke all on function public.next_use_case_candidates() from public, anon, authenticated;
