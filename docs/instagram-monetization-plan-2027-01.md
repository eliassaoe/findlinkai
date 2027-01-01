# Instagram monetization plan (1 Jan 2027)

Owner rule (1 Jan 2027): build only what buyers pay for, and make the pages that attract
buyers. Our audience is the Apify / PhantomBuster / Modash audience, not people looking up
one account.

## What the data says (Search Console, 18–31 Dec 2026)

- Instagram pages: ~7,400 impressions, 565 clicks. ~75% is consumer traffic
  ("instagram id finder", "insta profile finder"), mostly India, zero payments.
- Buyer pages already indexed, on page 2:
  `/best-instagram-scrapers` 1,025 impr pos 20 · `/instagram-email-finder` 276 pos 16 ·
  `/best-instagram-api-for-automations` 217 pos 11 · `/instagram-follower-scraper` 101 pos 15.
- Apify demand (users): Instagram Scraper 563k, Profile 357k, Reel 246k, Comments 90k,
  Search 62k, followers exports ~36k. Modash starts ~$199/month.
- PhantomBuster on Instagram = list collectors + auto-follow. **We do not build auto-follow /
  auto-like** (needs the customer's session cookie, account bans, Meta ToS).

## Order of work (agreed with ChatGPT's review)

1. **Preview + pay-to-unlock on the exports we already have**: first 5 rows free, then
   "Unlock all N · $X" one-time (exact-list checkout, `billing` function), plus the
   subscription comparison. Never run the full paid job before the customer commits.
   Funnel events per tool: tool_started → preview_generated → paywall_viewed →
   checkout_started → payment_completed.
2. **Push the 4 buyer pages to page 1**: live tool on top, price per 1,000 rows, comparison
   with Apify / PhantomBuster, internal links from the consumer pages
   ("need this in bulk? export followers to CSV…").
3. **Reel scraper** (`apify/instagram-reel-scraper`, $0.0026/reel) + pages:
   instagram reel scraper, Apify Instagram scraper alternative, PhantomBuster Instagram
   alternative, bulk Instagram email finder, export Instagram followers to CSV.
4. **Lean influencer search** (`afanasenko/instagram-influencer-search`, keyword/hashtag
   mode): niche, follower range, engagement, language, email required, CSV. Then pages:
   Modash alternative, find micro influencers, Instagram influencer email finder /
   search / email list. Lookalikes and rising creators come after first sales.
5. Day 90: keep only the clusters and tools that produced payments.

Consumer pages are kept (they rank and pass authority), but no new "find an id" pages.

## Influencer search pricing

Engine: $0.015 per profile checked; on a paid Apify plan, filter rejects are free (up to
5,000/run with a contact filter), profiles outside the follower range are free.
10 credits per influencer = 70% margin at Professional ($0.00495/credit) only if every
checked profile is delivered, and 58% at Scale. **Proposed: 15 credits per influencer with
email** (80% at Professional, 68% at Scale). Measure the real delivered/checked yield in the
5-niche test before launch.

Test run 1 Jan 2027 (Apify free plan, capped at 5): "fitness coach paris" +
#coachsportifparis, 5k–200k followers, email required → 5/5 real Paris coaches with email,
followers, engagement rate and quality; 40 s.

## ChatGPT's revenue estimate (extra monthly Instagram revenue, 1 Jan 2027)

| | Low | Base | High |
|---|---|---|---|
| 3 months | $200 | $600 | $1,500 |
| 6 months | $650 | $1,800 | $4,500 |
| 12 months | $1,700 | $4,500 | $12,000 |

Base at 12 months assumes 5,000 buyer-intent visits/month, 9% signup, 10% signup → paid,
$55/month per payer. First milestone: 10 paying Instagram customers.

## Open disagreements

- ChatGPT advises against zero free credits by country; the owner decided 0 credits for
  India-like traffic (signup worker change prepared, owner pastes it in Cloudflare).
- ChatGPT suggests a $9–15 starter purchase; the $10 Mini pack was dropped by the owner
  (`docs/payg-mini.md`).

## Built 1 Jan 2027 (owner: "do everything, all the pages, all the features")

- Preview + pay-to-unlock, influencer search, Reel scraper: live (`docs/insta-finder.md`, last section).
- 0 free credits for every country outside the paying list: one value in the signup worker, pasted by the owner
  (`workers/signup/README.md`, 1 Jan 2027). Start-screen examples work at 0 credits.
- Pages: the 12 influencer pages, Modash and Influencers Club alternatives now open the influencer search
  (`seo_2026_11/pages_k_2027_01.py`, `js/lf-attribution.js`); new `/instagram-reel-scraper`
  (`seo_2026_11/pages_l_2027_01.py`); a tools-and-prices block (price per 1,000 rows, vs Apify / PhantomBuster) on
  `/best-instagram-scrapers`, `/best-instagram-api-for-automations`, `/instagram-email-finder`
  (`insta/promote_pages.py`), and on `/instagram-follower-scraper`; the consumer pages link to the buyer tools.
- Price per influencer shipped at 15 credits (the owner's go on the plan).
