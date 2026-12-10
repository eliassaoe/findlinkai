# Churn: pause between lists (11 Nov 2026)

Owner, 11 Nov: "lower churn, it's what changes everything". At ~22%/month,
MRR tops out near new subs × ARPU ÷ churn ≈ $1,000; halving churn doubles it
(`docs/revenue-baseline-2026-11.md`).

## What the data says

Supabase, 36 accounts with a `subscription_id` (that column is not cleared on
cancel, so most are ex-subscribers), joined to `enrichment_history`:

- **Only 3 used the product in the last 30 days.**
- The common shape of a leaver: **one list run over 1–3 days, then nothing**
  (e.g. 6,043 lookups 11–12 Aug, 4,827 on 24–27 Aug, 3,912 on 18–19 May).
  That is a finished project, not a complaint.
- The other shape: paid, ran 1–5 lookups, never came back with 4,980–5,000
  credits left (onboarding failure — `CHURN-PLAYBOOK.md` archetype A).

The cancel flow's reason grid had no option for "I finished my project", so
those people picked "not using it" or "other" (the two biggest buckets).

## What changed in `account.html`

1. New first reason **"I finished my list / project"** (`projectDone`). Step 2
   offers **pause billing for 1 month** (existing `retentionAction('pause')`,
   cancel worker) and a cheaper plan.
2. **Last-chance pause on step 3** for every other reason (`#lastPauseCard`),
   hidden after `notUsing` / `projectDone` since they were just offered it.
   `retentionAction` now takes optional button/status ids because step 2 can
   hold a hidden `#pauseBtn`.
3. `retention_pause` carries `offered_at`: `reason_offer` or `last_chance`.

Cancelling is still two clicks from step 3 (ROSCA / California ARL).
Pinned by `tests/churn-pause.test.mjs`.

## Not verified

The pause runs through `cancel-subscription.hamoureliasse.workers.dev`, which is
not in this repo. It last succeeded in May (2 `retention_pause` events). If a
pause fails the user sees "Something went wrong" and can still cancel.

## Read it again on 11 Dec 2026

```sql
-- PostHog
select properties.reason, properties.offered_at, count()
from events where event in ('retention_pause','subscription_cancelled','cancellation_reason_selected')
and timestamp > '2026-11-11' group by 1,2;
```

## Known blind spot

`workers/dodo-webhook` (server-side `subscription_cancelled_server`, failed
payments) was never deployed: no `_server` events exist in PostHog. Cancels
made in Dodo's portal and failed-card churn are invisible until it is.

## Ways to stay (21 Nov 2026)

Owner: "everything possible to keep people". Step 3 of the cancel flow (every
reason, after the reason offer was declined) now has, under the cancel button:

- **Pay per list instead** → pricing modal on the pay-as-you-go tab (packs from
  $25, credits never expire). For the "one list then gone" leaver this keeps a
  paying relationship without a subscription.
- **Black Friday lifetime deal** ($149 once, 2,500 credits/month), shown only
  until 1 Dec 2026 07:59 UTC. Subscribers are normally refused by
  `ltd_eligibility()`, so the click calls the new RPC `ltd_allow_leaver(token)`
  (security definer: subscriber only, refuses after the deadline) which adds
  them to `ltd_allowlist` with reason `cancel_flow_offer`, then opens
  `/lifetime-deal`. The note tells them to cancel the subscription after buying.
  Owner's open question: whether the lifetime deal outlives Black Friday, since
  it competes with annual. It does not by default here.

Event: `retention_offer_clicked {offer: payg|ltd, reason}`. Pinned by
`tests/churn-stay-offers.test.mjs`. Migration
`supabase/migrations/20261121110000_ltd_cancel_flow_offer.sql` (applied via MCP).

Also 21 Nov: the list-stopped banner in the app (`lfGateButtonsHTML`) now leads
with the **annual** plan (40% off, billed yearly, same direct checkout); monthly
and the one-time pack are the other two buttons. `docs/paste-a-list.md` §3 had
chosen monthly on 8 Nov because the few past payers were monthly; the owner
prefers annual to cut churn. Re-check `bulk_gate_direct_checkout` by `choice`
on 21 Dec: if annual clicks fall far below the old monthly clicks, revisit.

## 8 Dec 2026 — churn ÷2, Sheets/API/CRM positioning (owner)

- PostHog workflow 21 (quiet 14 days) now leads with the Google Sheets add-on, then the API; the CSV upload is a
  line at the bottom. Subject "your next list, inside Google Sheets". Published as version 2.
- Broadcast 26 sent to idle subscribers (see docs/derrick-benchmark.md).
- `enrichment_history.source` is always 'app' (column default; no writer sets it), so retention per channel
  (app / sheets / api / crm) cannot be measured yet. Needs the n8n write node or the API entry point to pass a source
  (Apps Script requests carry the `Google-Apps-Script` user agent; the app sends the session token, the API a key).
- Blind spot still open: failed-card churn (Dodo webhook secrets, owner).
- PostHog billing: 2 unpaid invoices, subscription cancelled (seen 8 Dec). The churn emails run on it.

## 10 Dec 2026 — "switch to pay as you go" in the notUsing branch (ChatGPT, lever 2)
PostHog, 120 days: 28 cancel flows, 19 cancellations; reasons notUsing 12, missingFeature 3, other 2, technical 1, tooExpensive 1;
save offers accepted 0. The notUsing step now also offers: cancel the plan, keep the account, buy a $25 / 1,000-credit pack when the
next list comes (pack credits never expire). Event `cancel_switch_to_payg_chosen`. Also fixed two untrue lines in the competitor
branch ("Native Zapier" → Sheets/API/n8n/HubSpot; "Credits never expire" → "Credit packs never expire").
Owner decision pending: one-cycle credit rollover for subscribers (ChatGPT's #1 churn change).
