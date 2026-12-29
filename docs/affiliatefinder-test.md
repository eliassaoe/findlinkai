# AffiliateFinder.ai test (started 23 Nov 2026)

Owner's idea: a MentionAgent for affiliates. Account created 23 Nov (owner set the
password), monthly plan ~€100/month; Black Friday offer $799/year (Pro, 200 email
credits/month, done-for-you list of 100) open until ~1 Dec — owner undecided.

## Setup (app.affiliatefinder.ai, brand linkfinderai.com, US)
- Search: competitors Apollo, ZoomInfo, Lusha, Seamless.AI, Cognism (5/5), 15 keywords,
  10 hashtags (pre-filled by the tool). 1,182 affiliates found; the trial shows the top 50.
- Outreach settings: 25% per sale, recurring on every renewal, 90-day cookie (matches
  `lf_ref` cookie, 90 days), up to $500 per referral, PayPal monthly from $50, free test
  credits, no paid sponsorships, program page `/affiliate`, first ask "reply and we send
  details", tone "Warm and polished", Never: no earnings/traffic promises, no claims of
  being better/cheaper than a named competitor, no invented numbers.
- Sending: owner's Gmail (hamoureliasse@gmail.com), 30/day, Mon–Fri 9:00–17:00 Paris.
  Bug hit: typing into the brand-name field appended to a pre-filled value
  ("LinkFinder AILinkFinder AI"); fixed and every draft regenerated before launch.

## Campaign "Test 1 - B2B sales creators & review sites" (launched 23 Nov ~12:00)
15 contacts (trial cap: 15 email credits): YouTube (Georgey Tishin, Software Scope, Matt
Lucero, LeadLoft, Vincent Robin, Savvy Search Solutions, Atishay Jain), TikTok (Xiao Zeng,
Ravi Abuvala, Mr Freelancer), sites (revpilots.com, dimmo.ai, aitoolstribe.com, bravado.co,
pearllemonleads.com, coldemailkit.com — one had no email). Competitor tools in the list
(Wiza, Saleshandy, Waalaxy, HeyReach, Snov.io, Evaboot, Scalelist…) deliberately left out.
4 AI emails each: day 0, 3, 7, 12.

## Replies
Answered in AffiliateFinder's Inbox. A yes → send them to linkfinderai.com/affiliate
(they need a LinkFinder AI account; the page gives their link) and add free credits.

## Decide by ~30 Nov (before the BF offer ends)
At least 1–2 serious affiliates interested out of 15 → the yearly offer can pay for
itself (one referral on Pro annual ≈ $178 commission-side cost, ~$713 kept). None → cancel
the monthly plan.

## Affiliates onboarding (first one: 23 Nov 2026)
- First "yes" came 30 min after launch (a TikTok creator from the list). Reply sent from
  AffiliateFinder's Inbox: sign up with Google on /sign-up, reply when done → we add
  **500 test credits** (~50 LinkedIn→email lookups); affiliate link on /affiliate.
  Contact details stay in AffiliateFinder, never in this public repo.
- Test credits: once the account exists, add 500 to that account's `credits` in
  `linkfinderai_users` (check the row first; never touch subscription fields).
- **Country block:** /sign-up refuses countries outside the allowlist, see
  `workers/signup/README.md`. We told them to say so if refused; the account then has to be
  created by hand. For a known affiliate with credits we chose, that is fine.
- 23 Nov 13:00: the first affiliate was refused at sign-up (country not on the allowlist).
  Account created by hand in `linkfinderai_users` (Gmail, 500 credits, email_verified
  true, 16-char token like normal accounts). Login with Google works from any country:
  the country rule only sits in the signup worker. He was told: 10 credits per email,
  50 per phone (best on US/Canada profiles).

## 23 Nov 2026 (evening): Pro bought, wave 2 launched
- Owner said go: trial ended early, **Pro monthly $99** charged on the card on file (annual $799 was pre-selected in the paywall; switched to monthly). Monthly Pro = **150 email credits / month** (resets the 23rd), not 200.
- Full results list pulled through the app's own tRPC call (`affiliateResults.getAffiliateResults`, `offset`/`limit<=100`, `filters:{}`): **1,607 affiliates** (461 YouTube, 551 TikTok, 162 Instagram, 433 websites).
- Saved by brand-fit score, skipping vendors/competitors (regex blocklist: Wiza, Saleshandy, Snov, lemlist, HeyReach, Apollo, ZoomInfo, Lusha, Evaboot…): `affiliateResults.saveAffiliate` + `emailFinder.startEmailResearch` per result. Credits are only charged when an email is found: 229 saved for 150 credits.
- **Campaign "Wave 2 - 230 B2B creators & review sites"**: 227 leads, **147 with an email**, AI-written 4-step sequence (day 0/3/7/12), same offer as Test 1 (25% recurring, $500 cap, 30-day hold, PayPal, free test credits). Launched; first sends 24 Nov 9:00 Paris.
- Bottleneck now = **sending capacity**: one inbox (owner's Gmail), 30 emails/day shared by both campaigns incl. follow-ups → ~588 emails ≈ 4 weeks. A second connected inbox doubles it.
- "Add your own" in AffiliateFinder takes a URL and spends an AF enrichment credit; you cannot paste an email you found elsewhere. So emails found with LinkFinder for the remaining ~340 websites must be sent from Instantly/Explee, not AF.
- 80 saved leads have no email (mostly TikTok/Instagram).

### The ~310 remaining websites → Explee (23 Nov, 18:40)
- Owner: send them from Explee. Script `workers/explee-autogtm/affiliate_sites.py` + workflow `explee-affiliate-sites.yml` (dispatch with the domain list; dry run by default): one decision-maker per site (founder/editor/owner/partnerships) via `people-by-domains`, emails via `enrich/email/batch`, imported into project **37934** as *"Affiliates - B2B tool review sites (AffiliateFinder)"* with an English affiliate brief, created *Not started*. Worst case ~$7.70 for 308 domains.
- **Blocked: Explee balance is negative** (`billing/balance` = -3021, i.e. about -$30). `people-by-domains` returns 402 `insufficient_credits`; nothing was spent or imported. Rerun the workflow with `apply=true` after a top-up. The domain list (public sites, filtered: no vendors, no off-topic) is rebuilt from AffiliateFinder: websites not saved there.
- LinkFinder's own API was not usable for this: every call with our key returns 500 `text is not defined` (see below).

### Bug found: API worker `linkedfinderapiaccess` turns 401/403 into a 500
In the sync path, `const text = await response.text()` is declared inside the `try` block, then `text.slice(0, 500)` is used outside it in the `if (response.status === 403 || 401)` log line → `ReferenceError: text is not defined` → the caller gets 500 *Internal server error / text is not defined* instead of the real 401/403 (bad key, no credits). Seen 23 Nov on the smoke test: even the "wrong key" case returns 500. Fix: declare `let text = ''` before the `try`. Also, our own key (GitHub secret `LINKFINDER_API_KEY`, used by the MCP server and the smoke test) is now refused upstream; it passed on 13 Nov. Check which account it belongs to and its credits.

### 24 Nov 2026: the remaining websites are in Explee — campaign 488202 (project 30475)
- Project 37934 (linkfinderai-outbound) no longer exists for our key; owner: put it in the LinkFinder AI project → **30475**, campaign *"Affiliates - B2B tool review sites (AffiliateFinder)"*, id **488202**. Imported campaigns start **Active** (not "Not started").
- Emails found with LinkFinder itself (app, bulk `company_name_to_email` on the 308 domains, test account): 280 answers, **only 169 on the site's own domain** (see bug below); 3 role addresses dropped (copyright@, newsletter@, a "flast@" placeholder) → 166 sent to Explee, **162 imported**, 4 refused (country not allowed).
- Import path: `explee-affiliate-import.yml` + `affiliate_import.py`. The leads go in the dispatch payload and are read from `$GITHUB_EVENT_PATH`, never echoed (the repo is public).
- Explee import rules learned the hard way: language must be `en-US` (not `en`); **no URL anywhere** in the first email or follow-up instructions; every lead needs `first_name`, `last_name`, `job_title` (role addresses get "there" → "Hi there", site name as last name, "Website team" as title); the brief's sample email goes through content moderation (one attempt was refused, the next passed).
- Booking link of the campaign set to Custom → `https://linkfinderai.com/affiliate` (the project default is the outbound-offer Calendly).

### Bug: `company_name_to_email` given a domain returns another company ~40% of the time
On these 308 sites, 111 of 280 emails were on an unrelated domain (b2bpowerhour.com → @bamboohr.com, damgun.com → @dunkinbrands.com, ageofai.tools → @zerobounce.net). The lookup treats the input as a name and matches look-alikes. When the input is a domain, results on another domain should be discarded (or the domain searched directly). Logged also in `docs/workflow-fixes-from-videos.md`.

## 24 Nov 2026, evening: inbox replies answered

- Sandeep Sharma (asked for details): full program terms sent + signup link, test credits on signup.
- Work-Management Team (paid content, link swap only above DR 70): declined paid, offered the affiliate program.
- Fahim Joharder / FahimAI ($1,500 sponsored review, 204k audience): declined paid, offered the affiliate program + test credits. Status "Negotiating".
- Inbox at 0 "Needs reply".

## 25 Nov 2026
- AI Made For (Apollo review, Outreach vs Salesloft vs Apollo): affiliate only with paid placement ($350–$900). Declined paid, affiliate left open.
- Fahim Joharder: sponsored only. Closed politely.
- Work-Management Team: "will look at the program". Acknowledged.

## 2 Dec 2026
- Zara Khan (TikTok, ~15k followers, ~315 avg views) refuses commission-only work. Owner's line, sent: first video =
  commission (25% recurring) to de-risk, plus a small fixed fee on top so it isn't a bad deal for her (asked what works
  for her); a real budget on the next videos if the first one brings sales. Long-term.
- Still waiting in the inbox: Maya / ToolJunction (listing fee + affiliate, "hybrid"), Nathan Hodgson, Support AIChief,
  Jake Dawson, Fahim Joharder.

## 2 Dec 2026, evening — sponsorship offers renegotiated (owner: first deal = commission + small fixed, ROI first)
Rule of thumb used: a paying customer ≈ $250 lifetime (ARPU ~$56, ~22% monthly churn), ≈ $190 after the 25% commission.
A rough 1 paying customer per ~20k views → a fixed fee is worth ~$10 per 1,000 expected views at most.
| Who | Audience (AffiliateFinder) | Their ask | Our counter (sent) |
| --- | --- | --- | --- |
| YTRanker agency → Review Insider | 17.1k subs, 9.7k avg views (9.6% engagement, looks high) | 5 videos $1,600 / 10 for $2,700 | 1 tutorial, $120 fixed + 25% recurring; pack if it sells |
| TalenTube → Top SaaS & AI Tools | 130k subs, 3.9k avg views | 4 videos $960 / 8 for $1,800; refuses commission | 1 video $100 flat as a test |
| Tin Explains AI (Fuel Your Digital) | 1.5k subs, 174 avg views | UGC ads $300–450 | declined (we run no ads); affiliate offer left open |
| ToolJunction (directory) | ~122k visits/mo, DR 52 | listing fee (amount not given) + affiliate | asked fee + category traffic; proposed listing paid by commission or fee deducted from commissions |
| Nathan Hodgson (TikTok) | 119k followers, 52k avg views | from $4,000 | 1 TikTok + link in bio 30 days, $300 + 25% recurring |
| AIChief | 7.1k subs, ~270 avg views | $250 review / $180 integration | $50 integration + 25% + directory listing |
| Jake Dawson | 68k subs, ~380 avg views | $6,500 | declined politely, door open for commission-first |
- Fahim Joharder: not interested, left as is.
- Incident: a reply typed while the reply box wasn't focused fired the inbox keyboard shortcuts and archived 32
  threads; all 32 moved back to the inbox the same minute. Always confirm focus (document.activeElement) before typing.
- 2 Dec 20:50 replies (not answered, owner asked for a read only):
  - ToolJunction: listing fee **$199 one-time, mandatory**, on their ZoomInfo alternatives page; "40-50k MAU" site-wide, no
    category figure. Semrush US: AS 33, ~890 organic visits/mo, top pages are AI-image tools and off-topic blog posts; the
    ZoomInfo alternatives page shows no measurable search traffic. Verdict: not worth $199.
  - TalenTube: single pilot on Top SaaS & AI Tools at $400 (from $420); or AI Daily (29k subs) $250, AI Lab (49k) $270,
    AI Insider (44k) $250, average views not given. At ~3.9k views, $400 needs ~2 paying customers to break even. Verdict: no,
    unless a channel shows ≥ 10k average views for ≤ $100.
  - Tin (Fuel Your Digital): paid-only, closed the door politely. Fahim: not interested. Both can be archived.
  - 2 Dec 21:00, TalenTube answered (owner's line): we want to start with them, but $400 is far off; first video at
    **$100 max fixed + 25% recurring commission**, 4-video package with a real budget if it brings paying customers.
- 3 Dec replies:
  - YTRanker Agency (Review Insider, 17.1k subs, ~9.7k avg views): flat fee only, $370 incl. a 30-day ranking campaign,
    no commission. Answered (owner's line, 3 Dec ~09:00): **$50 flat for a first video** with our link in the description
    and pinned comment; more videos and a bigger budget per video if the first one brings sign-ups.
  - TalenTube: refuses commission too; lowest pilot $250 on AI Daily. Not answered yet (waiting for the owner).
  - Nathan Hodgson (assistant): needs to be closer to his minimum rates; door open if budget grows. Closed for now.
- 3 Dec 19:40 — YTRanker (Review Insider) refused $50 and restated $370 (link in a Linktree). Owner: final offer, 100 € max.
  Sent: **$100 final**, tracking link directly in description + pinned comment, more videos at a higher budget if it
  brings sign-ups, no hard feelings if not.
- 4 Dec 09:25 — YTRanker (Review Insider) came down to **$320** (from $370), paid 50/50 (half at talking-points
  approval, half at draft approval), 30-day ranking campaign, link in a Linktree. Owner: worth trying to settle whether
  YouTube works; push the conditions without losing them. Sent: accept $320; tracking link directly in description +
  pinned comment; ranking keyword agreed together ("find email from LinkedIn" / "LinkedIn email finder"); views/clicks
  update at 30 and 90 days; first $160 at talking points, **second $160 asked at 10,000 views** (open to their counter).
  Break-even at our usual numbers ≈ 34k views (~$190 net per customer, ~1 customer per 20k views).
- 4 Dec 09:40 — **Keyword for the Review Insider video, from our own conversion data** (owner: base it on what converts,
  not on "apollo alternative", which is not what we are):
  - PostHog, first landing page of every paying customer (all time): `/` 9, `/sign-up` 7, **`/linkedin-search-by-email`
    4** (the top tool page), `/linkedin-url-finder` 2, then 1 each (company-details-finder, company-url-finder,
    enrichlayer-alternative, linkedin-profile-scraper, best-social-media-finder). Clearbit alternative: no payer.
  - Supabase `enrichment_history`, last 180 days: `email_to_linkedin_url` 300 users / 8,555 lookups (≈28 per user, bulk
    lists); `linkedin_profile_to_email` 14,245 users / 73,828 (≈5 per user, mostly one-off tries).
  - vidIQ: "find linkedin profile by email", "email to linkedin", "search linkedin by email", "find linkedin account by
    email"… each < 750 searches/month on YouTube but competition 5-23: one video can rank first on all of them.
  → Proposed keyword: **"find LinkedIn profile by email"**, demo = a list of emails → LinkedIn profiles in bulk (CSV),
  the way paying users use it. To send to YTRanker when they reply.
- 4 Dec 09:35 — Owner checked YouTube: "find LinkedIn profile by email" has one video under 100 views, so there is no
  YouTube demand there (the demand is on Google). Decision: wait for YTRanker's answer. **Go only if they accept the
  second $160 at 10,000 views**; then a broad video covering the LinkedIn email family ("find email from LinkedIn",
  "find LinkedIn profile from email", "find LinkedIn profile"…) and watch the result. If they refuse, decline politely.

## 8 Dec 2026 — final offers (owner: say plainly that above this we are not confident to earn our cost back)
Rule used: ~$10 per 1,000 average views per video (≈ $190 net per customer, ~1 customer per 20k views).
| Who | Audience | Their ask | Final offer sent |
| --- | --- | --- | --- |
| TalenTube (AI Daily / Top SaaS & AI Tools) | ~3.9k avg views | $250 pilot (+$90 ranking) | $100 flat, no ranking add-on |
| YTRanker (Review Insider) | ~9.7k avg views | $320, no view-based payment | $100 final |
| Nathan Hodgson | ~52k avg views | above his minimum (~$4,000) | $500 + link in bio 30 days + 25% recurring |
| ToolJunction | ZoomInfo alternatives page, no measurable traffic | $199 listing | $49 + 25% recurring |
| AIChief | ~270 avg views | $250 / $180 | $50 + 25% + directory listing (already above break-even) |
| Zara (TikTok) | ~300 avg views | refuses commission-only | $25 + 25% recurring |
| Spotsaas (directory, 137k visits/mo) | one contextual mention | $550 per URL | $100 final, on an Apollo/ZoomInfo/Lusha alternatives listicle |
Not re-sent: Jake Dawson, Tin (Fuel Your Digital), Fahim (closed).

## 8 Dec 2026 — is it paying for itself? (owner: renew only to make it profitable)
- AF so far: Test 1 (16 leads, done) + Wave 2 (227 leads, 50%, 264 sent, 16 replies = 13.7%). Pro monthly $99, renews 23 Dec.
- Supabase, referral program since 23 Nov: 9 new partners, 18 link clicks, 1 referred signup, **0 commissions**
  (all-time: 1 commission, $89 gross, from a partner of Sep 2026). The AF creator who said yes on 23 Nov (TikTok,
  5.3k followers, ~445 avg views) logged in and got his affiliate link (joined 23 Nov), but used **none** of his 500 credits and his link has 0 clicks.
  The two others who asked for details never signed up.
- Diagnosis: people say yes, then nothing happens. Recruiting is not the bottleneck; activation is.
- 8 Dec: check-in sent to that creator from AF's Inbox (offered a ready-to-film script, example profiles, more credits).
- Break-even: one referred paying customer (~$190 net) every 2 months covers the plan.

### 8 Dec 2026, owner's go: make partners post (they make the content, never us)
- **Audience bonus:** a signup through a partner link gets +500 credits, granted by the database when the attribution
  lands (`workers/referral/audience-bonus.sql`, applied; tested in a rolled-back transaction: new account 100→600,
  30-day-old account unchanged). New accounts only (7 days), unflagged, accounts that started with credits.
  Shown on `/sign-up?ref=` (banner), in the app (toast) and on `/affiliate` (badge, card, copyable promo line).
- **Content help** on `/affiliate`: idea, angle, title, topics people search, our YouTube channel as examples, test
  credits on request. We never make the video for them (owner).
- **Follow-ups:** PostHog workflow 31 (`01a254ff-c43d-0000-da81-9b54aed53a2e`), J+2 and J+7 after
  `affiliate_partner_joined`, captured by the Supabase trigger in `workers/referral/partner-joined-event.sql`. **Live 8 Dec 12:43**; the 9 existing real partners were backfilled (9 runs started, first emails 10 Dec, second 15 Dec). PostHog test-run returned 503 that day, so it went live untested; check `workflows-list-invocations` on 10 Dec.
- Note: `referral_partners.user_id` is the 16-char `linkfinderai_users.token`, not an auth id.
- 8 Dec 12:55 — YTRanker refused $100 ("below what we can produce it for"), $320 pilot left open. Owner's last offer,
  sent: **$320 for two videos** on Review Insider (their 50/50 split and 30-day ranking on each), two angles (LinkedIn
  profile → email; enrich a list in CSV/Sheets), 25% recurring affiliate link, 500 bonus credits for their audience,
  a bigger budget for a series if it brings customers. Numbers given to them: ~1 paying customer per 20k views, ~9.7k
  per video, so ~20k views over two videos. (Our own break-even at $320 is ~34k views; the commission-free reading is
  that 2 videos get about 60% of the way, plus whatever the audience bonus and the ranking add.)

## 9 Dec 2026, late — AI Money Maniac (YouTube, US, 17.9k subs, ~3.5–4k views per long video)
- Reply: backlogged with paid videos; until 2027 only $150 fixed + commission, or revisit early 2027 (open to commission-only then).
- Rule: ~$10 per 1,000 avg views → ~$35–40 fixed is break-even; $150 is ~4×. Audience = "make money online with AI" side-hustlers.
- ChatGPT challenge: no premium terms before proof (keep 25% and 500 bonus credits, a richer bonus attracts credit seekers);
  keep the fee but make it performance-based.
- Offer SENT 9 Dec 23:30 from AF Inbox (owner go): decline $150 now; dedicated commission-only video in Jan–Feb 2027; 25% recurring
  + 500 bonus credits for viewers; **$150 bonus once 3 referred customers reach their second paid month** (no refunds/chargebacks);
  angle "build B2B lead lists with AI for agency/freelance clients" (LinkedIn → work email, CSV enrichment), test credits + demo
  flow from us, he films; tracked link in description + pinned comment + affiliate disclosure; no income or verified-email claims.

## 10 Dec 2026 — affiliate strategy with ChatGPT (owner: "affiliates are the way forward": find, convince, remind)
Diagnosis (ChatGPT): the bottleneck is publication, not recruitment (11 partners joined in 30 days, 0 sales). Optimise for
published content, not signups. Reply rate check: ~16 replies / ~260 emails ≈ 6% per email.
- **A. Find**: AF competitors changed to Apollo, ZoomInfo, Lusha, **Wiza, Kaspr** (Seamless.AI, Cognism out: LinkedIn-email-finder
  creators fit us best). AF Pro now caps keywords at 10: kept the email/LinkedIn/Sheets ones, dropped CRM-data, direct dials,
  phone-finder. Targets for the next waves: YouTube 200–20,000 subs with recent tutorials/comparisons (100/month) + niche sites
  with email-finder roundups (50/month); TikTok/Instagram paused. Check a creator's last 5 relevant videos before spending a credit.
  **AF email credits: 0 of 150 left until 23 Dec** (reset date), so no new emails can be found before then without a top-up.
- **B. Convince**: AF Outreach → perks now say: $50 bonus once 2 referred customers reach their second paid month; 500 bonus
  credits for the audience; and the ask is ONE specific tutorial (LinkedIn URLs → work emails, or a Google Sheet enriched)
  published within 14 days, with outline + example profiles + test credits from us. "verified" removed from the product line.
  Fixed fees: our break-even is ~$9.50 per 1,000 avg views (1 payer / 20k views × $190 net), so fees only below that.
  The $50 performance bonus is paid by hand (PayPal) when it is earned; check referral_commissions monthly.
- **C. Remind**: PostHog workflow 31 now runs J+2 (bonus + help), J+7 (check-in), **J+14 (send the link or a new date)**,
  **J+21 (last note, link stays active)**. Published 10 Dec 11:37 (version 2).
- Replied 10 Dec to Sabek Hasan (LeadGen with Sabek, 191 subs, ~146 avg views, channel about email-finding tools): commission +
  $50 bonus after 2 paying customers + 500 test credits, no fixed fee.
- Weekly scorecard (ChatGPT): qualified outreach 35–40 · positive replies 4+ · publication commitments 3+ · content live 2+ ·
  clicks / signups / sales per creator. **AF renewal 23 Dec: renew only with ≥4 new live placements and real attributable
  traffic; by 23 Jan the channel must cover its cost.**

## 10 Dec 2026 — contacting AF's creators ourselves (owner: "use the creators, find their emails on Apify, contact them from Instantly")
AF finds plenty of creators but gives 150 emails a month. So: export AF's results, find the emails ourselves, send from Instantly.
- **Export**: 3,021 AF results → table `af_creators` (RLS on, no policy; contacts never in git, logs or responses).
  Exported from the AF page with its tRPC `affiliateResults.getAffiliateResults` (`researchId`, ≤100 per call); AF's CSP blocks
  Supabase, so rows go by postMessage to a linkfinderai.com tab that posts them to the function.
- **Function** `supabase/functions/af-outreach` (gate `ab_isb_runs('af_outreach')`, armed): `import`, `stats`, `yt_start` /
  `yt_apply` (Apify `lurkapi~youtube-channel-email-scraper`, scans linked sites), `verify_start` / `verify_apply` (BounceVerify),
  `campaign_create`, `add_leads` (only `email_check = ok`, not `contacted_before`, each row once, `skip_if_in_workspace`), `activate`.
- **Emails found**: YouTube 468 of 689 (AF had 182; Apify added the rest, 446 channel matches). TikTok 110, Instagram 103 (AF's own).
  Websites 55, all already contacted by us (Explee campaign 488202). Not yet contacted with an email: ~465 unique addresses
  (YouTube 281 unique — several channels share an agency/MCN address — Instagram 97, TikTok 87).
- All 456 unverified ones sent to BounceVerify (scraper "valid" re-checked too: these mailboxes carry the ISB test, bounces < 2%).
- **Campaign** "Affiliates - creators from AffiliateFinder (own outreach)" in the ISB Instantly workspace, created **paused**:
  same 5 knitemboldennook mailboxes, 25/day, plain text, no tracking, stop on reply, Mon–Fri 9–17 Detroit; 3 English emails
  (day 0 tutorial ask + 25% recurring + $50 bonus + 500 audience credits; +4 days other formats; +9 days last note).
- **Capacity conflict**: the 5 mailboxes are set to 20 sends/day each = 100/day, all used by the ISB test. Adding 25/day either
  slows the ISB test (~read-out a week later) or needs the per-box limit raised to 25. Owner's call before `activate`.
- Websites (762, 707 without an email): next would be company/domain → email through our own backend, not done yet.
- **Verification (BounceVerify, 455 checked)**: 223 valid (147 free-provider), 196 risky (177 catch-all domains, 19 unconfirmed),
  36 invalid. Only `valid` goes to the campaign.
- **Instantly Growth caps uploads at 1,000 contacts/month: 96 left on 10 Dec**, so `add_leads` was refused (nothing added, nothing
  marked). Needs the owner's call: plan upgrade, or 96 now. Combined with the mailbox capacity above, the campaign stays paused.
- 10 Dec 13:45 — **Sabek Hasan** (LeadGen with Sabek, ~146 avg views) countered: 1–2 min sponsored integration for $35 +
  LinkedIn/IG share + 25%. Owner's answer, sent via AF: no fixed fee yet at ~150 views; first video on commission, a real
  ~10-minute tutorial (LinkedIn URLs → work emails, or a Google Sheet), 25% recurring + $50 after 2 customers reach their
  2nd paid month + 500 audience credits + recording credits; if it brings signups and paying customers, $50 per video on top
  of the commission, long term.

## 11 Dec 2026, 12:50 — ToolTalk (YouTube, ~15.3k subs, 12–15k views/video, 70+ brand deals)
They asked whether we have a budget for a dedicated video. Sent (owner's line: be frank, don't take all the risk on
video 1): video 1 = small fixed fee **around $100** + 25% recurring commission with their own link + free account
with credits; budget goes up on later videos once video 1 gives clicks / signups / paying customers, commission
always on top. Waiting. Not answered yet: **AI Builders Academy (Fred) quotes $600** for a dedicated video + 25%;
ToolJunction lowered to $130 one-off for the ZoomInfo alternatives guide (no traffic data).
- 11 Dec 12:50 (owner's go): **Fred / AI Builders Academy** got the same video-1 offer (~$100 + 25% recurring + free
  account, budget up after results). **ToolJunction** declined ($130, no traffic data), swap or affiliate left open.
  The 4 other "needs reply" threads are closed no's (TalenTube floor $250, AIChief, Fuel Your Digital, Fahim AI): no
  answer sent.
- 11 Dec 18:52 (owner: "go"): **ToolTalk accepted at $250** (their floor) + 25% recurring. Terms sent: PayPal, 50% at
  script approval / 50% when live; video = LinkedIn profile → work email + CSV/Sheets list enrichment; script shown
  before recording; free account + their affiliate link (description + pinned comment), 500 bonus credits for viewers.
  Waiting for their PayPal address + outline. **Payment is the owner's to make.** Channel (vidIQ): 15.3k subs,
  ~10–14k views per recent video, B2B/CRM/sales-tool reviews. Break-even ≈ 1–2 paying customers (LTV ≈ $200).
  Not answered yet: Review Insider / YTRanker ($320 pilot) and Fred ($100 via Binance, audience = AI video) —
  owner leaning no on both.
- 11 Dec 19:00 (owner: let them make the video freely, we only pick the keyword): follow-up sent to ToolTalk — full
  creative freedom, no script approval; target keyword **"Apollo alternative"** (vidIQ: ~10k searches/month, +98%,
  competition 18, buyers already paying for a prospecting tool), secondary "email finder" (~53k/month, competition
  16, but mostly IN/BD/PK). Payment now 50% at start / 50% when live, PayPal.
- 11 Dec 19:10 — owner: "Apollo alternative" does not fit our positioning (we enrich lists people already have, we
  are not a lead database). The Apollo message had already gone out at ~18:55. Keyword re-picked from the positioning
  (docs/derrick-benchmark.md), vidIQ:
  | keyword | searches/mo | competition | fit |
  |---|---|---|---|
  | **lead enrichment** | ~19.5k | 41 | exact positioning: enrich the list you already have |
  | data enrichment tools | ~3.6k | 23 | category term, buyers comparing tools |
  | how to find emails from clay ai | ~4.6k | 8 | people with a Clay/Sheets table who need the emails |
  | find linkedin profile by email (our best-converting page) | <750 | 19 | too small on YouTube |
  | Apollo alternative | ~10k | 18 | wrong: Apollo users want a database |
  Correction to ToolTalk drafted, NOT sent (owner: send nothing yet).
- 11 Dec 19:08 (owner OK): correction sent to ToolTalk — keyword "lead enrichment" (not Apollo alternative), title
  suggestion "Best Lead Enrichment Tool in 2026? Emails, Phones & LinkedIn URLs (LinkFinder AI Review)" (vidIQ 91 on
  their channel; their best video is "Dreamina Review | …" at 80.6k, their lists "7 Best FREE Email Apps for 2026"
  24.7k). Title and content stay theirs. Positioning order to keep in any brief: email, phone, LinkedIn URL.

## 12 Dec 2026, 11:40 — ToolTalk go, and the state of affiliate outreach
- ToolTalk agreed ($125 upfront via their PayPal link, $125 after we approve the final draft, before publication; they
  show the script first). Owner: account + credits first, then pay. Sent from AF Inbox: sign up on /sign-up, reply with the
  email → we add recording credits + set up the 500 viewer credits, link on /affiliate → then the first $125 (owner pays).
- AF numbers: Wave 2 = 345 emails sent, **20 replies (13.9%), 20 opportunities**; Test 1 = 57 sent, 1 reply. Email credits
  **0 of 150** until 23 Dec; sending cap 30/day (owner's Gmail), Wave 2 at 67%. Discover shows 999+ more affiliates.
- Own outreach (Instantly, ISB workspace, paused since 10 Dec): 223 BounceVerify-valid creator emails ready; blocked by the
  Growth upload cap (96 left this month) and the 5 knitemboldennook boxes being used by the ISB test.
- 12 Dec 11:50 — **ToolTalk looks like bought/ad-driven views (owner: "I believe it's a scam")**, vidIQ on the last 50
  long videos: every video lands at ~9–16k views whatever the topic (bank CRM, 3D printing, AI music), with **0–20 likes
  and 0–20 comments per ~10k views (≈0.1% like rate; real channels ≈1–4%)**. Newest: 7,257 views / 0 likes / 0 comments
  (10 Dec), 14,169 views / 3 likes (9 Dec). Subscribers +3.2k for +720k views in 3 months. Nothing paid yet (payment was
  conditional on the account being set up first). Recommendation: no fixed fee; commission-only or drop.

## 15 Dec 2026 — Speak About Digital (Chet), YouTube, refuses affiliate-only
- Channel (vidIQ): 36.6k subs, niche "Business Software Tutorials" (Pipedrive, sales automation), ~3 videos/day,
  ~152k long-form views over 30 days for 103 videos → **~1.5k views per video** (lifetime avg 2.7k). Views look organic.
- Break-even rule (~$9.50 per 1,000 avg views) puts a fixed fee worth **~$15–25 per video**; anything above is a bet.
- Reply sent via AF: one paid tutorial + 25% recurring commission, paid once the video is live; asked for their
  rate (single and pack), 90-day avg views on software tutorials, audience countries, sample sponsored videos;
  offered a free account with credits. No amount offered.
- 15 Dec 19:00 — owner spotted it, vidIQ confirms: the last 50 long videos (30 Nov–10 Dec, Lodgify / GoHighLevel
  batches published 10–30 at a time) sit at **0–70 views, median ~12**. The 2.7k lifetime average comes from old
  videos; the "~1.5k per video over 30 days" was the back catalogue, not new uploads. A new sponsored video would
  likely get tens of views → **worth no fixed fee**. Verdict: commission-only or drop.

## 18 Dec 2026 (evening) — Instantly replies: AriaCodez, Brave Bytes
- **AriaCodez** (@ariacodez, Shorts/IG/TikTok, YT 2.9k subs, ~2.9k views per Short): packages $6,000 / $8,000 /
  $12,950 + 25% on top. **Brave Bytes** (@bravebytess, YT 2.9k subs, ~16k views per Short, TikTok 100k): paid only,
  asks for a budget. Expected return of one short-form video for us ≈ $20–60.
- Owner's line: de-risk — small flat fee on top of the commission (commission-only unlikely). Offer drafted:
  **$100 flat for one dedicated Short/Reel (link in bio 7 days) + 25% recurring + $50 bonus at 2 customers in their
  2nd paid month + 500 audience credits**; real budget only after signups and customers.
- **Not sent:** Instantly's Unibox send (and the API) now require the Hyper Growth plan ($107/mo); the workspace has
  no active paid plan since ~18 Dec. Owner to decide: re-subscribe, or send from the mailbox itself.
- Review Insider (YTRanker) $320 final: declined in principle (views look ad-driven, ~5–9k flat on every topic;
  expected 0.2–0.3 customers). AF renewal 23 Dec: not renewing (0 live placements, 0 sales).

## 21 Dec 2026 — Course Territory (Charles), YouTube, paid only
- Channel (AF): 17.2k subs, ~1.1k avg views, 0.66% engagement, 3 videos/week; replied after Wave 2 email 4.
- Reply sent via AF (usual line, as for Speak About Digital): one dedicated tutorial paid once live + 25% recurring;
  asked their rate (single and pack), 90-day avg views on software tutorials, audience countries, sample sponsored
  videos; offered a free account with credits. No amount offered. At ~1.1k views the break-even rule
  (~$9.50 per 1,000 avg views) puts a fixed fee around **$10–20**, so expect commission-only or drop.
- Still open in the AF inbox, no action taken: genovaflow (Karam, $499 video / $100 short — too high), YTRanker $320
  (declined in principle), ToolJunction directory upsell, ToolTalk asking for the $125 (suspected bought views, unpaid),
  Mr Fred (wants Binance crypto payment — we don't pay in crypto).
- 22 Dec 10:36 — Course Territory: rate **$150 for 1 long video + 1 Short**; AF now shows ~1.8k avg views, 17.3k subs;
  says almost all his videos are sponsored. Created his LinkFinder account → **+500 test credits** added (25 → 525,
  no subscription touched). Owner: negotiate to $50–75 for a first, de-risked test. Offer sent: **$50 for the first long
  video + Short, paid once both are live; +$25 bonus if ≥1 paying customer through his link in 30 days; 25% recurring
  on top**; normal rate and a regular series if it converts. Nothing paid yet.
- 22 Dec 11:12 — **Course Territory deal: $70 for 1 long video + 1 Short** (he countered at $70, owner approved).
  Payment: **PayPal invoices only (no crypto)** — $35 invoice now, $35 invoice once both videos are live; owner pays.
  Affiliate partner row created for him (code `9hxrvcyscv`, link `https://linkfinderai.com?ref=9hxrvcyscv`, same format
  the referral worker makes). Viewer offer = the existing 500 bonus credits on signup through his link (no coupon).
  Asked: link in a **pinned comment** and **at the top of the description**. Ideas sent (he keeps creative control):
  vidIQ on his channel (17.3k subs; last 30 days ~5.9k views per long video): his best on-topic videos are email
  extractors — "How To Extract Emails From LinkedIn for FREE 2023" 17k, Facebook groups extractor 19.9k / 17.8k,
  Google Maps scraper 21.6k. Titles scored for his channel: "How To Extract Emails From LinkedIn in Bulk (LinkedIn
  Email Finder)" 82, "LinkedIn Email Extractor: Get Emails From Any LinkedIn Profile (2027)" 74; Short "This
  LinkedIn Email Finder Turned 100 Profiles Into Emails" 82. Keywords: linkedin email finder (~5k/mo, competition
  23), email extractor (~37k/mo), linkedin email extractor, extract emails from linkedin.
- 22 Dec 11:30 — Course Territory, title update sent (owner: give a title/Short idea only, he creates freely):
  "How To Scrape LinkedIn in Bulk: 500 Profiles to Emails & Phone Numbers" (vidIQ 84 on his channel; "linkedin
  scraper" ~13.5k searches/mo, competition 10, +109% vs "linkedin email finder" ~5k, competition 23). Short: a list of
  profiles turning into emails/phones in seconds. Asked to keep "free" out of title and thumbnail (owner: "free"
  brings non-buyers). Audience countries: he sent two screenshots (not opened); owner chose to go ahead anyway.
- 22 Dec 11:58 — Course Territory asked for a demo CSV of LinkedIn profiles + billing details. Sent
  https://linkfinderai.com/samples/linkedin-profiles-demo.csv (27 public executives already used in our own videos:
  Microsoft, Salesforce, Airbnb, Stripe, NVIDIA, Google…). **Not** profiles from our users' enrichment history (owner
  suggested Supabase): those are our customers' lists, sharing them with a third party is a privacy breach. Billing
  details sent: Hamour Eliasse EI, Stains, SIRET/VAT, PayPal invoice to hamoureliasse650@gmail.com ($35 + $35).
- 22 Dec 12:37 — Course Territory's first PayPal invoice includes a **$10 "bank charge"** on top of $35 (his
  withdrawal cost; paying a PayPal invoice costs the buyer nothing, fees are the seller's). Owner accepts it: first
  payment $45. If the second invoice carries it too, total = $90 instead of $70. Owner pays the invoices himself.
- 22 Dec 13:20 — **Tracking check for Course Territory's link** (`?ref=9hxrvcyscv`): visit sets the `lf_ref` cookie and
  logs a `referral_clicks` row (test click deleted); signup is attributed by `lfAttributeReferral()` in `app.html`
  (→ `referral_attributions`); payments become `referral_commissions` only via signed Dodo webhooks; per-partner
  totals in the `referral_partner_monthly` view. Program-wide so far: 22 partners, 23 clicks, 1 attribution,
  1 commission (Oct), **0 audience bonuses ever granted**.
  **Gap:** the 500-credit audience bonus is only granted to accounts that started with ≥ 50 credits (allowlist
  countries, `audience-bonus.sql`). Signups from non-allowlist countries (likely part of his audience: Nigeria…)
  get nothing, though the offer says "500 bonus credits". Owner to decide (see chat 22 Dec).

## 23 Dec 2026, 08:30 UTC — scheduled "Wave 3" task: not launched
- The routine (trig_019K3XqvaDYaAFhK1oFRQSa2, written on the 8 Dec go) asked to build and launch Wave 3 today.
- Checked AF: **Email credits 0 of 150, "Resets 23 Dec"** — not reset at 08:30 UTC; Search credits 15/15; Inbox 10.
- Not launched: the later decision (18 Dec, above) is **not renewing AF** (0 live placements, 0 sales). Since then one
  paid deal came out of AF (Course Territory, $70, video not live yet). Owner to decide: renew for a Wave 3, or let
  the plan lapse and disable the routine.

## 23 Dec 2026, 23:18 — Instantly replies (affiliates campaign, sent from adam@knitemboldennook.com via the web Unibox;
the Instantly API/MCP returns 402 "no active paid plan", the web Unibox still sends)
- **Jordan Lee** (@jorddanlee, n8n/AI automation, Toronto; best video "Build This Automated LinkedIn Lead System (N8N)"
  6.3k views, most others 200–2k, last uploads early 2026): offered to work with us **for a monthly membership**.
  Owner: accept. Sent: free monthly membership for as long as we work together, starting on **Professional (20,000
  credits/month)**; video in the spirit of his LinkedIn lead system one (n8n workflow enriching LinkedIn leads with
  LinkFinder via the API / HTTP Request node, `/n8n-linkedin-automation`), creative control his; next steps: he signs
  up and replies with his email → we switch on the membership (credits) + partner link (25% recurring, 500 viewer
  credits), link top of description + pinned comment; asked for a go-live date. **To do when he replies:** add the
  credits monthly (no Dodo subscription), create his `referral_partners` row.
- **Rajpalsinh Zala** (@Ai-with-Rajpalsinh, India, AI/n8n, ~1–5k views per video, hits 30–70k): fixed fee only.
  Owner: ask his price. Sent: rate for one dedicated video (+ Shorts / mention), 90-day views, audience countries;
  25% recurring on top. Nothing agreed.

## 26 Dec 2026 — creator fee replies (owner: test video cheap first, raise the fee after it converts)
- **Alina Eshal / The Alina Lab** (Instagram, Perth; Gen Z, students and women in tech; one reel at 1.1M views).
  - Asked $480: Reel, Shorts cross-post, link in bio 7 days, 30-day ad code.
  - Countered from adam@: **$100 for the first Reel** + 25% + the $50 bonus, without the ad code; a proper rate after it converts.
- **Michele Torti** (YouTube; agency owners and builders, ~5–15k views a video; owner rates the audience highly). Managed by Ash, who asked for our budget.
  - Sent from howard@: site, deliverable (6–10 min Google Sheets tutorial, tracking link), **$150 first video** + 25%; higher fee and a series if it converts.
- **A1 Republic** ($150 asked earlier, ~200–600 views a video): owner says ignore. Their follow-up is not answered.

### 26 Dec 12:50 — Michele Torti (Ash): counter sent
Ash refused $150 for a dedicated 6–10 min video; Michele prefers integrations inside practical tutorials and asked our
maximum. Sent (howard@knitemboldennook.com, owner's go): $300 fixed for a 60–90 s integration, n8n workflow with our
API as the enrichment step (or the Google Sheets version) + 25% recurring, series at a higher fee if it converts.
Owner's view: n8n/API viewers are the most likely to pay. Internal ceiling $400; above that, a results bonus
(e.g. +$100 at the first paying customer) instead of a higher fixed fee. Never quote the ceiling.

### 28 Dec 20:30 — commission-only test for creators whose fee we might pay (owner)
Idea from Joe (AffiliateFinder): ask creators who quoted a fee for a small commission test on content already
published. Owner: only for creators whose price we could actually pay later; never for Michele ($9,000).
Offer sent: a line in the description + pinned comment of one existing video that still gets views, **40% for the
customer's first 12 months** (instead of 25%), tracked link, we write the copy; a paid video follows if it sells.
- AIVISOR ($300 quote) — sent from adam@.
- Evian Zhou / remotewithev ($300 quote) — sent from diana@ (replaced an unsent Instantly AI decline draft).
- Alina ($480 quote): **not sent**, our $100 offer of 26 Dec is still unanswered. Offer the test only if she refuses.
- Skipped: Brain Storm / AI EXPLORE ($1,200–2,300), kyman.ai (fixed fee only, rate unknown).
How to pay 40%: `referral_commissions` stores a rate per sale and payouts are manual, so top the commission up to 40%
for these partners at payout time (no code change). No discount code: that needs a coupon created in Dodo (owner).
Not renewing AffiliateFinder ($99) for now; re-check when newsletter search ships (Feb 2027).

### 28 Dec 2026 — research doc
Creator & influencer marketing research + 90-day plan (Claude Doc): https://claude.ai/artifact/MPPWx1Eem6Pvw7JQxLkjfP — PostHog benchmark ($80/signup, ~$170K ARR/yr), market CPMs (~$53/1k views for software channels), tracking setup (link + code + signup question), gates 10 Feb and 31 Mar.

- 29 Dec 19:05: Michele (Ash) asked for our "maximum fixed budget" for January slots. Their rate stays $9,000 per integration.
  - Replied (owner go) from howard@: max $300 for a first dedicated tutorial, plus 25% recurring.
  - Also offered a smaller test: our tracking link plus a one-line mention in the description and pinned comment of an existing n8n video. Asked their price.
  - The Instantly unibox UI still sends, even though the API answers 402 (no paid plan).
