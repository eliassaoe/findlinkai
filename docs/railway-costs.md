# Railway costs — what runs, what it costs, what was changed (30 Nov 2026)

Workspace "eliassaoe's Projects" (Pro, $20 fee incl. $20 usage). Project
`radiant-flexibility` is ~98% of the bill. Bill 7 Nov: $136; 7 Oct: $219;
period 7 Nov–7 Dec estimated $106 before the change below. **97% of the cost is
RAM** (CPU averages ~0.08 vCPU).

## Services in radiant-flexibility (cost 7–29 Nov)

| Service | Role | Cost | RAM |
| --- | --- | --- | --- |
| Postgres-QLt- | n8n database (primary-fie n8n: app v4, all lookups) | $34.96 | ~4.7 GB constant |
| Worker-g9lq | n8n queue worker | $13.97 | ~1.8 GB |
| Primary--FiE | n8n main (primary-fie-production.up.railway.app) | $9.51 | ~1.2 GB |
| scalelinkfinderai | second n8n (signup webhook used by the signup Worker) | $9.22 | ~1.2 GB |
| Webhook processor | n8n webhook processor | $4.88 | ~0.6 GB |
| Postgres | database of scalelinkfinderai | $2.97 | |
| closing-coach, Redis-oU4D, Redis, custom-pricing | small | < $0.40 each | |

Three detached volumes (postgres-t7hf-volume, redis-zm67-volume,
postgres-volume-b3RR) are not attached to any service. Not deleted: deleting a
volume is permanent; owner decision.

## Change 1 — Postgres-QLt memory settings (30 Nov 2026)

Cause: the service's custom start command was tuned for a 32 GB server
(`shared_buffers=8GB`, `effective_cache_size=24GB`, `maintenance_work_mem=2GB`,
`wal_buffers=256MB`…). The database is 306 MB (execution history is already
pruned to ~1,500 executions), 4 connections, 99.99% cache hit.

Backup taken first: Postgres-QLt → Backups → manual volume backup
2026-11-30 10:33 (2.64 GB).

**Old start command (rollback = paste this back in Settings → Deploy → Custom
Start Command):**

    /bin/sh -c "unset PGPORT; docker-entrypoint.sh postgres --port=5432 -c shared_buffers=8GB -c effective_cache_size=24GB -c work_mem=64MB -c maintenance_work_mem=2GB -c max_connections=200 -c checkpoint_completion_target=0.9 -c wal_buffers=256MB -c max_wal_size=4GB -c min_wal_size=1GB -c random_page_cost=1.1 -c effective_io_concurrency=200 -c max_worker_processes=16 -c max_parallel_workers=16 -c max_parallel_workers_per_gather=8 -c default_statistics_target=100"

**New start command:**

    /bin/sh -c "unset PGPORT; docker-entrypoint.sh postgres --port=5432 -c shared_buffers=256MB -c effective_cache_size=768MB -c work_mem=8MB -c maintenance_work_mem=128MB -c max_connections=100 -c checkpoint_completion_target=0.9 -c wal_buffers=16MB -c max_wal_size=1GB -c min_wal_size=256MB -c random_page_cost=1.1 -c effective_io_concurrency=200 -c max_worker_processes=8 -c max_parallel_workers=4 -c max_parallel_workers_per_gather=2 -c default_statistics_target=100"

Expected: RAM ~4.7 GB → < 1 GB, about −$40 a month.

**Done 30 Nov 2026 10:34–10:36 Paris.** Postgres restarted with ~1 minute of
downtime (normal crash recovery: "redo done", "ready to accept connections" at
10:36:02). Memory 4.6 GB → under 0.1 GB right after start (will grow with cache,
should stay under ~0.4 GB). n8n webhook executions of "linkfinder ai app v 4"
succeeded at 10:36:26 and 10:36:44 (they read credits from Supabase and answered).

Side finding: the LinkFinder MCP test account has 0.15 credits, so MCP test
lookups get "not enough credits"; the MCP server then fails with
`500 text is not defined` instead of passing that message through (bug in the
MCP server's error handling, `linkfinderai-mcp` project).

## Next levers (not done)

- `scalelinkfinderai`: a second n8n (+ its own Postgres and Redis, ~$13/period)
  used for the signup webhook. Moving that workflow into the primary n8n would
  remove it, but touches signups: do it only with a tested cut-over.
- n8n Worker (~1.8 GB) and Primary (~1.2 GB): normal for n8n; capping memory risks
  out-of-memory restarts.
- Long term: replacing n8n lookups with plain code (one small service) would
  remove the Worker, Webhook processor, Redis and most of Postgres.

## Inventory of the second n8n, `scalelinkfinderai` (30 Nov 2026)

n8n 2.28.5, 165 workflows, **65 active**: 29 started by a webhook, 36 by a
schedule or a Google Sheets trigger. Credentials used: Postgres (17 workflows,
the Supabase DB), Google Sheets OAuth (23) + Sheets trigger OAuth (22), OpenAI
(14), SMTP (6), query auth (3), Telegram, GitHub, LinkedIn OAuth, Twitter OAuth.

Business webhooks on it (callers keep the URL
`scalelinkfinderai-production.up.railway.app`): signup (`751f84b6…`, signup
Worker), login, reset password (`b4899fb0…`), update password (`f53e5a95…`),
referral / CRM sync (`a30d8fea…`), credits, top-up, manage plan, upgrade
(Paddle / Stripe / Dodo `9ffa2c7e…`), paypal affiliate, feature requests.

Executions seen (last ~2 weeks): six workflows fail on every run and make most
of the traffic — Outbound listicles links (868 errors), My workflow 20 (868),
Skool influencers copy (862), company finder + enrichment (803), Clone TikTok
Videos (390), Batch Lead Finder (113). Real business runs are small: top-up 28,
credits 24, signup 10, login 4.

**Why the merge was not done:** n8n credentials are encrypted with each
instance's own key, so the ~90 credentials (Google OAuth, SMTP passwords,
OpenAI keys…) would have to be re-entered by the owner in the primary n8n, and
signups, logins, passwords and the payment webhook all move at once — for about
$12 a month. See the owner's decision below.

**Owner decision, 30 Nov 2026: no merge; switch off what fails.** Deactivated on
`scalelinkfinderai` (kept, one click to turn back on): Outbound listicles links
(`LHaUcC6IyKFraXrY`), My workflow 20 (`GHEDh5nm3y1nN2Uf`), Skool influencers copy
(`tCWvxQAfNHKrcqgp`), company finder + enrichment (`MgViQH7t2rNseAe1`), Clone
TikTok Videos (`eVAEhaGkIvcCP0vz`), Batch Lead Finder - Names to LinkedIn
Profiles (`7wuxRtu1N34vv9qv`). 59 workflows stay active, including every
business webhook. The second n8n goes away when signups/payments move to code.
