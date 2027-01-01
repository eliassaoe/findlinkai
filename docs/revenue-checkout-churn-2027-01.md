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
