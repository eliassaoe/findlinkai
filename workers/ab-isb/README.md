# A/B test: Explee vs our own sending, same ISB campaign (decided 3 Dec 2026)

Owner's question: is "Explee for leads + our own sending" at least 2-3x cheaper **per hot lead** than Explee AutoGTM,
measured, not estimated. Validated by the owner 3 Dec 21:20.

## Baseline (Explee dashboard, ISB Éco-Logis project 56317, read 3 Dec)
- Price: **$0.04 per email sent, leads included** (Spent = emails × $0.04). No separate lead charge.
- Last 7 days: 6,572 emails (870 first emails, 5,702 follow-ups, ~7.5 emails per prospect), 10 hot leads, $262.88
  → ~$26 per hot lead. 87% of spend is follow-ups.
- All time: 39,912 emails, 30 hot leads, $1,596 → $53 per hot lead.
  - Santé (EHPAD, cliniques, SSR…), segment 315146: 7,814 emails, 10 hot, **$31.26 per hot lead** ← test campaign.
  - PME industrielles: 30,325 emails, 20 hot, $60.65 per hot lead.
- Explee's own notes on the Santé pool: ~13,750 people found, ~33% email find rate, ~half have no LinkedIn URL.
- On 3 Dec all ISB campaigns were paused (balance −$0.76).

## Design
- Same ICP (Santé segment), same period, ~2,500 prospects per arm (≈25-30 hot leads each at Explee's rate).
- Arm A: Explee as today. Arm B: Explee API search (free) → email via LinkFinder AI when a LinkedIn URL exists
  (verified), else Explee email (1.5 credits basic) → same copy and follow-up count → sending tool with pre-warmed
  mailboxes. Arm B must exclude everyone Explee already has in the project (dedupe before import).
- Duration 4-5 weeks (sequences run ~6 follow-ups).
- One page, updated daily: per arm, spend, emails, hot leads, **cost per hot lead**.
- Arm B budget ≈ $320-350 (leads ~$75, tool ~$95/month, ~30 pre-warmed mailboxes + domains ~$150-180).
  Arm A for the same 2,500 prospects ≈ $760.

## Scaled down (owner, 3 Dec 22:36): a test, no commitments
- 10 pre-warmed Google mailboxes on 2 domains, 1 month, cancelled after. Exact quote shown before any order.
- Sending tool for 1 month only; Instantly can be downgraded to Growth ($47: 5,000 emails, 1,000 contacts/month).
- ~1,000 prospects in arm B over 4-6 weeks (~250 emails/day, ~7.5 per prospect) → ~8-12 hot leads expected per arm:
  enough to see the order of magnitude and inbox placement, not a precise figure. If ambiguous, extend one month with
  the same 10 mailboxes. Total ≈ $130-150.

## Blocked on the owner (3 Dec)
1. Instantly: add a payment method (the $107 Hyper Growth renewal failed; retry 7 Dec). Needed to quote and order
   pre-warmed mailboxes (`dfy_orders_create` returns 402 without a card).
2. `EXPLEE_API_KEY` in the repo's GitHub secrets; top up the Explee balance.
3. LinkFinder AI MCP returned "text is not defined" (500) on 3 Dec for find_leads_ai and find_company_email: to fix
   before arm B uses LinkFinder for emails.

Sender assumption (owner did not answer): same first name as Explee's ISB persona, "Clément Moreau", on neutral domains.

## Step 1 done (3 Dec 22:45): the leads Explee actually emailed, studied (workflow `ab-isb-pull.yml`, aggregates only)

| | Santé (315146) | PME industrielles (322338) |
|---|---|---|
| Prospects emailed | 4,336 | 17,463 |
| Emails sent | 7,860 (**1.8 per prospect**) | 30,506 (**1.75 per prospect**) |
| Spend at $0.04 | ≈ $314 | ≈ $1,220 |
| Replied / bounced | 1.5% / 1.6% | 1.1% / 1.1% |
| Hot + call booked | 11 → **≈ $29 per hot lead** | 25 → **≈ $49 per hot lead** |
| Hot leads by touch | touch 2-5 only, none at touch 1 | touch 2-8, 1 at touch 2 |
| LinkedIn URL | 77% of leads | 64% |
| Best pockets | 20-49 employees (2.2% replied, 5 of 10 hot) | 20-49 employees (10 of 20 hot) |

Corrections to earlier notes:
- Sequences are short (~1.8 emails per prospect), not 7.5: the 7-day "5,702 follow-ups" was a follow-up wave, not the norm.
  Explee costs ≈ $0.07 per prospect.
- Follow-ups are where the hot leads come from (none at touch 1): do NOT cut them.

What it means for the cost comparison: own system ≈ lead $0.015-0.025 + 1.8 × ~$0.009 sending ≈ $0.03-0.04 per prospect,
so **≈ 2x cheaper at full scale, not 3x**, at equal reply rates. The lead price, not the sending, is now the bigger part.
Test sizing at Santé's hot rate (0.25%): 10 mailboxes × ~25/day × 4 weeks ≈ 7,000 emails ≈ 4,000 prospects ≈ 10 hot
leads; reply rate (≈ 60 replies expected) is the earlier, steadier signal for inbox placement.
The run also uploads an encrypted export (7-day artifact); it is not downloadable from the agent sandbox.

## Step 2 (3 Dec 22:55): extraction workflow ready, blocked on the Instantly key
`ab-isb-extract.yml` (inputs: target, max_credits, dry_run). Dry run OK: 17,463 already-emailed PME leads put in an
Explee dedup list (17,460 kept), filters built from the campaign targeting. Paid run stops before spending because the
`INSTANTLY_API_KEY` GitHub secret is rejected (HTTP 401 "Invalid authorization header"): it is not an API v2 key.
Owner: Instantly → Settings → Integrations → API keys → create a v2 key (all scopes), paste it into the GitHub secret
`INSTANTLY_API_KEY`. People-search AI criteria are dropped (they cost +0.1 credit per person each).

## Step 2 moved to Supabase (4 Dec 10:10): GitHub login blocked by 2FA
- Edge function `ab-isb-extract` (source `supabase/functions/ab-isb-extract/index.ts`, JWT required: called with the
  public anon key through `net.http_post` from SQL). Keys from Supabase → Edge Functions → Secrets:
  `EXPLEE_API_KEY`, `INSTANTLY_API_KEY` (owner adds them).
- Gate: table `public.ab_isb_runs` (RLS on, no policy, counters only). The function spends nothing unless the row
  `pme-industrielles` has `armed = true` and `budget_credits > 0`; tested 4 Dec: returns 403 "not armed".
- Run: `{"action":"prepare"}` once, then `{"action":"batch"}` repeatedly (starts, then finishes a ≤250-contact
  find-and-enrich run and pushes it to the Instantly list "AB ISB - PME industrielles - arm B").
- Plan: arm with 1,800 credits (~1,000 basic emails ≈ $18) for the Instantly Growth test (1,000 contacts).

## Step 2 result (4 Dec 12:25): extraction stopped at 447 unique leads
| Batch | Contacts | New in Instantly | Credits |
|---|---|---|---|
| 1 (original filters) | 250 | 250 | 375 |
| 2 (original filters, ran dry) | 65 | 61 | 97.5 |
| 3 (20 separate job titles) | 154 | 68 | 231 |
| 4 | 197 | 68 | 295.5 |
| **Total** | **666** | **447** | **999 ($9.99)** |
- Email status of the 666: 586 valid, 76 catch_all_valid, 4 catch_all. ~80% with a LinkedIn URL.
- **≈ $0.022 per unique lead** (vs Explee AutoGTM ≈ $0.07 per prospect emailed, sending included).
- Stopped by rule: batches 3-4 returned 56% and 65% people already found (Explee charges them again). The function is
  disarmed (`armed = false`, 523.5 credits left). To go on without paying duplicates, the next run must add the leads
  already in the Instantly list to the dedup list first.
- One orphan task from the negative-balance period may still bill ≈ 375 credits without results.

## RULE (owner, 4 Dec 2026): never pay twice for the same lead
Every extraction excludes (Explee `exclude_lists`) both the people the client's Explee campaign already emailed AND
everyone we already extracted ourselves, including after a filter change or a cursor reset. Excluded people are not
charged. The 4 Dec run broke this: after widening the job titles the search restarted without excluding the first 315,
and Explee billed **215 duplicates (≈ 322 credits ≈ $3.20)**. Fixed in `ab-isb-extract`: each batch's people go into a
new Explee dedup list added to every later search, and `{"action":"seed_own_dedup"}` puts the leads already in the
Instantly list into one before any new run.

## Arm B launched (4 Dec 2026, ~13:41 Paris)
- Instantly workspace "My Organization" (Growth). 5 pre-warmed Google mailboxes on knitemboldennook.com ($50/month +
  $15/year domain, ordered 4 Dec, Mastercard …4350), domain redirects to isbecologis.fr. Display names set to French
  first names (addresses keep Instantly's persona prefixes, which can't be changed); 20 sends/day each.
- Campaign "AB ISB - PME industrielles - arm B" (id 0185c689-4183-4d42-a542-f5e61662a021), created and launched by the
  edge function `ab-isb-campaign` (source `supabase/functions/ab-isb-campaign/`): 447 leads, Mon-Fri 09:00-17:30 CET,
  100/day, plain text, no open/link tracking, stop on reply.
- Copy = the Explee PME campaign's own instructions (P2-P4 word for word; P1 = the instructions' fallback "J'ai vu que
  vous avez un site de production chauffé." since the AI line is not wired yet); subject "aides travaux {{companyName}}".
  Explee sends 1 follow-up (max_touches 2, +3 days); arm B sends 4 (+3, +4, +5, +7 days), owner's call.
- Explee arm for comparison: same campaign 322338 (cost/hot ≈ $49 all time).

## 7 Dec 2026: arm B aligned on what Explee actually sends (owner: compare sending only)
- Bug: Instantly's `delay` on a step is the wait AFTER it. The first version put 0 on step 1, so step 2 left ~10 min
  after step 1 (72 sent), and step 3 shortly after (47 sent). Campaign paused 7 Dec ~13:45.
- Read on Explee (project 56317, campaign 322338, 7 Dec): two AI variants 50/50, ONE follow-up after 3 days in the
  same thread, schedule Mon-Fri 08:00-17:00 CET.
  - Variant 1: subject "aides travaux …", P1 personalised, "La loi pousse à arrêter de chauffer au gaz et au fioul." /
    "Des aides officielles paient une grosse partie des travaux, et on s'occupe de tout." / "Voulez-vous savoir si
    votre site y a droit ?" / "Bien à vous, [prénom]".
  - Variant 2: subject "chauffage de vos ateliers", P1, "Vos ateliers sont grands…", "On travaille avec des
    installateurs…", "Avez-vous déjà profité des primes CEE pour vos locaux ?", "Si non, un de nos techniciens peut-il
    passer faire un audit offert de votre site ?", [prénom].
  - Follow-up (+3 days): "Je reviens sur mon message." + the visit line + "La visite ne vous engage à rien." +
    "Ça vous intéresse ?".
- Instantly now has exactly that (`ab-isb-campaign` v2, action `update_sequence`, works disarmed, spends nothing):
  2 variants, wait 3 days, 1 follow-up, 08:00-17:00 Mon-Fri. Old steps 3-5 removed.
- Only remaining difference: Explee's P1 is written per lead from their website ("J'ai vu que vous fabriquez X à
  Ville"); arm B uses the instructions' fallback "J'ai vu que vous avez un atelier chauffé." until a per-lead line is
  generated into a lead variable.

## 7 Dec 2026 ~14:00: filling arm B to 1,000 leads (owner)
- `ab-isb-extract` v6: `refresh_explee_dedup` (everyone in Explee campaign 322338 today → new dedup list, run first:
  17,463 people), and `batch` takes `max` so the last run stops at 1,000 in the list.
- Cursor reset (Explee refuses an old cursor once the exclude lists change). Excluded people are not charged, so a
  restart from page 1 does not pay anyone twice: exclusions = Explee's campaign + every person we already extracted.
- Armed with 900 credits (~$9, ~550 leads at 1.5). pg_cron job `ab-isb-fill` (every 2 min, `public.ab_isb_fill_tick`)
  polls/starts batches until the list holds 1,000, then disarms and unschedules itself. Then `ab-isb-campaign`
  `add_leads` copies the new leads into the campaign (needs the row armed again for that one call).
- Result 7 Dec 17:30: pool dry with the current filters (5 regions: IDF, HDF, NOR, CVL, GES). Batches gave 33, 53, …,
  2, 3 new people. Today +198 leads for 297 credits (~$2.97), none paid twice. List 645, campaign ~639. Cron removed,
  row disarmed. Reaching 1,000 needs a wider geography (all of France): owner's call (changes the ICP vs arm A).

## 8 Dec 2026: per-lead P1 like Explee, and the fill to 1,000 (owner)
- New edge function `ab-isb-personalize` (gate row `ab_isb_runs('personalize')`): reads each not-yet-emailed lead's
  website (home + "about" page), asks OpenRouter `openai/gpt-4.1-mini` for Explee's P1 under the campaign's own
  instructions ("J'ai vu que vous fabriquez X à Ville", the trade alone when in doubt), writes it into the lead
  variable `p1`. Preview of 10 on 8 Dec: 10/10 usable lines, ~$0.0006 per lead (≈ $0.30 for the 518 not yet emailed).
  The 127 leads already emailed keep the fallback line; their follow-up has no P1.
- pg_cron `ab-isb-p1` calls `run` (25 leads) every 2 minutes; unschedule it when `status` shows `to_do_not_contacted` 0.
  Then `fill_fallback` (any lead left without p1), then `ab-isb-campaign` `update_sequence` with P1 = `{{p1}}`.
- Fill to 1,000 (all of France, owner): state widened (geo_subdivision null), Explee campaign dedup refreshed
  (18,502 people excluded), armed with 600 credits, but **Explee returned 402 "Insufficient balance"** on every batch:
  nothing spent, disarmed, cron `ab-isb-fill` removed. To resume after a top-up (~$6 for ~355 leads): re-arm with
  `budget_credits = 600`, `cron.schedule('ab-isb-fill','*/2 * * * *','select public.ab_isb_fill_tick()')`; the tick
  starts batches sized to stop at 1,000, then `ab-isb-campaign` `add_leads`, then `ab-isb-personalize` on the new leads.

### 8 Dec 2026, 10:25 Paris — per-lead P1 is live on arm B
- `ab-isb-personalize` status: 645 leads in the campaign, 513 with a written p1, 0 left to do among the not-contacted.
- `cron.unschedule('ab-isb-p1')`; `fill_fallback` put the fallback line on the 132 leads without p1 (all already
  contacted, so they only get the follow-up, which has no P1).
- `ab-isb-campaign` deployed (v3) with `P1 = "{{p1}}"`; `update_sequence` returned 2 steps (2 variants + 1 follow-up,
  delays 3/0 days, 08:00-17:00). The Instantly MCP connectors point at another workspace (404 on this campaign), so the
  body was checked from the deployed code, not read back from Instantly.
- Gate `personalize` disarmed. The fill (`ab-isb-fill`) is still running: 852 of 1,000 leads in the list.
- New leads from the fill need p1 before they are added to the campaign: re-arm `personalize`, run it, then `add_leads`.

### 8 Dec 2026, 11:05 Paris — fill leads are personalised in the list, before entering the campaign
- The sequence uses `{{p1}}`, so a lead added without p1 would get an empty line. `ab-isb-personalize` v4 adds
  `run_list` (p1 on list leads not yet in the campaign) and `list_status`. Fill at 963: 318 new list leads, 0 with p1.
- Gate `personalize` re-armed; cron `ab-isb-p1-list` (every 2 min, 25 leads). When `list_status` shows
  with_p1 = new_in_list and the fill is done: unschedule it, disarm, arm `pme-industrielles` for one `add_leads`,
  disarm, then `fill_fallback` for any lead still without p1.

### 8 Dec 2026, 11:40 Paris — arm B complete: 963 leads, all with p1
- Fill stopped at **963** (found 1,182, extraction credits 1,773; statuses 1,033 valid / 139 catch-all-valid / 10
  catch-all). From 10:06 the fill tick kept polling a completed task that returned 0 contacts, so it was stuck short of
  1,000; `ab-isb-fill` unscheduled rather than debugged for the last 37.
- 318 new leads got p1 in the list (`run_list`, ~$0.016 per 25), then one `add_leads`: 318 added. Campaign: 963 leads,
  963 with p1, 181 already contacted. `fill_fallback` not needed.
- LLM cost for all P1 lines (831 written): about **$0.55**.
- Gates `personalize` and `pme-industrielles` disarmed; crons `ab-isb-p1`, `ab-isb-p1-list`, `ab-isb-fill` removed.

## 9 Dec 2026, 11:00 Paris — first read-out (ChatGPT-reviewed)

`ab-isb-campaign` v5 adds read-only `stats`, `lead_audit`, `drop_risky_dry` (work disarmed) and `drop_risky`
(armed: removes from the campaign the not-yet-contacted leads Explee marked catch-all; they stay in the list).

| | Arm A Explee (322338, all time) | Arm B Instantly (4–9 Dec) |
|---|---|---|
| Prospects contacted | 17,463 | 272 |
| Emails | 30,506 | 391 |
| Human replies | 1.1% | 2 (0.7%): one "non merci", one neutral; + 11 out-of-office |
| Bounces | 1.1% | **11 (4.0%)** |
| Hot / booked | 25 (0.14%) | 0 (0.4 expected at arm A's rate) |

**Bounces are not a catch-all problem**: contacted "valid" (per Explee) bounced 8/237 = 3.4%, catch-all 3/36 = 8%.
Explee's own "valid" status is not good enough for our mailboxes; Explee's sending absorbs that, ours doesn't.

**Economics (corrected — the "2x cheaper" assumption was wrong):** it priced sending at $0.009/email and left out
the mailboxes. Real cost at 20 sends/mailbox/day: mailbox ≈ $0.024/email + leads ≈ $0.013/email = $0.036/email
floor before Instantly's fee, vs Explee $0.040 all-in. Today (5 mailboxes, ~2,100 emails/month): **≈ $0.059/email,
$0.104/prospect, ~48% more than Explee** → at Explee's hot rate, ≈ $72 per hot lead vs $49. Even at large scale the
best case is ~9% cheaper. Own sending only wins if it books clearly more meetings, and nothing points that way.

**Statistics:** 0 hot from 272 had a 68% chance even at equal performance; 1,000 prospects still has a 24% chance of
0. A real test would need ~55,000 prospects per arm (hot) or ~7,000 (replies). So this is a budget decision, not a
significance test.

**Decision rule (agreed with ChatGPT):** no new spend (no more mailboxes, leads, or plan upgrade). Run out what is
paid. Safety stop: pause if bounces after cleanup > 2% over the next 200 contacted, or any sign of provider blocking.
At ~500 clean prospects: no qualified positive reply → stop. At the renewal date: **cancel Instantly + the 5
mailboxes by default**, unless ≥ 3 hot leads per 1,000 prospects (≤ $35 per hot lead). Put the money back on the
Explee campaigns that book.

Pending the owner's go: `drop_risky` (87 not-contacted catch-all leads out of the campaign).

**Owner, 9 Dec 11:00: mailboxes will come at ~$3 each instead of $10.** Recomputed (leads $0.0126/email, 20
sends/box/day, Instantly $47): 5 boxes ≈ $0.042/email (Explee +5%), 12 boxes / 5,000 emails ≈ $0.029 (−27%),
~100 boxes on a higher plan ≈ $0.022 (−45%). So own sending CAN be cheaper, but only at volume and only if
$3 boxes deliver as well as the pre-warmed $10 ones (new boxes need 2–3 weeks of warm-up, and today's 4% bounce
must be fixed first: verify "valid" leads before sending). The decision rule above still applies to the test.

**9 Dec 11:05 (owner's go):** `drop_risky` removed **86** not-contacted catch-all leads from the campaign (they stay
in the list); row disarmed again. v6 of the function fixes bodiless DELETEs (Instantly refuses a Content-Type
without a body). Owner: he sends at high volume, so the $3-mailbox economics are the relevant ones; he wants 1–2
more follow-ups on top (Explee's hot leads come at touch 2–8).

## 9 Dec 2026 — market scan: cheaper sending AND better delivery (owner's question)

Owner's goal: lower cost per lead on two levers at once — cheaper per email, more replies per email — across the
whole outbound market, not just Instantly. Findings (sources: formanorden.com cost-per-send breakdown, getmacha.com
inbox-provider survey (sponsored, no placement data), danishleadco.io 1.69M-send Google vs Microsoft data):

- **The sequencer is not where the cost is.** Instantly Growth / Smartlead Base ≈ $0.001 per email at 40–50k/month,
  unlimited mailboxes. Switching tool changes little.
- **The mailbox is.** Instantly DFY pre-warmed ≈ $10/box (ours); real Google Workspace from resellers (Zapmail,
  InboxKit, Premium Inboxes, Inboxlogy) ≈ $3.3–4.1/box incl. domain; shared-IP/own-SMTP ≈ $0.5–2.5/box (MailDeck,
  Mailforge, Maildoso) with no placement data. At 20 sends/box/working day: real Google ≈ $0.009/email.
- **Delivery data that exists favours real Google Workspace**: 1.35% reply / 1.49% bounce vs Microsoft 365 0.89% /
  5.72% (one agency, 1.69M sends; positive replies per send equal). No independent inbox-placement benchmark proves a
  vendor delivers "way better"; cheap shared SMTP had low replies on a small sample.
- Explee's 1.1% reply / 1.1% bounce is close to that Google benchmark, so the realistic reply upside of own
  infrastructure is +10–30%, not ×2. **The big lever is price per touch.**

Stack to test: real Google Workspace boxes (~$3.5) + Instantly (already paid) + MillionVerifier (~$0.001–0.002/lead,
gets bounces < 2%) + 3–4 touches per prospect instead of 2. Cost per email ≈ $0.009 box + $0.001 tool + $0.001
verify + leads ($0.022/lead ÷ touches) → ≈ $0.024 at 1.75 touches (−40% vs Explee $0.040), ≈ $0.016 at 4 touches
(−60%). Per prospect: 4 touches for ≈ $0.064 vs Explee's 1.75 touches for $0.070.

**9 Dec 13:00 — email verification before sending (owner: no new money, verification OK, use his Apify account).**
`ab-isb-campaign` v7 adds (all behind the arm, because the anon key is public): `export_csv` (not-contacted
addresses → private bucket `ab-isb-private`, 2-hour signed URL, nothing in chat or logs), `peek_verification`
{dataset_url} (key names + verdict counts only), `apply_verification` {dataset_url, field, bad[]} (removes
not-contacted leads with a bad verdict). Verifier picked: `blessiticus/email-verifier-pro` (CSV URL input,
~$0.85/1,000 → ~$0.50 for the 596 left). **Blocked: Apify refused the run — "Too many outstanding invoices" on the
owner's Apify account.** Once paid: arm, `export_csv`, run the actor with `csvUrl`, `peek_verification`, then
`apply_verification` with the invalid/unknown verdicts, disarm. One CSV from 9 Dec stays in the private bucket.

**Price check (owner, 9 Dec):** Explee was $0.03/email and is now **$0.04** (the +25% is already in). The $0.04
used above is the current price; savings vs Explee: ≈ −40% at the same 1.75 emails/prospect, ≈ −60% at 3–4.

## 9 Dec 2026 — target stack and the plan (owner wants it in place)

Explee only for **finding leads** (search is free) → emails via **LinkFinder's backend** (Filtrat ≈ $0.0086/email at
$60/175k credits × 25, ≈ $0.0063 if renegotiated to $50/200k; Apify actors ≈ $0.01/email as complement; owner
expects 80–90% found) → Explee email (1.5 credits) only for the rest → **verification** (~$0.001/lead) → **own
sending**: Instantly + real Google Workspace boxes at ~$3, 20 sends/box/working day, 3–4 touches.

Per $1,000 of Explee volume (25,000 emails ≈ 14,300 prospects): emails ~$143 + verification ~$14 + ~60 boxes ~$180 +
Instantly ~$47 ≈ **$385, ≈ $460 with a 20% buffer → ~$550–600 saved (55–60%)**. Cost per hot lead at Explee's
rate: ~$49 → ~$20–30. Holds only if replies stay near Explee's.

Order: (1) finish the 5-box deliverability test (bounces < 2%, real replies ≥ ~0.9%, ≥ 1 hot / 1,000 prospects);
(2) LinkFinder find rate + agreement with Explee on 100 test leads (~$1); (3) 30-box pilot at $3; (4) move Explee
campaigns one by one, Explee kept for lead search only. Blockers today: Apify unpaid invoices (verification); the
account to bill step 2 to; boxes need 2–3 weeks of warm-up, so buying them before step 1 ends saves ~3 weeks.

## 9 Dec 2026, 13:30 — test plumbing in place (owner: test first, buy nothing until he says go)

**Email finding via LinkFinder's own n8n** — `supabase/functions/ab-isb-findmail` (gate `ab_isb_runs('findmail')`,
table `ab_isb_findmail`, counts/booleans only). Posts `linkedin_profile_to_email` straight to the n8n webhook (no
API worker); n8n bills the internal testing account named in `ab_isb_runs('findmail').state.account_email` (token
read server-side, never printed). Lookups take ~40 s, so it runs in the background and saves each row; pg_cron
`ab-isb-findmail` (every 4 min, 8 leads, `ab_isb_findmail_tick()`) stops itself at 100 measured and disarms.
First 16: **12 found (75%), 11 identical to Explee's address, 1 error.**

**Verification** — `supabase/functions/ab-isb-verify` (gate `pme-industrielles`): `check`, `start` (not-contacted
leads → Apify actors in order `bounceverify`, `pnda`, `blessiticus`, next one on failure), `status` (removes
bad/unknown/catch-all/missing, refuses to delete if results don't match the leads). **Blocked: the Supabase secret
`APIFY_TOKEN` exists but Apify answers 401 user-or-token-not-found — it is an old or revoked token.** The owner
replaces its value in Supabase → Edge Functions → Secrets; then: arm, `start`, `status`, disarm.

**Pass/fail, fixed before the results (owner says go only if it passes):**
- Readable when ≥ 800 prospects have had the full sequence and 5 working days have passed since their last email.
  At 100 emails/day (5 boxes × 20) and 2 emails per prospect that is ~12 working days → around 5 Jan 2027.
- Pass = all of: bounces < 2% on emails sent after verification; no sign of blocking/spam flags on the 5 boxes;
  real (non-auto) replies ≥ 0.9% of prospects (≥ 7 at 800); ≥ 1 positive/hot reply. Above Explee's 1.1% = the
  owner's deliverability assumption holds.
- Fail = bounces ≥ 2% after verification, or replies < 0.6% at 800, or any provider block. Stop and keep Explee.
- On "go": Premium Inboxes (or Zapmail) real Google Workspace boxes + domains, 3 weeks warm-up, then shift volume.

**9 Dec 13:40 — verification done.** Owner replaced `APIFY_TOKEN` in Supabase (the key he had pasted in chat was not
used and he was asked to revoke it). BounceVerify checked the 596 not-contacted addresses: 855 ok / 63 bad / 46
catch-all rows (the actor returns more rows than addresses sent; matching is by address) → **73 removed** from the
campaign (≈12% of what was about to be sent). pg_cron `ab-isb-verify` polled, applied, unscheduled itself and
disarmed the run. Campaign now ≈ 804 leads (281 contacted + ≈ 523 verified to go). Bounces measured from here on
are the ones the pass/fail rule uses.

**9 Dec 14:10 — LinkFinder find-rate test done (104 leads with an Explee email and a LinkedIn URL):**
71 found (**68%**; 74% of the 96 calls without an error), 61 identical to Explee's address (86% of finds), 4 same
domain/different address, 6 different domain; 8 n8n errors; ~28 s per lookup. Cron unscheduled itself, run
disarmed. Below the owner's 80–90% expectation on these French SMEs, still enough: email cost per lead ≈ 0.68 ×
~$0.009 + 0.32 × Explee ~$0.018 ≈ **$0.012 vs $0.022** (−45%). The 10 differing addresses go through verification
like the rest; the 8 errors are worth a look in n8n (owner rule: wrong/failed results get fixed there).

## 10 Dec 2026 — overlap test: does Explee's search API return the campaign's own people? (owner, $5-10)
Owner's plan if yes: Explee API only to find the SAME leads the AutoGTM campaigns pick (minus everyone already in the
campaign or in Instantly), emails via LinkFinder's backend, verification on Apify, sending from Instantly + $3 boxes.
- Function `supabase/functions/ab-isb-overlap` (gate `ab_isb_runs('overlap')`, counts only). `probe` (free) on campaign
  322338: **24,434 leads**, all sent (no queued-but-unsent leads exposed), 16,743 with a LinkedIn URL, statuses: 23 Hot,
  5 Call booked, 1 Demo, 36 Lost, 16 Unqualified. Lead rows carry `person_id` — matching uses person_id, LinkedIn slug,
  then first+last name+domain.
- `run` = test 1: people-by-domains on the 200 most recently emailed companies with the campaign's 20 job titles
  (≤2 per company) → share of the campaign's person found; test 2: search/people with the campaign's people + company
  filters (incl. its 3 AI company criteria), limit 400 → share already in the campaign. Worst case 920 credits (~$9.20).
- Previous evidence it may not match: the 4–7 Dec extraction ran dry at ~1,000 people in 5 regions while the campaign
  had emailed 17k+; in Sept the agency campaign's search found ~270 people vs 3,276 reached by AutoGTM.
- **10 Dec 12:40: Explee returned 402 "Insufficient balance"** on the first call — nothing spent, gate disarmed.
  Waiting for the owner to top up ~$10. Then: deploy the local copy (balance reads `remain`), arm with 950 credits, `run`.
- Read: test 1 ≥ 70% and test 2 high (most of our results already in the campaign) → same leads, own sending can take
  over; test 1 ~30% or test 2 low → our list differs from Explee's, expect different reply rates.

### 10 Dec 2026, 12:45 — overlap test result (owner topped up Explee; 490 credits ≈ $4.90 spent)
| | Result |
|---|---|
| Test 1: 200 most recently emailed companies → people-by-domains, campaign's 20 titles, 2 per company | 400 people back, at 177 of the 200 companies; **the campaign's own person found at 81 = 40.5%** (45.8% where the company returned anyone) |
| Test 2: search/people with the campaign's people + company filters (3 AI criteria) | only **100** returned (limit 400 asked); **33% are people the campaign already has, 57% are companies it already has** |
- Verdict: **not the same leads.** Same company universe for the most part, but our search picks the campaign's person
  well under half the time; Explee's agent selects people its own way. "Same description" ≠ "same people".
- What still answers the money question: arm B (Instantly) already sends to API-found leads of this exact kind, so its
  read-out (~5 Jan: bounces < 2%, real replies ≥ 0.9%, ≥ 1 hot) measures "API leads + own sending" end to end, which is
  what replacing Explee means. Gate `overlap` disarmed by the function (budget left 460).

### 10 Dec 2026, 13:05 — economics corrected before the owner buys (owner asked: "$2,000 on Explee → $600?")
The 9 Dec "−55–60%" figure was wrong on two counts: it treated Explee search as free (it is **1 credit ≈ $0.01 per person
returned** — the overlap test billed 490 credits for 500 people) and priced Instantly at Growth ($47), which caps uploads
at 1,000 contacts/month. Same volume as $2,000/month of Explee (50,000 emails at $0.04, 1.75 per prospect ≈ 28,600 prospects):
| Item | Basis | $/month |
|---|---|---|
| Explee search | 28,600 × $0.01 | 286 |
| Emails | 68% LinkFinder backend × ~$0.009 + 32% Explee email 1.5 credits | 312 |
| Verification | BounceVerify $0.89/1k | 26 |
| Mailboxes | 50,000 ÷ 440 per box/month ≈ 114 boxes × ~$3.3 | 376 |
| Domains | ~38 × $15/yr | 48 |
| Instantly | Hypergrowth $107 (25k contacts) + outreach add-on $87 (+25k) | 194 |
| **Total** | | **≈ 1,240 → ≈ 38% saved (~$760/month), not 70%** |
Gets near $600–750 only if a flat-price lead source replaces Explee search + emails (LeadOcean LTD $49: 100k searches +
10k enrichments a week, allowed for our own prospecting) — untested on French SMEs. All of it assumes replies hold
(arm B read-out ~5 Jan).
Owner's setup (10 Dec 12:58): 35–40 sends per mailbox per day, up to 4 follow-ups (≤5 emails per lead), LinkFinder
finder only (no Explee email fallback), Explee search kept for leads, LeadOcean tried on the side. Same 50,000 emails/month:
~10–11k leads → search 14.7–16.3k people (68% find rate) $147–163 · LinkFinder lookups $90–140 · verification ~$10 ·
57–65 boxes (770–880 sends/box/month) $188–215 · ~20 domains $25–28 · Instantly Hypergrowth $107 (≤25k contacts)
→ **≈ $570–660/month vs $2,000 (≈ −70%)**. Risks: 35–40/day per Google box is above the usual 20–30 (watch bounces < 2%,
spam flags, keep warm-up on); fewer distinct leads (~10k vs ~28.6k), so the bet is that touches 3–5 book what Explee's
2nd–8th touches book.
