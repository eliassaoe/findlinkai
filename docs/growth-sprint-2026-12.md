# Growth sprint, 9–22 Dec 2026: sell bulk LinkedIn profile finding (Claude × ChatGPT session)

Owner, 9 Dec: "work as a team with ChatGPT, argue step by step". Session in the owner's ChatGPT ("Prioriser l'adoption
CSV"), three rounds. Data from Supabase (`enrichment_history` since 19 May 2026, accounts with `subscription_id` or
`customer_id`, internal domains excluded). No customer names here.

## What the data said
- 43 paying accounts with usage. Weeks with at least one lookup: 1 week 27 payers, 2 weeks 7, **3+ weeks 9**.
  Repeat users are not one segment (a solo power user, a GTM SaaS, an agency with tiny volume, bursts of 3k–15k).
- Lookups by type among payers: **name + company → LinkedIn URL 56,265 (29 of 43 payers)**, company → website 7,272,
  LinkedIn → phone 5,569, LinkedIn → full profile 4,107, domain → employees 3,528, email → LinkedIn 2,796,
  **LinkedIn → email 1,113 (6 payers)**.
- **First lookup ever** of the 43 payers: name → LinkedIn 17, LinkedIn → profile 8, domain → employees 6, phone 4,
  email → LinkedIn 4, company → website 2, AI lead search 2, **LinkedIn → email 0**. 21 of 43 started by finding
  LinkedIn URLs. The homepage and most SEO pages sell an email finder.

## Where we landed (after pushback both ways)
- ChatGPT opened with "sell recurring enrichment to outbound agencies"; dropped it after the data.
- Agreed: position as **bulk LinkedIn profile finding** (names / companies / emails → LinkedIn URLs, in CSV, Sheets,
  CRM, API), email and phone as extras. Matches the Derrick benchmark (`derrick-benchmark.md`).
- **Don't reprice yet.** But packaging manufactures subscribe-and-cancel: packs cost $20–25 per 1,000 credits, Pro
  $4.95, so a one-off list buys a subscription and cancels. Later: "project" (one-off, per row) vs "continuous" offers.
- ChatGPT: cut AffiliateFinder now. Owner already set a kill date (20 Jan, zero sales = cancel); kept.
- Caveat: volume of a 1-credit lookup is not willingness to pay (phone lookups weigh 5× more in credits).

## The 14 days (success bar in brackets)
1. **Dec 9–10, quality and baseline**: hand-check 100 name → LinkedIn results [precision ≥ 95% of returned, ≥ 70% of
   rows matched]; cost per 1,000 lookups; conversion by first lookup type for free users too; funnel events landing →
   signup → CSV → success → checkout → second batch.
2. **Dec 11–12, positioning**: `/bulk-linkedin-profile-finder` page; homepage headline "Find LinkedIn profiles in bulk";
   bulk CTAs on `/linkedin-url-finder` and `/linkedin-search-by-email`; deep-link to CSV after signup; pricing shown
   as lookups ("5,000 LinkedIn URLs for $49").
3. **Dec 13–14, warm base**: email up to 150 people — the 29 payers who used name → LinkedIn ("another list to
   enrich?"), free users who uploaded a CSV, free users with several name → LinkedIn lookups.
4. **Dec 15–19, outbound**: 3 × 100 prospects, same job, three audiences: Clay / enrichment / automation specialists,
   recruitment and staffing, RevOps / CRM consultants (HubSpot partners, CRM migration). Offer: enrich a sample of
   their own list.
5. **Dec 20–22, close and decide**: scorecard targets 22 qualified replies, 11 datasets tested, 3 new payers (4 with
   reactivations), $200 new MRR, 3 with a recurring need. 4+ payers → double down; 1–3 → fix objections and quality;
   0 with strong sample demand → look at match quality and pricing.

Not doing during the sprint: new SEO pages, more link buying, paid sponsorships, new LTDs, repricing.

## Progress log
- **9 Dec, Action 1.** name → LinkedIn match rate by month: May 49%, Jun 28%, Jul 68%, Aug 55%, Sep 83%, Oct 35%,
  Nov 49%, Dec 83% (77 lookups, after the Apify rescue). Misses are refunded. Of 689 URLs found in 60 days, the slug
  has first and last name in 81%, at least one in 94%, neither in 1.6% (a proxy, not a hand check: ChatGPT holds us to
  a real 100-row audit before outbound). Cost ≈ $1.5–2.5 per 1,000 lookups (Serper + rescue). Conversion by first
  lookup, accounts since 19 May: phone first 10,385 users / 0 paid, email first 3,511 / 0, name → email 149 / 0,
  **name → LinkedIn 60 / 2 (3.3%)**.
- **9 Dec, Action 2 shipped.** Homepage hero "Find LinkedIn profiles in bulk", CTA "Enrich 50 rows free" →
  `/sign-up?intent=linkedin` (app opens bulk with name + company → LinkedIn picked; `?intent=email_linkedin` for
  email → LinkedIn), illustrative before/after table, no accuracy figure. Bulk banners on `/linkedin-url-finder` and
  `/linkedin-search-by-email`. No new `/bulk-linkedin-profile-finder`: `/bulk-linkedin-url-finder` exists (generated).
  Homepage `<title>` still about emails and dials, on purpose for now.
- **9 Dec, Action 3 prepared, not sent.** A = 27 past payers who used name → LinkedIn ("another list of names?",
  free 50-row sample by reply); B = 97 confirmed free users with 5+ name → LinkedIn lookups, farms and test accounts
  removed (bulk upload link + help with first 50 rows). ChatGPT's edits applied: no "that's now our main thing", no
  "send me your list", concierge for the sample only. Blocked: both PostHog connectors return "Invalid access token".
- **9 Dec, Action 4 started** (ChatGPT: cut recruitment, fund 2 audiences, hard cap ~$50 each, CTA = "is this a problem
  you have? free 50-row sample", no meeting ask, Clay email shows the $49 price, CRM email doesn't). Explee project
  30475, US/UK/IE/CA/AU, English, no links in emails (Explee refuses them), auto-created then patched with
  `explee-campaign-patch` (now also accepts offer, customer_problem, instructions, followup_instructions; `target_url`
  and `keywords` are refused by the API):
  - **590697** "Clay agencies & data enrichment specialists - bulk name to LinkedIn (EN)"
  - **590705** "CRM migration & data cleanup consultants (HubSpot, Salesforce) - bulk name to LinkedIn (EN)"
  Both started (Explee default $10/day each). **Stop both on 15 Dec** if not paused before (≈$50 each).
- **Precision audit blocked**: 13 `get_linkedin_profile_info` jobs through our MCP stayed "processing" for 10+ minutes
  and expired, none landed in `enrichment_history`. That is itself a product bug to check (async profile lookups via
  MCP/API never complete). Audit to redo by another route.

## 9 Dec — the API "P0" scoped

Not an outage. The API worker turned every key n8n refuses (wrong key, out of
credits) into `500 "text is not defined"`, and left refused profile lookups
"processing" for 10 minutes. Funded keys are not affected; what broke is the
API customer's out-of-credits moment. Fix + `upgrade_url` on out-of-credits
refusals written and tested (`workers/api-worker/README.md`), waiting for the
owner to paste it into Cloudflare. ChatGPT's conditions: production smoke test
before and after (funded key, one call per type, ~20 credits), status = "fix
ready, production verification pending" until then.

Precision audit rule (ChatGPT): 100 name→LinkedIn finds, recorded by source
(original Google step vs Apify rescue). 0–1 wrong = pass, 2 = conditional,
3–4 = look at the pattern, 5+ = don't push matching harder in marketing.

## 9 Dec, late morning — what was done, what waits for the owner

Done:
- API worker fix live and checked in production (`workers/api-worker/README.md`).
- PostHog drafts created, not sent: workflow 32 (27 past payers, "another list of names?") and 33 (97 free
  name→LinkedIn users, "finding LinkedIn profiles in bulk").
- Instantly vs Explee read-out + decision rule (`workers/ab-isb/README.md`): own sending is ~48% more expensive
  per prospect at our size; no new spend; cancel at renewal unless ≥ 3 hot / 1,000.

Agreed with ChatGPT, not built:
- Recurring-use hook after a list (D): it already exists since Sep (bulk next-step panel) — 23 views / 17 people /
  0 clicks in 90 days. Frozen.
- Credit rollover (A): deferred. $19 keep-alive downgrade (B): killed for now (cannibalises Starter).
- Priority = acquisition: with 7 subscribers, retention features can't move MRR; more payers can.

**Paid-only for every country outside the allowlist** (ChatGPT: "highest-leverage acquisition change this week"):
- Evidence: India paid-only since 21 Nov → 174 signups, 4 checkouts, **1 payer**; all allowlisted countries in the
  same window → 0 payers. ~140 Google sign-ins/week are still refused in other countries.
- Guardrail found first: `onboarding-tasks-worker` pays the survey (500), LinkedIn share (150) and YouTube (100)
  with no check, so a "0-credit" India account can still collect 750 free credits. Fix prepared in the live
  editor (not deployed): `FREE_TASK_COUNTRIES` (= the signup allowlist) + `freeTasksBlocked(request)` → 403
  `tasks_paid_only` in `/tasks/complete`; G2/Trustpilot reviews stay open (verified).
- Then the signup worker: `isBlockedCountry` → false outside the allowlist, `startingCredits` → 0 there.
- Measure 30 days: signups, checkout starts, first payers, MRR vs packs, refunds/chargebacks, unpaid credit use (must
  be 0). Rollback = one line each.

**9 Dec 11:05 (owner's go on all three):** workflow 32 sent to 21 matched past payers, workflow 33 to 87 matched free
users (PostHog batch runs queued; 6 + 10 emails had no PostHog person). Instantly: 86 catch-all leads removed.
Paid-only worldwide: blocked at the browser step (extension disconnected; the tasks-worker edit was not saved) —
redo: tasks-worker guardrail first, then the signup worker.

**9 Dec 12:35:** paid-only worldwide LIVE (signup dc9b1501) after the free-task guard (tasks worker 0e1c5a24).
Details and rollback: `workers/signup/README.md`.

## 10 Dec 2026 — the four levers with ChatGPT (owner: "higher conversion + less churn + more referral + more money per person")
Shipped: gate resumes the lookup after signup · list offer opens bulk on the page's search · pricing modal on Monthly + "≈ 500
work emails" · cancel flow pay-as-you-go exit · "add mobile numbers to this list" after LinkedIn → email bulk · customer referral:
+500 credits to the referrer once the referred person pays (`referral_grant_paid_bonus`, hourly) + card in the bulk next-step panel.
Owner said yes (10:46) to rollover, the renewal reminder and referral credits.
- Rollover: subscription credits are granted by an n8n workflow (Dodo endpoint scalelinkfinderai-production…/webhook/9ffa2c7e…),
  behind the n8n login. 9 of 24 Starter subscribers sit at exactly 5,000 credits → renewals look like a reset. Needs the owner's n8n
  session to change "set credits = plan" into "credits + plan, capped at 2× plan".
- Bulk gate banner now shows "Your preview: X of N found. A row that finds nothing is charged 25% of the lookup." (event
  `bulk_gate_preview_rate_shown`). ChatGPT's 3 extra ideas: (1) more fields on a finished list (phones shipped; others later),
  (2) "enrich new rows automatically" via Sheets, (3) this preview/miss-cost line. ChatGPT + me: renewal reminder only as a
  "credits now roll over" message once rollover ships (5 churn/recap emails already run). Next: let the data come in (~24 Dec).

## 15 Dec 2026 — Action 4 (Explee 590697 / 590705) read-out: the test never ran
explee-read (armed, then disarmed): both campaigns are `status: review`, `status_reason: pipeline_completed` since 9 Dec,
**0 emails sent, 0 replies, $0 spent**; leads waiting for review: 4,899 (590697 Clay/enrichment) and 5,991 (590705 CRM
consultants). The PATCH + start on 9 Dec left them at Explee's lead-review step, which needs an approval in the Explee
UI; nothing to pause, no 'yes' replies to answer. Project 30475: daily budget $20, autopilot off; 30-day project total
114 sent / 50 replies / 7 hot leads / $4.56 (all from older campaigns). Decision pending (owner + ChatGPT): approve the
review and run them to the ~$50 cap each, or drop the test.
ChatGPT (15 Dec, "Augmenter les conversions CSV"): **drop the Explee test**, put the planned ~$100 and the time on
`/linkedin-url-finder` (relevant backlinks, AI-cited roundups, internal links). Measure over 30 days: non-branded organic
clicks, CSV uploads and attributed paid revenue for that page. Both campaigns left in review (they cannot send).

## 24 Dec 2026 — re-check of the 10 Dec changes (routine trig_01Nf9VFcja9iE9QLaguTsM4c), with ChatGPT
Windows: 26 Nov–10 Dec 12:00 vs 10 Dec 12:00–24 Dec 09:00 (PostHog). Caveat: paid-only worldwide went live 9 Dec.
| Metric | Before | After |
| --- | --- | --- |
| Signups | 216 | 370 |
| Signup → first lookup within 7 days | 25.9% | 53.2% |
| — same, high-income countries only (US/UK/CA/AU/DE/FR/NL/IE/NZ/Nordics/CH/BE), after window 10–17 Dec | 67.2% (58) | 68.0% (25) |
| — same, all other countries | 10.8% (158) | 40.7% (135) |
| `pending_lookup_resumed` | 2 | 124 |
| Signups → CSV upload within 7 days | 22 (10.2%) | 32 (8.6%) |
| Pricing modal → plan selected (people) | 7/60 (11.7%) | 14/82 (17%) — monthly 11, annual 3, packs 2 |
| `checkout_payment_success` (app) | 2 | 3 |
| `cancel_switch_to_payg_chosen` | 0 | 0 (no cancellation went through our flow) |
| Next-step clicks after a list | 8 | 13 — all CSV / Sheets / download; **0 add-phones, 0 refer** |
| Saw the bulk-gate preview rate → plan / payment | — | 12 → 0 / 0 |
| `referral_paid_bonus` rows | 0 | 0 (1 attribution since 10 Dec) |
Dodo since 10 Dec: 9 successful payments (1 annual $353, several monthly — some may be renewals — 4 one-off); not reconciled.
**Reading:** the activation doubling is all in non-allowlist countries (now 0-credit, paid-only): the gate resumes the
lookup, so `enrich_started` fires, but those lookups hit the paywall — it is not proof of real activation. In
high-income countries activation is flat (~67%).
**Decision (ChatGPT + me):** keep everything (nothing costs anything); keep the pricing modal on Monthly and the credit
wall on annual; freeze investment in add-phones, referral bonus and the preview line (0 use); no pricing changes for
30 days. Still to do: reconcile Dodo vs PostHog (new subs / renewals / packs).
