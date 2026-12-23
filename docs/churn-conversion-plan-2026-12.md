# Churn ÷2, conversion ×2 — plan (21 Dec 2026)

Owner, 21 Dec: focus on conversion and churn before adding channels. SEO and link swaps keep running on their own;
YouTube sponsors and paid affiliation stop (offers never pay back at our size).

## Why this first
- ~22% monthly churn → MRR tops out near new MRR ÷ 0.22, whatever the traffic (`docs/churn-pause.md`).
- 60 days: ~680 signups → 6 paid (<1%). CSV uploaders pay 5.4% vs 0.17% single-only (`docs/paste-a-list.md`).
- Leavers mostly ran **one list in 1–3 days** and left: the product is a one-off job, the subscription has no
  monthly reason to exist. 43% of free accounts never run a lookup; 35% leave with credits unused.

## Constraint found
The Sheets add-on cannot get a scheduled refresh: a time trigger needs `ScriptApp`, which widens the OAuth scopes
and pulls the add-on from the store until Google re-verifies it (`integrations/google-sheets-addon/README.md`).
So any "automatic" refresh runs **on our server**, not in the add-on.

## Retention (do first)
1. **List watch — the monthly reason to stay.** For subscribers, the lists they already enriched are kept; once a
   month we re-check them and email "N of your contacts changed company or title, M new emails found", with the
   updated CSV / Sheet. It spends **their own monthly credits** (capped, opt-out), the credits they otherwise leave
   unused, so it costs us nothing extra and turns unused credits into visible value. Start with job changes on
   LinkedIn profiles already in `enrichment_history`.
2. **Pause that works.** The cancel worker's pause last succeeded in May (`docs/churn-pause.md`, "not verified"):
   test it end to end before anything else; a broken pause = a lost save.
3. **Win-back 30 days after cancel**: "your list is 30 days old, X% of it has likely changed — refresh it for one
   month" with the list watch as the offer.
4. Cancel flow: offer "keep my lists watched" on a cheaper plan instead of cancelling.

## Conversion
1. First session → a list: the list card and +50 first-list reward exist; measure whether new signups reach a list
   upload in week 1 and push harder if not (`docs/onboarding-checklist.md`).
2. The 43% who never search: the day-1 "we do it for you" email (workflow 3, live 18 Dec) — read its numbers on
   ~4 Jan before changing anything.
3. Credit wall: annual stays first (owner).

## Measure
PostHog dashboard "Growth x3 — weekly" (2525848). Targets by end of Feb 2027: churn ≤ 12%/month,
signup → paid ≥ 2%. Read-out every Monday with the MRR review.

## Status
- 21 Dec: plan written; **validated by ChatGPT 21 Dec ~20:45** with these changes, which win over the text above:
  1. **Order: pause check first** (full path, billing and reactivation included — quick job), then list watch, then
     win-back at day 30.
  2. **List watch = pilot with 5–10 subscribers**, job/company changes only. Guardrails: **opt-in, never on by
     default**; spend cap (e.g. 20% of monthly credits), configurable; monthly report of changes found and credits
     spent; customer controls keeping/deleting the lists (GDPR).
  3. **Not zero cost**: credits that used to go unused become real provider calls. Measure cost per watched contact
     and margin per subscriber.
  4. Win-back at day 30 shows **changes actually detected** when we have them, not "your list has probably aged".
  5. **Cheaper "watch only" plan: postponed** until the pilot shows people want it (Starter cannibalisation risk).
  6. Conversion order validated; don't force CSV upload artificially (list users likely have higher intent anyway).
- Next: pause check (cancel worker `cancel-subscription.hamoureliasse.workers.dev`, Dodo pause), then list-watch
  pilot design (who: subscribers active in the last 90 days with a list of LinkedIn profiles in history).

## 22 Dec 2026 — pause check: it is broken
Worker `cancel-subscription` (Cloudflare, not in this repo), live mode, key present (probe with a fake id → Dodo 404).
- **Wrong call.** Pause sends `PATCH /subscriptions/{id}` with `{"status":"on_hold"}`. In Dodo, `on_hold` is the
  *failed-payment* state, reactivated only through Update Payment Method (which charges the dues). Since Dodo
  v1.113.6 a real pause is `{"status":"paused"}` (sent alone), resume `{"status":"active"}`. Pausing also revokes
  access in Dodo's portal wording. Either Dodo refuses `on_hold` (user sees "Something went wrong") or the customer
  lands in a dunning state.
- **No auto-resume.** The UI promises "resumed automatically" after 1 month; nothing schedules the resume
  (Dodo has no resume date). A paused customer would stay paused forever = silent churn.
- **No auth.** The worker accepts pause / cancel / resume for any `subscription_id` from anyone (CORS `*`), and its
  error body echoes the first 8 characters of the Dodo API key.
- **Discount may be fake.** Without `DODO_DISCOUNT_ID` it answers `ok` "handled: manual" and the page tells the
  customer "30% discount applied" — nothing is applied unless someone does it by hand. Secret not visible from here.
- **Evidence.** PostHog: `retention_pause` 2 and `retention_discount` 4, all in May 2026, none since. The cancel flow
  itself is almost unused since September (`cancellation_flow_started` 2, 4, 2, 1 per month Sep–Dec;
  `subscription_cancelled` last seen 1 Oct, `subscription_cancel_failed` ×2 in Oct). So most subscriptions now end
  **outside our flow** (Dodo portal, or failed payments) — the cancel-flow offers reach almost nobody.

### Fix proposed (needs owner go: live billing worker)
1. Pause = `{"status":"paused"}`; store `(subscription_id, resume_at = +30 days)` in Supabase; a daily job sends
   `{"status":"active"}` at `resume_at` and emails the customer 3 days before.
2. Worker checks the caller's Supabase session owns the subscription; drop the key prefix from errors.
3. Discount: confirm `DODO_DISCOUNT_ID` exists in the worker secrets, else stop promising it.
4. Check n8n's Dodo webhook handling of `subscription.paused` / `active` so credits aren't wiped or regranted wrongly.
5. Owner checks in Dodo: Settings → Subscriptions → "Allow Subscription Pause"; and in Subscriptions, how many ended
   as cancelled vs on_hold/failed in the last 90 days (our side cannot see it).

## 22 Dec 2026 — what others report (research)
- **Involuntary churn (failed payments) = 20–40% of churn**; Churnkey's data on 5.4M failed payments: 22%. Dunning
  (retries + emails + a personal note) recovers ~25–40% of them; pre-expiry card emails prevent some entirely.
  → Find out our split first (point 5 above); if failed payments are a big share, a dunning email sequence is the
  cheapest win.
- **Pause beats discount at cancel**: Churnkey reports paused subscribers resuming at up to 89% vs 22% retained with
  save-discounts — but only with a *scheduled resume*. Well-run cancel flows save 10–34% of explicit cancellations.
- **Annual plans churn ~⅓ as much as monthly** — keeps "annual first at the credit wall" (already the rule).
- **Free → paid**: freemium averages ~2.6–5.8% (First Page Sage); we are <1%. Reverse trial (full access for a
  short time, then back to the free tier) is the commonly cited unlock for stuck freemium conversion.
- **Activation**: a personal founder email to paying users inactive by day 7–10 is repeatedly cited; usage-drop
  alerts (14 days without a lookup) as the churn predictor.

## 23 Dec 2026 — failed-payment emails: already on in Dodo (owner asked after an AffiliateFinder dunning email)
Dodo → Paramètres → Récupération des revenus (`/settings?tab=recovery`), all switched on:
- **Payment retries**: standard schedule, recovery window 13 days (5 attempts in ~10.5 days); hard declines never retried.
- **Dunning, subscription on hold**: 4 emails (day 1, 3, 5, 7) with the Update payment method button (Customer Portal).
- **Subscription cancelled**: 4 reactivation emails (day 1, 3, 5, 7).
- **Abandoned checkout** (3 emails) and **failed one-off payment** (3 emails).
- **Discount code in these emails: 15%, valid 5 days.**
Nothing to build. Gap on our side: no `*_server` event from `workers/dodo-webhook` has reached PostHog in 180 days,
so we cannot count failed vs cancelled ourselves; Dodo's dashboard is the source.
"Forgot the tool" side, already live in PostHog: 21 (subscriber quiet 14 days), 22/23 (quiet 30 days), 24 (weekly
value recap, paid), 26 (win-back after cancel, 3 emails / 44 days). Workflow 12 (monthly value receipt) is still a draft.
