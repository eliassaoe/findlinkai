# The Finders family — one product per platform, on linkfinderai.com

Owner, 29 Dec 2026: become "the PhantomBuster of enrichment". LinkFinder AI stays
the main product (LinkedIn). Each other platform gets its own small product,
built by copying what works in LinkFinder AI, on the same domain, with one
account and one credit balance across all of them. Insta Finder AI is the first
(`docs/insta-finder.md`).

## What PhantomBuster does (checked 29 Dec 2026)

- 100+ single-task automations ("Phantoms"), grouped by platform: LinkedIn and
  Sales Navigator (about 30), Instagram (followers, following, hashtag export,
  auto-follow), Facebook (group members, page reviews, ads library, profile URL
  finder), X/Twitter (follower collector), Google Maps (search export, search to
  contact data), YouTube, TikTok, Reddit, GitHub, Quora, Slack.
- Pricing per workspace on execution hours and slots: Start $69 (20 h, 5 slots,
  500 email credits), Grow $159 (80 h, 15 slots), Scale $439 (300 h, 50 slots).
  Free plan after the trial: 30 min/month, 1 slot.
- Common complaints: paying for run time instead of results, and LinkedIn
  restrictions from logged-in scraping.

**Our angle:** the same "one tool per platform" catalogue, but paid per result
(credits), no cookies or logins, no slots, and a free first lookup on every page.

## Demand per platform (Semrush US, 29 Dec 2026, volume / KD)

| Platform | Keywords worth a page | Apify proof |
| --- | --- | --- |
| Instagram (built) | username search 2,400/9 · follower export 1,300/24 · account finder 2,400/30 · profile analyzer 390/6 | follower scrapers 1.5k–1.9k monthly users |
| TikTok | username search 1,000/23 · email finder 480/35 · profile finder 170/4 · scraper 880/50 | TikTok scrapers 2.2k monthly users; TikTok Shop 950 |
| YouTube | channel finder 1,900/37 · comment scraper 210/21 · channel email finder 140/12 · email finder 260/9 | YouTube channel scraper 4.8k monthly users |
| Facebook | email finder 170/4 · group scraper 110/13 · profile finder 140/37 · ads library 49.5k/53 (mostly navigational) | Ads Library scrapers 12k + 11.5k monthly users |
| X / Twitter | scraper 720/36 · email finder 110/10 | — |
| Google Maps | scraper 1,600/60 (hard) | many |
| GitHub | email finder 480/37 | — |

## Order

1. **Insta Finder AI** — live 29 Dec. Next: charged name → Instagram in app v4.
2. **TikTok Finder AI** — lowest KD on real volume (username search 1,000/23, profile finder 170/4).
3. **YouTube Finder AI** — channel finder 1,900, channel email finder (we already rank a page).
4. **Facebook Finder AI** — email finder 170/4, group scraper, and the Ads Library advertiser leads.
5. A `/finders` hub listing every finder and lookup, like PhantomBuster's store.

## How each finder is built (copy of Insta Finder AI)

- One app page `/<platform>-finder` using the user's `linkFinderToken`, credits from
  `linkfinderaicredits`, lookups through `linkfinderapp` (charged in n8n app v4),
  bulk paste up to 200 + CSV.
- A widget file like `js/lf-ig-widget.js` for one free lookup on every page.
- A page cluster in `seo_2026_11/pages_<x>_<platform>.py` (generated, never hand-edited).
- `intent=<platform>` in `/sign-up` → `app.html` routes the new account to that finder.
- Every lookup type added to: n8n app v4 `Switch1` + `Precheck Credits1.creditCosts`
  (draft, owner publishes), `workers/api-worker` `validTypes`, `app.html creditCosts`.

## Pricing (proposal, owner to decide)

One wallet: every finder spends the same LinkFinder AI credits and uses the same
plans (Starter $49 / 5,000, Professional $99 / 20,000, Scale $249 / 70,000; packs
$50 / $100 / $250). Instagram lookups cost 1 credit; our cost is ~$0.003 per
profile (Apify), so margins hold even on Scale. A cheaper entry plan for creators
(e.g. $19 / 1,500 credits) is an option only once we see price objections, and it
needs a new Dodo product plus the n8n "upgrade dodo" mapping.
