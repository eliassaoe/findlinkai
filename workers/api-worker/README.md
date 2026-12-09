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

**Status:** fix written and tested here; **not deployed yet** (needs the paste
above). After deploying, check: a call with a made-up key must return 401/403
with n8n's message, not 500.
