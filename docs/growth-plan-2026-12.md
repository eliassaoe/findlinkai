# One-month growth plan, 16 Dec 2026 → 16 Jan 2027

Owner (16 Dec): focus on what moves `MRR = new customers per month ÷ churn × ARPU`; core positioning = **find
LinkedIn URLs** (from name + company, or from email); emails, phones, websites and scraping are second enrichments.
Link swaps continue but only toward the two money pages. Affiliate/YouTube paid tests stop.

## Numbers refreshed 16 Dec (Search Console 18 Nov–15 Dec vs 21 Oct–17 Nov; PostHog; Supabase)

| | Now | Note |
| --- | --- | --- |
| Organic clicks, 28 days | 4,965 | −12% vs the previous 28 days (5,655) |
| … India | 2,482 (50%) | mostly `/linkedin-phone-number-finder` (2,107 clicks site-wide) |
| … US | 569 site-wide; 320 attributed by page | **193 land on the homepage**; `/linkedin-url-finder` 3 clicks (pos 12), `/linkedin-search-by-email` 10 (pos 26) |
| `/linkedin-url-finder`, all countries | 182 clicks, pos 8.9 | |
| LinkedIn-finder queries, 90 days | 781 clicks, avg pos 4.7 | "linkedin profile finder" pos 5.1, "linkedin finder" pos 5.5, "find linkedin profile" pos 6.1: page-1 but not top 3 |
| `checkout_payment_success` | Sep 4 payers · Oct 3 · Nov 2 · Dec (to 16th) 4 | still ~3/month |
| Sheets add-on listing (1096371450007) | title still "Linkedin profile URL Finder : LinkFinder AI", ~228 users, **0 reviews** | the 7 Dec retitle + v7 sent to review is **not live** 9 days later |

## The three levers, and the first moves

### 1. More paying visitors on the LinkedIn-finder pages (target: 3 → 10 new customers/month)
- The US barely reaches the money pages: in the US, Google sends the LinkedIn-finder searches to the homepage, and the
  two tool pages sit at positions 12 and 26. Work on the head terms where we are page-1 but not top 3:
  "linkedin profile finder", "linkedin finder", "find linkedin profile", "linkedin url finder", "email to linkedin".
- Internal links: `/linkedin-phone-number-finder` (2,107 clicks/28 d), `/linkedin-email-finder` (431), the homepage
  and `/linkedin-profile-scraper` should link to `/linkedin-url-finder` / `/linkedin-search-by-email` with keyword anchors.
- Page work on `/linkedin-url-finder`: title/H1 around "LinkedIn profile finder", answer the query above the fold,
  list input (CSV / Sheets) right there, FAQ from the real queries. Re-check positions after 2 and 4 weeks.
- Link swaps: only toward these two pages (already in MentionAgent's voice notes, 15 Dec).

### 2. The Google Sheets add-on listing as a second channel
- Find out why the 7 Dec listing/v7 is not live (Google Cloud → Marketplace SDK → Store listing: still in review,
  rejected, or never published). Owner's Google account; nothing is changed without his go.
- Title keyword-first (Derrick: "LinkedIn, Email, Phone Finder & AI — Derrick", 34K installs, 343 reviews).
- Reviews: ask real active add-on users after a successful run, **no reward** (Marketplace policy forbids incentivized
  ratings).

### 3. Halve churn (22% → 11%/month)
- Most leavers run one list in 1–3 days. Move them to recurring use: Sheets add-on, CRM, API (`docs/derrick-benchmark.md`,
  `docs/churn-pause.md`). First step: measure churn by usage channel (CSV-only vs Sheets/API/CRM) from Dodo +
  `enrichment_history.source`, to confirm the lever before building.

## Not doing this month
Paid YouTube/affiliate tests, link swaps toward other pages, new SEO page families, new Explee campaigns for LinkFinder.

## Log
- 16 Dec: numbers refreshed, plan written; to agree with ChatGPT ("Augmenter les conversions CSV" chat) before shipping.
- 16 Dec 12:40: ChatGPT agreed (order, internal links first, wait 14 days before touching title/H1 of
  `/linkedin-url-finder`, keyword ownership: homepage = brand/broad, `/linkedin-url-finder` = profile finder by name +
  company, `/linkedin-search-by-email` = by email; track tier-1 non-branded clicks and payments separately).
- 16 Dec ~13:30 — **lever 1 shipped (internal links only)**: one line under the hero CTA of the homepage ("One person? Use
  the LinkedIn profile finder … or find a LinkedIn profile by email") and one line under the intro of
  `/linkedin-phone-number-finder`, `/linkedin-email-finder`, `/linkedin-profile-scraper` ("Don't have the LinkedIn URL
  yet? Get it first with the LinkedIn profile finder (name and company), or find the LinkedIn profile by email").
  The FR/DE/ES versions were not regenerated (localize.py still stops on 4 untranslated strings, pre-existing).
  **No title/H1 change before 30 Dec.** Baseline to compare (GSC 18 Nov–15 Dec): `/linkedin-url-finder` 182 clicks
  pos 8.9 (US 3, pos 12); `/linkedin-search-by-email` 325 clicks pos 16.6 (US 10, pos 26). Re-check 30 Dec and 13 Jan.
- 16 Dec — lever 1 checked live on all 4 pages.
- 16 Dec — **lever 2 blocked on the owner**: the Google Cloud console in the owner's Chrome shows "Google Cloud access
  blocked" (2-step verification enforced since 12 Oct 2025) for the signed-in account, so the Marketplace SDK
  Store listing status could not be read. The public listing still shows the old title and 0 reviews.
- 16 Dec — **lever 3 cannot be measured yet**: every `enrichment_history` row has `source = 'app'` (142k rows / 120
  days), so API / Sheets add-on / n8n / HubSpot lookups are not told apart; `dodo_webhook_events` holds only 2
  `payment.succeeded` rows (no cancellations). PostHog shows the interest (sheets_addon_clicked 259 users, api_key_copied
  95, crm_audit_sync_connected 2) but not repeat use. First step = tag the channel on each lookup (API worker +
  add-on + n8n node send a source), then compare retention after 4–6 weeks. To agree with ChatGPT before building.

## 17 Dec — real US search volumes (Semrush keyword overview, US, monthly)
**LinkedIn-finder cluster (`/linkedin-url-finder`, `/linkedin-search-by-email`) — 20 head terms ≈ 1,750/month:**
find linkedin url 260 (KD 43) · find someone on linkedin 260 (31) · linkedin lookup 140 (58) · linkedin profile lookup
140 (41) · linkedin profile search by name 140 (27) · email to linkedin 110 (53) · find linkedin profile by name and
company 110 (44) · linkedin finder 90 (49) · linkedin search by email 90 (36) · linkedin email lookup 70 (28) · linkedin
profile finder 70 (39) · find linkedin profile 50 · find linkedin profile by email 50 (KD 10) · search linkedin by email 50 ·
linkedin url finder 30 · 5 more at 10–20.
**LinkedIn-email cluster (`/linkedin-email-finder`) — 10 terms ≈ 3,330/month, easier:** linkedin email finder 1,000 (KD 30) ·
email finder from linkedin 880 (26) · linkedin email extractor 390 (21) · find email from linkedin 320 (20) · how to find
someone's email on linkedin 260 (17) · linkedin email scraper 260 (38) · get email from linkedin 140 (15) · others ≤40.
(Informational "how to find my linkedin url" 3,600 is people looking for their own URL: not buyers.)
**Read:** today the three pages get ~40 US clicks/month (url-finder 3, search-by-email 10, email-finder 25 at pos 14.5).
Top 3 on both clusters ≈ 20% CTR on ~5,100 head searches + long tail → **~1,500–2,000 US visits/month (×40–50)**; at
0.5–1% visit-to-paid, **+8 to +20 customers/month**. The email-finder cluster is twice the volume with lower KD: link
building should cover `/linkedin-email-finder` too, not only the two LinkedIn-URL pages.

## 18 Dec — x2/x3 strategy check with ChatGPT (owner asked: SEO, affiliates, conversion or churn?)
Fresh numbers: signups (Supabase, non-blocked countries) Nov ~308, Dec 396 to the 18th; `checkout_payment_success`
Jul 7 · Aug 7 · Sep 4 · Oct 3 · Nov 2 · Dec 4 → signup→paid ≈ 1%. `subscription_renewed` Jul 17 · Aug 15 · Sep 12 ·
Oct 12 · Nov 10 · Dec 4 (to 18th). MRR ≈ $870 ($400 Dodo + ~$470 Gumroad legacy).
ChatGPT (agreed): conversion first (40% of effort), retention/recurring use (35%), commercial SEO on
/linkedin-url-finder + /linkedin-search-by-email (25%), all in parallel. Annual: ChatGPT said no annual choice had ever been paid — **wrong, corrected by the owner**: one customer paid
Professional annual ($713) when annual led the gate, so annual stays first for lists a pack can't cover. No paid trial (the $25 pack is the paid entry). YouTube: commission only, no new spend. Model at 4 new
subs/month, $56 ARPU, 20% churn: status quo $1.2k MRR at 3 months / $1.4k at 6; payers ×2 → $1.8k / $2.2k; both
payers ×2 and churn 10% → $2.0k / $2.8k. Target: $2,000 MRR at 3–4 months, $2,600 at 6. Report new subs, renewals and
packs separately (packs are revenue even if not MRR). First step: PostHog funnel signup → first result → CSV upload →
gated results → payment, by cohort and country, then fix the biggest drop.

## 18 Dec, ~12:00 — implementation (owner: "go, mets ça en place")
Funnel diagnosis (PostHog 60 d per person): 680 signups → 525 used the tool → 72 CSV → 54 hit a credit wall → 172 saw a
price → 14 checkouts → 6 paid. Supabase free accounts 1 Nov–10 Dec, excluding 228 blocked-country accounts (0 credits,
0 lookups): 43% never ran a real lookup, 35% ran ~7 and left with credits, 21% used up their credits (~11% of those
paid). ChatGPT validated the four actions with two changes (cohort windows J14/J30; pack shown by list size).
1. **Done — PostHog dashboard "Growth x3 — weekly"** (id 2525848, pinned): funnel signup → `enrich_started` →
   `pricing_viewed` → `checkout_session_created` → `checkout_payment_success`, 14-day window, blocked countries
   excluded (first read: 345 → 171 → 34 → 3 → 1 over 60 d, strict ordered funnel); payments / renewals /
   cancellations per week; new payments by `plan_key` × `billing` per month.
2. **Built, not deployed — channel of each lookup**: table `lookup_channel_events` (migration applied, anon
   insert-only, tested), API worker writes one row per call (`workers/api-worker/README.md`). Deploy = owner signs in
   to Cloudflare and pastes `worker.js`. App lookups never hit the worker, so "no row" = app only.
3. **Credit wall — not changed (owner):** annual stays first. One customer paid Professional annual ($713) when
   annual led the gate; for the owner, annual up front is the best anti-churn lever. The pack stays the third button.
4. **Activation:** the start-screen paste box is not coming back (owner's call 7 Nov; the search cards stay). The
   "you signed up but haven't run anything" email already exists (workflow 3, +1 day, active). Proposed to the owner
   instead: turn it into a done-for-you offer ("reply with up to 10 names + companies, I send back their LinkedIn
   URLs") — needs someone to answer the replies, so his call.

## 18 Dec, ~12:10 — emails (owner: "tout ce qui peut convertir, fais-le")
Deliverability (PostHog email stats, 30 d): sender support@linkfinderai.com verified (SES DKIM, SPF includes
amazonses, DMARC `p=none`), 0 spam complaints, bounces ~1–2%. Opens: workflow 3 (activation) ~24%, clicks ~3%;
workflow 7 (bulk J+1) ~14%; workflow 5 (pricing seen) ~18%; workflow 2 (credit wall) ~36%. Mail is delivered;
opens are moderate (Apple privacy inflates them, Gmail Promotions likely deflates them).
**Published:** workflow 3's day-1 "no lookup" email is now a done-for-you offer — subject "want me to run your first
10 for you?", reply with up to 10 names/LinkedIn URLs/CSV, we send back profiles + work emails free; short plain
HTML (personal-looking mail lands in Primary more often than the old template). **Replies land in support@ and must be
answered within a day** (run them through the LinkFinder MCP, reply with the results + the link to run the rest).
Next to test: DMARC to `p=quarantine` once DMARC reports confirm all senders pass; workflow 7 sent later (it overlaps
the day-1 email).

## 18 Dec 2026 — owner decision: keep through 2027, consider selling early 2028
Keep LinkFinder AI for all of 2027 (SEO mostly automated, churn and conversion work), prepare the numbers in
December 2027, decide and list in January 2028 (sale window Feb–Apr 2028; Acquire.com + direct approach to
competitors). Earlier sale only on: 3 months of falling revenue, a LinkedIn/provider crackdown, an unsolicited offer
above ~4× yearly profit. Valuation is NOT "at least $100k": base case $50–100k; **$100k needs ≈ $3–4k MRR with churn
under ~10%/month, ~60%+ margin and 12 months of clean, single-processor revenue** — that is the 2027 target.
**Jan 2028 hold-or-sell rule (agreed 18 Dec 2026):** MRR ≥ $4k and still growing ~5%+/month → hold to early 2029
(aim $8–10k MRR, ~$250k sale; owner's "life-changing" number); $2.5–4k with growth slowing → sell in 2028
(~$80–120k unless a strategic buyer pays more); < $2.5k or falling → sell in 2028. Any $200k+ offer is taken
seriously whatever the date. Risks of waiting: LinkedIn/provider crackdown, AI search eating SEO clicks, cheaper
AI contact finding. 2027 also builds the strategic-buyer track (US top 3 traffic, agency/API/Enterprise accounts,
quiet contact with 5–10 potential acquirers).
**Acquire.com free valuation (owner, 18 Dec 2026, 22:54):** ~$40k midpoint, range ≈ $15k–60k, on ~$11–12k
yearly revenue and ~$300/month costs (≈ $8k profit). Implied ≈ 3.5× revenue. At that multiple: $100k ≈ $2.4k MRR,
$250k ≈ $6k MRR — targets for the Jan 2028 hold-or-sell rule. Estimates from listing sites run high; real offers
usually land below the midpoint.
Acquire's method (owner): **5× yearly profit** ($40k ≈ 5 × ~$8k). With costs ≈ $3.6k/yr fixed + ~15% of revenue
(data providers, fees): $100k = $20k profit ≈ $28k revenue ≈ **$2.3k MRR**; $250k = $50k profit ≈ $63k revenue ≈
**$5.3k MRR**. Every $100/month cut in costs adds ~$6k to the sale price.

## 30 Dec 2026 — lever 1, 2-week check (16–29 Dec vs 18 Nov–15 Dec, GSC; per day because the periods differ)
| Page | Clicks/day before → after | Position before → after | US clicks (US position) before → after |
| --- | --- | --- | --- |
| `/linkedin-url-finder` | 7.2 → 10.0 (+39 %) | 8.7 → 6.2 | 5 in 28 d (11.9) → 6 in 14 d (9.7) |
| `/linkedin-search-by-email` | 12.6 → 17.3 (+37 %) | 16.1 → 10.0 | 11 in 28 d (25.9) → 4 in 14 d (19.9) |
Head terms (linkedin profile finder, linkedin finder, find linkedin by email, linkedin url finder, …): 40 clicks in
14 d vs 41 the 14 d before, average position 5.3 → 4.0; impressions down (holidays). US head terms: the homepage now
gets 19 impressions at position 13.8, the two tool pages get the rest (url-finder 5.9, search-by-email 3.8): the
homepage/tool-page split is no longer the problem.
Internal links (PostHog, pageviews of the two pages coming from our own pages): 12 views / 10 people in 14 days
(before: 8 in 28 d). **0 from `/linkedin-phone-number-finder`** (483 Google clicks in the period). The links are not
read by visitors; the position gains match the link swaps landing on these pages (adaptlypost, onhires, mailsfinder)
more than the internal links. → title/H1 rework of `/linkedin-url-finder` **not proposed** (condition of the plan not
met). Payments since 16 Dec (Dodo): 1 new customer (23 Dec, annual Starter, came direct to /pricing), the rest
renewals. Next check 13 Jan.
