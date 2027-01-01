# Billing recovery + credit packs of any size (owner, 1 Jan 2027)

Owner: "the moment they click is the x2"; "d'abord le paiement unique"; "tous les SaaS le font" (card failures);
history: kept 1 month after a plan ends, then deleted; pack buyers keep it for life.

## Dodo mirror — `supabase/functions/dodo-sync`
`DODO_API_KEY` (Supabase secret, put there by the owner; it can refund and charge). dodo-sync only sends GET
to Dodo (pinned by `tests/custom-credits.test.mjs`). Copies every subscription and payment into
`dodo_subscriptions` / `dodo_payments` every 15 min (cron `dodo-sync-15min`). Amounts are in each payment's own
currency: never sum `total_cents` across currencies.

It also fires, once per key (`billing_events_log`), two PostHog events:
- `billing_card_failed` — a subscription is `on_hold` (renewal declined) and the person has no active plan.
- `billing_checkout_failed` — a first payment failed or was abandoned 30 min–3 days ago, nothing paid since.
**Live since 1 Jan 2027, 17:42 Paris** (owner: "publier"): workflows 35 and 36 enabled, `dodo_sync_config.events = 'on'`.
First run: 6 card-failed people entered workflow 35 (the 9 on_hold minus 3 with no account), 0 checkout-failed.
Each event carries `$set: {email}` so the workflow's `person.properties.email` is always filled (one of the six
had no email on its PostHog person; set by hand before the first send). Switch off: set `events` to anything else.

## Emails (PostHog, active)
- **35. Card declined — update your card** `01a2d218-7160-0000-808c-d80b7e871a0d`: +10 min, +2 d, +5 d, +9 d.
  Declined → still paused (API/Sheets stop) + packs need no subscription → "was it the card? reply why" →
  last reminder + history kept 30 days after a plan ends, packs keep it.
- **36. Payment didn't go through** `01a2d217-44bd-0000-e478-15f6944839ec`: now, +1 d, +3 d. Nothing was
  charged, try again / another card → reply and I'll sort it → choose exactly your credits.
Both exit on `checkout_payment_success`, `payg_credits_purchased`, `subscription_renewed`. Source:
`workers/lifecycle-email/billing_workflows.py`.

## In the app (`app.html`, rebuilt into insta-finder.html)
- Red bar at the top when the person has a card failure or a failed payment (`billing` → `status`), with
  **Update my card** / **Try again**.
- `?action=fixcard` → `billing` `fix_card`: Dodo update-payment-method link for an on_hold subscription whose
  renewal was < 45 days ago. Older holds would be charged months of arrears on reactivation, so they go to the
  one-time credits instead. `?card_updated=1` on return.
- `?action=credits` → pricing modal on Pay as you go, with the **slider**.
- `?credits_paid=1` on return from a custom pack → `billing` `confirm` grants at once (the 5-min cron
  `billing-grant-5min` is the safety net).

## Credit packs of any size — `supabase/functions/billing`
Slider 1,000 → 100,000 credits in steps of 1,000 (the only thing on the Pay as you go tab since 1 Jan 17:50: the three pack cards were removed, the old pack products stay for links already sent; presets 2k / 5k / 15k / 50k). Price (`pricing.js`, same copy in app.html, test pins both):
anchors 1k $29 · 2k $50 · 5k $100 · 10k $175 · 15k $250 · 20k $310 · 30k $420 · 50k $625 · 100k $1,100,
linear between them: degressive, the three old packs keep their price, always dearer per credit than Starter
($9.80 / 1,000). Shown as emails / phones / profiles it buys.

List credit wall: the **first** button is now "Finish this list · $X one-time (N credits, no subscription)",
N = rows left × lookup cost rounded up to the next 1,000; a "better value" button for the next anchor when it
costs at most 50% more; annual / monthly plan beside them.

How it is charged: one Dodo pay-what-you-want product `pdt_0NvMQlSp1kUGtqAvgv5zv` ("LinkFinder AI — Credits
(custom amount)", minimum $29). `billing` `checkout` creates a Dodo checkout session with the amount we computed
and stores it in `custom_credit_orders`. Credits are granted by `grant_custom_credits()` (protected_credits +
total_credit, is_unlimited = true — same as a pack from n8n) **only** for a succeeded payment whose
`checkout_session_id` is one of our orders, with the credits from our table: a hand-made Dodo link with
metadata cannot mint credits. n8n "upgrade dodo" maps the product ids it knows and does not know this one, so it
does not grant twice.

**Tested end to end in Dodo test mode (1 Jan 2027)** with the function `billing-test` (same `core.ts`, key
`DODO_TEST_API_KEY`, test.dodopayments.com, its own test product, no PostHog events). Two bugs found and fixed in live too:
Dodo's `/payments` returned nothing with `status` + `created_at_gte` query filters (the list is now filtered in code), and
`grant_custom_credits` tried to set `total_credit`, a generated column. After the fix a 1,000-credit test purchase added
exactly 1,000 credits and a second run added nothing (`already_granted`); the test credits were then removed.
`grant` / `confirm` return `why` (skip counts) to debug a missing grant. The app's return page calls the live function,
so a test-mode purchase is credited only by calling `billing-test` `confirm`.
Tested 1 Jan: a session for 2,600 credits → 3,000 credits, $67, Dodo page showed €63.55 (local currency).

## Before paying: the same credits as a plan
The slider shows, above its buy button, the smallest plan whose monthly credits cover the amount (monthly and billed
yearly) with one-click links (`lfCreditToPlan`). From the 2nd one-time purchase, a corner card after the return suggests
a plan (`lfRepeatBuyerNudge`, `status.packs_bought`).

## History rule (confirmed by the owner 1 Jan 2027, 17:05 and 17:17)
Lapsed subscriber (Dodo cancelled/on_hold, no active plan, never bought a pack): history kept one month after
the plan ended, warning email the day before, then deleted for good. Pack buyers keep it for life.
Not built yet. Old lapses (Aug–Nov) get their month from the day the rule goes live, not from their end date.
