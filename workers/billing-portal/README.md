# billing-portal-worker — billing history on /account

Live worker: `billing-portal-worker` (https://billing-portal-worker.hamoureliasse.workers.dev/). `worker.js` here is the
master copy. The Cloudflare connector can read workers but cannot deploy: paste `worker.js` into the dashboard editor
(Workers → billing-portal-worker → Edit code → Deploy). Secrets already on the live worker: `DODO_PAYMENTS_API_KEY`,
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.

## Why (13 Dec 2026)
A customer paid two $25 packs during the n8n outage (docs/incidents/2026-12-13-n8n-db-outage.md), saw 0 credits and
"no billing history". Owner: give customers a billing history in their account page, like other SaaS.

## What it does
- `POST {token}` → Dodo Customer Portal link (the "Manage billing" button). Unchanged.
- `POST {token, action:"history"}` → `{payments:[{payment_id,date,amount,currency,status,kind}]}`: every succeeded or
  refunded payment of every Dodo customer that has this account's email (Dodo can create one customer per guest
  checkout), plus the stored `customer_id`. Shown in the "Billing history" card of `account.html`.
- `POST {token, action:"invoice", payment_id}` → the invoice PDF, only if the payment's customer is one of this
  account's customers.

## Release order (done 13 Dec 2026: worker deployed, history + invoice tested on a real account, wrong token refused)
1. Deploy `worker.js` (dashboard paste). Check: `history` with a real token returns `payments`.
2. Then merge branch `billing-history` (the `account.html` card). Before the worker is live the card shows
   "We couldn't load your payments right now".
