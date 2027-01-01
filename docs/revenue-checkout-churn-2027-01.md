# Revenue, checkout and churn — 1 Jan 2027 read-out (Dodo AI + PostHog + Supabase)

## Revenue (Dodo AI, successful payments, before refunds and fees)
| Month | Subscriptions | Credit packs | Active subs at month end | Cancelled | Churn |
| --- | --- | --- | --- | --- | --- |
| Aug 2026 | $374 + £43 + €136 | €143 + ¥12,429 | 8 | 4 | 44% |
| Sep 2026 | $949 + €43 + C$71 | $75 + C$42 + AED 301 | 9 | 2 | 25% |
| Oct 2026 | $473 + €44 + C$72 | $100 + €57 | 10 | 1 | 11% |
| Nov 2026 | $236 + £45 + €88 + C$73 | — | 9 | 2 | 20% |
| Dec 2026 (to 27th) | $540 + €46 + £46 + C$74 | $150 + C$126 + ₹29,954 | 10 | 0 | 0% |
December: ~$715 subscriptions, ~$600 packs (owner: packs ≈ half of revenue — confirmed for December).
Jul–Dec by product: Starter $2,009, Professional $1,087, Annual Professional $713, PAYG Medium $664, Annual Starter $353.
12 pack buyers since July never subscribed; 2 bought a pack more than once.
Churn: ~10 active subscriptions, 10 cancellations in 6 months (4 of them had paid $0). Average ~19%/month, but on
10 subscribers one cancellation moves it 10 points: packs and new buyers matter more than the churn rate.

## Who cancelled (6 who paid, since Jul 2026; Supabase usage)
Two groups: (a) never really started — 1 to 51 lookups, 4,700 to 14,700 credits left unused; (b) finished a job —
465 to 4,827 lookups, credits at 0, 1–4 CSV lists. None used the API. Most paid one month ($49 or $99).
Cancelled subscribers keep `subscription_id` in `linkfinderai_users` (it is not cleared on cancel).

## Checkout (PostHog, 90 days, people who opened the pricing modal)
| Countries | Opened | Picked a plan or pack | Paid |
| --- | --- | --- | --- |
| Rich (US, CA, UK, EU, AU…) | 82 | 11 (13%) | 5 (6%) |
| Low-income (IN, PK, BD, NG…) | 146 | 13 | 2 |
Rich countries, what was picked: Starter 11, packs 8, Professional 3, Scale 1; paid: Starter 3, packs 2.
The modal opens on Monthly (10 Dec 2026 change); packs are the third tab.

## Win-back gap
Workflow 26 (win-back after cancel) fires on `subscription_cancelled`, last seen 1 Oct 2026: none of the 6 cancellations
since then got it. Dodo's own cancellation emails (4, day 1/3/5/7, 15% code) do go out. A reliable cancel signal needs
the Dodo API key in Supabase secrets (daily subscription sync) or a Dodo webhook to a Supabase function.

## Dodo mirror (1 Jan 2027, 17:10) — `dodo-sync`

The owner put `DODO_API_KEY` in Supabase secrets. Edge function `dodo-sync` (**GET calls only** — the key can refund
and charge; never add a write call there) copies every Dodo subscription and payment into `dodo_subscriptions` /
`dodo_payments` (RLS, SQL only). Daily cron `dodo-sync-daily` 05:17 UTC. Run token in `dodo_sync_config`.
Amounts are in each payment's own currency (INR, JPY…): never sum `total_cents` across currencies.

First sync: 56 subscriptions — **10 active, 12 cancelled, 9 on_hold, 14 failed, 11 pending**; 177 payments.

**Finding 1 — card failures lose as much as cancellations.** 9 subscriptions are `on_hold`: the renewal card was
declined (1–7 retries each, mostly debit and prepaid cards) and nobody ever asked them to update it. ≈ $476/month of
plans. Three of them were our heaviest users (9,058 / 4,999 / 4,076 lookups, no CSV → API or Sheets). One is live:
renewal failing since Dec, next try 10 Jan. The voluntary cancellations (12) mostly never started or finished one job.

**Finding 2 — declined at checkout.** 24 people had a first payment declined or abandoned on Dodo's page
(19 from rich countries); 10 paid later, **14 never did**. No email tells them.

Usage of the lapsed (hash prefixes only): nobody used the tool after the end date except one; heavy on_hold users
stopped 1–2 months before the renewal failed.

## Conversion plan (owner: "the moment they click is the x2")

ChatGPT review (thread "Optimiser les conversions SaaS", same data) ranks: 1 price the exact list ("Finish your 500
profiles — $X, one-time"), 2 show results on their own rows before asking, 3 ask "one list / every month" in the
modal and lead with one-time when a list is pending, 4 outcomes not credits ("500 work emails"), 5 "no email found =
credits back" guarantee, 6 list-abandon emails, 7 paywall after the preview, 8 a smaller pack. Volume is too low for
8 A/B tests: ship 1–3 together, watch payments per real-list uploader.

Real-list uploaders (50+ rows, 90 days): anglo 16 → 3 paid, Europe 7 → 2, India/PK/NG… 12 → 0.
Emails already live for lists: workflow 2 (credit wall +30 min, Google sign-ups only), 34 (200+ rows, +24 h).
Gap: 50–199-row lists and lists that finished without the wall get nothing.
Exact-list price needs a Dodo product with a variable amount and the n8n "upgrade dodo" mapping — that workflow
is owner-only (30 Dec rule), so a custom-amount pack is his call.

## History rule (owner confirmed 1 Jan 2027, 17:05)
Lapsed subscriber (Dodo cancelled/on_hold, no active plan, no pack bought): history kept 1 month after the end,
warning email the day before, then deleted for good. Pack buyers keep history for life.
Deletion job is NOT scheduled until the warning email is live and checked (deletion is irreversible).
