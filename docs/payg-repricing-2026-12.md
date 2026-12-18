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

## Live — 18 Dec 2026, ~13:15 Paris
1. n8n "upgrade dodo" (`Azd5dYtQWHKqWcUm`, second n8n): **credits are mapped by product id**, not by
   `metadata.credits`. Switch2 and Switch4 rules 6/7/8 now match `^(old id|new id)$`; Postgres49/65/66 and 59/61/63
   grant `CASE WHEN product = new THEN 2000/5000/15000 ELSE 1000/3500/10000`; the `payg_credits_purchased` PostHog
   events (HTTP Request9/16–20) send the matching credits and amount. Published as version `02fe95e3`. That publish
   **also published the 11 Nov `ltd_sales` tracking in Postgres46** (it had sat as an unpublished draft since then;
   see docs/black-friday-ltd-2026.md). Rollback: n8n version history → `7f85e366`.
2. Cloudflare `dodo-checkout`: the LIVE code (older than this repo's master copy: no agency redirect, no payg_mini)
   was patched in place — only the three product ids and `PACK_CREDITS` — and deployed (version `0ee726cf`),
   checked identical to the intended file. The repo master copy carries the same values.
3. `auto-topup-charge` NOT deployed: the live worker still uses its own old `small/medium/large` table and has no
   enrolled users; deploying the repo copy is a separate change.
4. Site merged and checked live (`/app` has the new ids, `/pricing` shows $250, no "$25 for 1,000" left).
**Still to do:** one real $50 purchase (owner's card) on a test account → +2,000 `protected_credits`, then refund
in Dodo. Re-check the dashboard on ~29 Jan 2027 (6 weeks).
