# Credit packs repriced — 18 Dec 2026

Owner's idea, agreed with ChatGPT ("Augmenter les conversions CSV" chat, 18 Dec) as a 6-week experiment.

| Key (unchanged) | Before | After | $/credit | Dodo product (live mode) |
| --- | --- | --- | --- | --- |
| `payg_small` | $25 / 1,000 | **Essential $50 / 2,000** | 0.0250 | `pdt_0NuLmDpgkwpsDv8PAwKyw` |
| `payg_medium` | $75 / 3,500 | **Business $100 / 5,000** — badge "Recommended" | 0.0200 | `pdt_0NuLmMk9nCcVXNK7qjpO4` |
| `payg_large` | $200 / 10,000 | **Volume $250 / 15,000** | 0.0167 | `pdt_0NuLmTLNYcLJ2OndqzPyy` |

Why: pack buyers pay $50–100 for one list; a $250 pack collects a customer's LTV (~$250) in one payment, and the
$25 floor was too low. Last 6 months: $25 ×~8, $75 ×5 ($375), $200 ×0. Annual stays first at the credit wall (one
customer paid Pro annual $713 when it led). Packs stay 2–4× more expensive per credit than Starter (0.010 monthly,
0.006 annual) so subscriptions stay the better deal.

Guard-rail: the old products are **not archived** (ids in comments in `app.html` and `workers/dodo-checkout/worker.js`)
so the $25 pack can come back in minutes. Measure over 6 weeks on the "Growth x3 — weekly" PostHog dashboard:
revenue per user who saw the credit wall, paid conversion, average basket, new MRR — not only the number of packs.

## Release order (nothing is live until all four are done)
1. **n8n credit grant** — the Dodo webhook goes to the second n8n (`scalelinkfinderai-production…`, workflow
   "upgrade dodo"). Check whether it grants `metadata.credits` (sent by `dodo-checkout`: 2,000 / 5,000 / 15,000) or
   maps product ids / amounts. If it maps, add the three new product ids. Needs the owner signed in to that n8n.
2. **Deploy `workers/dodo-checkout/worker.js`** (Cloudflare, owner signed in): new product ids + `PACK_CREDITS`.
   Before this, the live worker would charge $25 for a pack the app shows at $50.
3. **Deploy `workers/auto-topup-charge/worker.js`** (same amounts).
4. **Merge branch `payg-repricing`** (app.html, account.html, pricing.html, LPs, comparison pages, generators).
Then one real $50 purchase on a test account → exactly 2,000 credits, refund it in Dodo.

Rollback: revert the merge, redeploy the two workers from the previous commit.
