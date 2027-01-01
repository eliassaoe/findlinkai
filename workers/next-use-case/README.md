# Next-use-case emails (owner, 1 Jan 2027)

"Envoyer un email personnalisé à ce que la personne utilise dans notre outil." One email per person about the
NEXT thing they can do with what they already use, never a generic newsletter.

## The plays (priority order, one per person)

| Play | Who | Email | Button |
| --- | --- | --- | --- |
| `leads_salesnav` | ran Export Leads, never from a Sales Navigator link | Export Leads takes Sales Navigator links | `/lead-search?src=sn` |
| `leads_enrich` | ran Export Leads from Sales Navigator | add phone numbers to the list | `/app?action=bulk&pair=linkedin_profile__phone` |
| `ig_emails` | ran an Instagram export, never an Instagram email lookup | emails for the accounts you exported | `/insta-finder?tool=email` |
| `ig_export` | single Instagram lookups, no export | whole audiences: followers, likers, hashtags | `/insta-exports?tool=followers` |
| `li_list` | runs one LinkFinder lookup (e.g. email → LinkedIn) ≥2 times in 30 days, never as a CSV | "your email → LinkedIn profile lookups, a whole list at once" | `/app?action=bulk&pair=<that lookup>` opens list mode on it |
| `li_api` | has run CSV lists, never the API | Sheets add-on, API, MCP | `/app?action=api` |

Dry run on 1 Jan 2027: 128 people due (li_list 81, ig_export 23, li_api 22, leads_salesnav 2).

## Pieces
- SQL `next_use_case_candidates()` (migration `20270101140000_next_use_case.sql`): active in the last 14 days,
  confirmed email (`auth.users.confirmed_at`, docs/email-verified-is-wrong.md), a play they never got, nothing
  from this series in the last 14 days. `next_use_case_log` records every capture.
- Edge function `next-use-case`: writes the copy per play and captures `next_use_case_due` to PostHog
  (distinct_id = app token, `$set.email`). `{mode:'dry'}` (default) returns counts and 10 samples, no emails;
  `{mode:'run'}` captures and logs. Auth: header `x-run-token` = `next_use_case_config.run_token` (RLS table,
  read in SQL only; never in git or chat).
- PostHog workflow **32. Next use case** (`01a2d167-a72a-0000-ec28-9a6e9f7c55a2`, DRAFT): prints the event's
  subject / body_1 / button / body_2; once per person per 14 days. Payload: `python3 workflow.py`.
- App deep links added for it: `/app?action=bulk&pair=input__output`, `/app?action=api`.

## To switch it on (owner)
1. Open workflow 32, Test run, enable.
2. Then schedule the weekly run (Tuesdays 9:00 Paris):
```sql
select cron.schedule('next-use-case-weekly', '0 8 * * 2', $job$
  select net.http_post(url := 'https://snxhsboboatjywgwdeds.supabase.co/functions/v1/next-use-case',
    body := '{"mode":"run"}'::jsonb,
    headers := jsonb_build_object('Content-Type','application/json','x-run-token',
      (select value from public.next_use_case_config where key = 'run_token')),
    timeout_milliseconds := 60000);
$job$);
```
Do not schedule before the workflow is enabled: a run logs people as done even when the draft sends nothing.
