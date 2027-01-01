# Free-tools worker (`linkfinder-free-tools`)

Every free tool page (LinkedIn, company, email, phone and the Instagram widget) posts to this Cloudflare worker,
which forwards the request to the shared n8n webhook. The master copy is NOT in this repo: it holds the n8n
webhook URL, which must stay private (anyone with it could skip every limit). Read it with the Cloudflare
connector.

## State found 2 Jan 2027
- The "1 free lookup" on the pages (`LF_FREE_LOOKUPS = 1` in `js/lf-gate.js`, `searchCount` in localStorage)
  is only in the browser. Incognito or clearing storage resets it; a script ignores it.
- The worker only limited **per tool and per IP: 5 a minute, 20 an hour** (bulk: 40 / 150), with no daily
  cap and no site-wide cap. One IP could run ~480 lookups a day on each tool.
- If the `RATE_LIMIT_KV` binding is missing, the worker allowed everything.

## Fix (live 2 Jan 2027, versions b8660ac4, cad62b86, then 4c151016)
Three constants plus a block at the top of `fetch`, before forwarding:
- `FREE_PER_IP_PER_DAY = 1`: one lookup per IP per day, all free tools together;
- `FREE_GLOBAL_PER_DAY = 150`: site-wide ceiling per day;
- free lists stay on (owner, 00:45): `is_bulk` rows have their own cap, `FREE_BULK_PER_IP_PER_DAY = 60`
  (the free list is 50), and do not count toward the single lookup or the 150 ceiling. The old per-minute /
  per-hour bulk limits (40 / 150) still apply;
- no `RATE_LIMIT_KV` binding → 503 (fails closed).
Over the limit the worker answers 429 `free_limit` with "Create a free account to continue"; the pages already
show their signup gate on an error. Keys: `free:ip:<ip>:<day>`, `free:all:<day>` (TTL 25 h).
Exception: `website_email_extractor` with a `token` (the website-email step of `/insta-exports` for signed-in
users) is not capped and not counted. Checked live: 1st call 200, 2nd from the same browser 429.
The `/free-list`, `/liste-gratuite` and upload-preview rows (`is_bulk`) keep working (a list call returned 200 live).
Check: Settings → Bindings shows `RATE_LIMIT_KV`; a second lookup from the same browser in
incognito returns 429.
Rollback: set `FREE_PER_IP_PER_DAY` back to a high number.

Signed-up users are not affected: the app calls its own worker with credits.

## Signup credits (linkfinderai-sign-up, live 2 Jan 2027, version 7d982d7d)
`OUTSIDE_ALLOWLIST_CREDITS = 0` (was 25) and `PAID_ONLY_COUNTRY_CREDITS = 5` for India (`PAID_ONLY_COUNTRIES`).
High-value allowlist countries keep 50. Rollback: 25 and drop the India branch in `startingCredits`.
