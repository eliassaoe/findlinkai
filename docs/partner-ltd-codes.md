# Partner lifetime codes — InfoStack (11 Nov 2026)

InfoStack sells a LinkFinder AI lifetime deal to its coach and entrepreneur
list and sends each buyer one single-use code. Terms agreed with Cary Richards
(Gmail thread "Hi Eliasse, here's the info I promised you", 21–22 Oct):

- $99 lifetime, **10,000 credits a month**, refilled every month, no rollover promised
- 50/50 net revenue split; InfoStack pays our share 30 days after close with a sales report
- **30-day money-back guarantee**, no questions asked; refunds are handled by InfoStack
- Waitlist emails 23, 25, 28, 29 Nov; sale live 30 Nov and 1 Dec 2026
- Support: support@linkfinderai.com
- Buyers redeem at **linkfinderai.com/redeem-code** (`/redeem` redirects there,
  because the October email said `/redeem`). Never the `/lifetime-deal` page.

## How the codes work

Same table, page and RPC as AppSumo (`docs/appsumo-codes.md`):

- `appsumo_codes` has two new columns: `monthly_credits` and `partner`.
- InfoStack codes start with `LFIS-`, `partner = 'infostack'`, `monthly_credits = 5000` (was 10000; switched 12 Nov 2026 when Cary agreed $99 for 5,000/month, none redeemed yet).
- `/redeem-code` sends `LFAS-` and `LFIS-` codes to `rpc appsumo_redeem`. A code
  with `monthly_credits > 0` adds 10,000 credits now and sets `ltd_monthly_credits`;
  the existing `ltd_monthly_topup` cron refills it every month. The account is
  created on redeem if the email is new, exactly as for AppSumo.
- `appsumo_revoke(code)` on a refund takes back the 10,000 and stops the refill.
- Tested 11 Nov in a rolled-back transaction: redeem → 10,000 credits +
  `ltd_monthly_credits = 10000`, second redeem refused, revoke → 0 and no refill,
  AppSumo path unchanged. Page tested in Playwright with the RPC mocked.

Migration: `supabase/migrations/20261111200000_partner_ltd_codes.sql`.
Pinned by `tests/partner-ltd-codes.test.mjs`.

## Operations (SQL editor, service role) — codes are never committed

    -- generate
    select * from partner_generate_ltd_codes(500, 'infostack-2026-11', 'infostack', 'LFIS', 10000);
    -- export
    select code from appsumo_codes where batch = 'infostack-2026-11' and status = 'available';
    -- refund (InfoStack tells us which code)
    select appsumo_revoke('LFIS-XXXX-XXXX-XXXX');
    -- sales check against InfoStack's report
    select status, count(*) from appsumo_codes where partner = 'infostack' group by 1;

Batches: `infostack-2026-11` (500 codes) and `infostack-test` (1 test code),
generated 11 Nov 2026 and sent to Cary by email.

## Known gap

`ltd_monthly_topup` ADDS the monthly amount every month, so unused lifetime
credits roll over (docs/ltd-campaign.md describes a "raise up to the allotment"
refill that is not what the live function does). Generous to buyers, but it is
a growing cost on heavy accounts. Changing it affects every lifetime account,
so it is the owner's call.

## Sent to InfoStack (11 Nov 2026, 20:41 Paris)

Reply in Cary's Gmail thread "LinkFinder LTD: Codes, Guarantee and Dates": the
500 `infostack-2026-11` codes in the body (the browser could not attach a file),
the separate test code (`infostack-test` batch), redeem URL `/redeem-code`
(and `?code=` prefill), refunds = send us the code, **30-day guarantee**, and
the dates confirmed: waitlist 23, 25, 28, 29 Nov; sale 30 Nov and 1 Dec. The
27–30 Nov dates Cary saw were the Black Friday LTD for other partners
(docs/black-friday-ltd-2026.md), a separate promotion.

After Cary tests: reset the test code with
`update appsumo_codes set status='available', user_token=null, redeemed_email=null, redeemed_at=null where batch='infostack-test';`
and remove the test account's lifetime allowance if needed.

## 25 Nov 2026 — two more tiers (Cary's request, owner said send)
- `$199` tier: **12,000 credits/month**, batch `infostack-199-2026-11` (250 codes) + `infostack-199-test` (1)
- `$399` tier: **25,000 credits/month**, batch `infostack-399-2026-11` (250 codes) + `infostack-399-test` (1)
- Generated with `partner_generate_ltd_codes(250, '<batch>', 'infostack', 'LFIS', <monthly>)`; checked by SHA-256
  of the sorted code lists against the DB before sending. Sent 25 Nov ~19:50 Paris in the Gmail thread
  "LinkFinder LTD: Codes, Guarantee and Dates" (codes in the body). Cary needs them to test checkout by Fri 27 Nov.
- After Cary tests: reset the two test codes the same way as `infostack-test` above.
- Cost note: 25,000 credits/month for $399 once (we keep ~50%) is below our own lifetime Max ($599 for 25,000),
  The live `ltd_monthly_topup` tops 25,000 accounts back UP to 25,000 (no rollover); 12,000 accounts get +12,000 (rollover).
- Tested 25 Nov in rolled-back transactions: both test codes and a real $199 code redeem (12,000 / 25,000 credits,
  monthly allowance set), a used code is refused (`already_redeemed`), a month later the topup gives 199 → +12,000
  and 399 → back to 25,000. `/redeem-code?code=` prefills LFIS codes. Nothing kept: all codes still `available`.

## History page for lifetime-deal holders (6 Dec 2026)
History is gated by n8n's `issub`, which is true as soon as `plan_type` is not null. One-time buyers had no plan_type,
so they were locked out. Trigger `ltd_history_access` (migration `20261206100000_ltd_history_access.sql`) sets
`plan_type = 0` on any LTD grant (Dodo LTD, InfoStack `LFIS-`, AppSumo `LFAS-`) when the user has no plan of their own,
and puts it back to null when every LTD is removed and there is no subscription. 0 maps to no plan in the app (no plan
card, no annual banner). Backfilled 6 Dec: all 10 holders (4 AppSumo, 4 InfoStack, 2 Dodo/manual) → issub true.

## Wrap-up sent (6 Dec 2026, 10:17 Paris)
Reply to cary@infostack.io in "LinkFinder LTD: Codes, Guarantee and Dates": sale closed, 4 codes redeemed on our side
(3 × $99, 1 × $199 = $496 gross, ~$248 our 50%), asked for the sales report (codes sold per tier, refunds + codes,
net revenue and our share), payment due ~31 Dec (30 days after close), payment method to agree. Waiting on Cary.
