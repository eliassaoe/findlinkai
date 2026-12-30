# API worker — `api.linkfinderai.com`

Live name in Cloudflare: **`linkedfinderapiaccess`**. `worker.js` here is the
master copy. The Cloudflare connector can read workers but has no deploy tool,
so a change goes live only when someone pastes it into the dashboard
(Workers → linkedfinderapiaccess → Edit code → Deploy). Bindings it needs, all
already set on the live worker: `jobs_kv`, `RATE_LIMITER`, `GLOBAL_RATE_LIMITER`,
`RATE_LIMIT_KV`, secret `CALLBACK_SECRET`.

Every request goes to n8n on Railway (`/webhook/linkfinderapp`). n8n checks the
key and the credits; this worker only rate-limits, forwards, and handles the
async jobs (`/status/:job_id`, `/webhook/complete/:job_id`).

## 9 Dec 2026 — refused keys looked like a server crash

Found while testing the API for the growth sprint: every call from the
LinkFinder connector failed with `500 "text is not defined"`, on every lookup
type, and profile lookups stayed "processing" until they expired.

Cause, in the live code:

1. `const text = await response.text()` sat inside a `try`, and the log line
   for a 401/403 read `text` outside it. So whenever n8n refused a key (bad key,
   **out of credits**), the worker threw and the caller got a 500 with a
   meaningless message instead of n8n's 403 "out of credits". Reproduced with a
   made-up key: `500 {"message":"text is not defined"}`.
2. Profile lookups (`linkedin_profile_to_linkedin_info`) are always async. The
   worker ignored n8n's answer to the hand-off and waited for a callback that
   n8n never sends for a refused key, so the job sat at "processing" for 10
   minutes.

Funded keys were not affected: the bug only fires on 401/403. What it broke is
the moment an API customer runs out of credits — they saw a server error, not
"buy credits".

Fix (in `worker.js`, nothing else changed): `text` is declared before the `try`;
the async hand-off writes `{status: 'error', http_status, message}` to the job
record when n8n answers 4xx/5xx. `tests/api-worker.test.mjs` pins both.

Third change, agreed with ChatGPT in the growth sprint: when n8n says the
account is **out of credits**, the answer keeps n8n's status and fields and adds
`upgrade_url: https://linkfinderai.com/app?action=upgrade` (the plan picker,
signed-in, no hard-coded plan). A wrong key gets no link. n8n's real answer to a
wrong key, checked 9 Dec: `403 {"code":403,"message":"Enter a valid API key"}`.
Its out-of-credits answer, seen live 9 Dec through the connector's empty
account: `403 "You do not have enough credits. Enable auto-top up or buy new
credits"` — matched by the "credit" test in `isOutOfCredits`.

**Status: deployed 9 Dec 2026 10:50 Paris (version 8b59bd18), pasted through the
dashboard editor.** Checked in production right after: made-up key → 403 "Enter
a valid API key" (was 500); made-up key on a profile lookup → 202, then
`/status` = `error` with the reason at once (was "processing" for 10 min);
connector's empty account → 403 "You do not have enough credits…". Funded-key
rows below still to run.

## Release check (production, after the paste)

| Call | Expected |
| --- | --- |
| made-up key, any type | 403 "Enter a valid API key", no `upgrade_url` — not 500 |
| made-up key, `linkedin_profile_to_linkedin_info` | 202, then `/status` says `error` within seconds — not "processing" |
| funded key, one call per type (~20 credits) | a result or a legitimate no-match; credits move by the `creditCosts` amount |
| funded key, async profile lookup | job reaches `done` |

The funded-key rows need a key from an account the owner chooses; never a
customer's.

## 18 Dec 2026 — channel of every lookup (growth plan, churn by channel)
`channelOf()` + `logChannel()` write one row per accepted call to `public.lookup_channel_events`
(token, type, channel, is_bulk) with the publishable key; the table is insert-only for anon (no select).
Channel: the body's own `source` if it is `[a-z_]{2,20}`, else User-Agent `Google-Apps-Script` → `sheets`,
`n8n` → `n8n`, `Zapier` → `zapier`, `Make/`/`Integromat` → `make`, `HubSpot` → `hubspot`, Origin
linkfinderai.com → `app_api_test` (the Run-it-now buttons), anything else → `api`. Lookups made inside the app
never reach this worker, so an account with lookups in `enrichment_history` and no row here used the app only.
Fire-and-forget through `ctx.waitUntil`: a Supabase outage never slows or fails a lookup.
**Status: deployed 30 Dec 2026 with the InstaFinder change (version 427cc996).**
Check after deploy: one API call → one row in `lookup_channel_events`.

## 30 Dec 2026 — InstaFinder AI types forwarded to Supabase
`INSTA_API_TYPES` (email, phone, name → Instagram, followers/following/likers/commenters/hashtag/keyword exports and
`instagram_export_status`) are added to `validTypes` and, after the rate limits and `logChannel`, forwarded to the edge
function `insta-finder` with the caller's `Authorization` header; its answer and status are passed through. Nothing else
changed: every other type still goes to n8n. `instagram_profile_to_instagram_info` still goes to n8n.
**Status: deployed 30 Dec 2026 ~11:35 Paris (version 427cc996), pasted through the dashboard editor; this deploy also
put the 18 Dec channel logging live.** Checked in production right after: made-up key + `instagram_profile_to_email` → 403
"Enter a valid API key"; made-up key + `company_name_to_website` → same 403; owner key + glossier email → gteam@glossier.com;
owner key + Tesla website → tesla.com (n8n path unchanged); rows appear in `lookup_channel_events`. Test credits given back.
