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
