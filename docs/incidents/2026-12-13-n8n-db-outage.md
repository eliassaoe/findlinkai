# 13 Dec 2026 — n8n "scalelinkfinderai" lost its database (login + pack credits down)

- **What broke**: Railway project `radiant-flexibility`, service `scalelinkfinderai` (n8n). At 08:25 (Paris) its Postgres
  connection dropped ("Connection terminated unexpectedly", then ECONNREFUSED on the private Postgres address) and n8n
  never reconnected: every request answered `503 Database is not ready!`, `/healthz/readiness` = error, while the
  Postgres service itself showed online.
- **Impact**: app login/sign-up failed ("Server error: 503 - Database is not ready"), credits not shown, and the Dodo
  payment webhook (workflow "upgrade dodo") could not grant credits.
- **Fix**: 10:41 restart of the `scalelinkfinderai` deployment in the Railway dashboard (owner's go);
  `/healthz/readiness` = ok at ~10:43. Outage ≈ 2h15.
- **Customer impact handled**: one customer paid two $25 packs and saw 0 credits; owner confirmed both payments in Dodo,
  2,000 credits granted by hand (pack buyer state), reply sent from support@. If Dodo re-delivers the failed webhooks, that
  account could be credited twice: check its balance.
- **Still to check**: other Dodo payments in the 08:25–10:43 window, the "upgrade dodo" executions (needs the owner's n8n
  login), and a readiness alert (none fired; the outage was found through a support chat).

## Root cause and the watchdog (13 Dec, ~11:00)
- Railway redeployed the `Postgres` service on its own at 08:24 (Paris) — no user on the deployment; the database
  "was not properly shut down" and recovered at 08:25. n8n's connection pool never reconnected.
- **Watchdog added** (owner's go): `watchdog.sh` runs n8n, asks `/healthz/readiness` every minute after a 3-minute
  boot grace, and after 3 consecutive 5xx answers stops n8n and exits 1 → Railway restarts the container (restart
  policy ALWAYS). Connection errors never count, so a busy or booting n8n is never killed.
  - `scalelinkfinderai`: repo eliassaoe/scalelinkfinderai (Dockerfile pinned to `n8nio/n8n:2.28.5`, was `latest`;
    `railway.json` start command `sh /home/node/watchdog.sh n8n start`); service `dockerfilePath` set to Dockerfile
    (a dashboard redeploy fell back to Railpack and failed the build; the running deployment was untouched).
  - `Primary--FiE`: start command = the same script, base64-embedded (image service, no repo).
  - Not yet: `Worker-g9lq`, `Webhook processor` (the latter runs unpinned `n8nio/n8n`: pin it before any redeploy).
- Expected outage next time: ~5–6 minutes instead of hours.
- The customer's two payments were at 09:17 and 10:06 (Paris), both inside the outage, paid under another email than
  the account's but carrying the account token in Dodo metadata. The new billing history (workers/billing-portal)
  finds them by that token: tested 13 Dec, both listed, invoice PDF downloads, a wrong token is refused.
