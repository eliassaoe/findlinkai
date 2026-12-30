# LinkedIn search & Sales Navigator export — proposal (30 Dec 2026)

> **Status 30 Dec 2026: Sales Navigator export is built and live** (Export Leads tab, 10 credits/lead, edge function lead-search v10). Test results are in `docs/lead-search.md`. The ID-URL → email question is settled: the normal email lookup works (3/3).

Owner idea, 30 Dec: "people can export a LinkedIn search, a Sales Navigator search", like the Instagram exports.
**Not built.** This is the research and the plan, waiting for the owner's go.

## What already exists
- `/lead-search` + the edge function `lead-search` (`docs/lead-search.md`): criteria (keywords, titles, cities,
  seniority, company size) → LinkedIn profiles (+ emails), via `harvestapi/linkedin-profile-search`
  (7,925 monthly users on Apify, no cookies). Offered today only as an *input* ("No LinkedIn URLs? Search LinkedIn").
- `linkedin_post_to_reactions` (people who reacted to a post).

So "export a LinkedIn search" is mostly a **front door** on what we have: paste a URL instead of filling criteria.

## Providers tested / compared (no cookies, no LinkedIn account)
| Input | Provider | Price to us | Tested |
| --- | --- | --- | --- |
| Criteria / regular LinkedIn people search | `harvestapi/linkedin-profile-search` (already in use) | $0.10 per page of 25 + $0.004 full profile | in production since Nov |
| **Sales Navigator search URL** | `pratikdani/sales-navigator-search-scraper-no-cookies` (rating 5.0, failed searches free, up to 2,500 per search) | $0.015 per lead | 30 Dec: "Head of Marketing" + France → 5 of 5 relevant (NetApp, LHH, KoRo, COROS…), 8 s. Free test account = 5 leads max |
| Sales Navigator URL | `freshdata` / `bestscrapers` (547 / 432 monthly users) | $0.50 per search + $0.01 per lead | not tested, ratings 3.0 / 2.7 |
| Sales Navigator account (company) search | `bestscrapers/linkedin-sales-account-scraper` | $0.50 + $0.01 per company | not tested |

## The one thing to solve first
Sales Navigator results come with LinkedIn's **internal profile ids** (`linkedin.com/in/ACwAAA…`), not the vanity
URL. One such URL sent to `linkedin_profile_to_email` on 30 Dec came back empty after ~60 s (one sample: could be no
email, could be the id form). Before building: run 25 Sales Navigator leads on the production Apify account and
check (a) our email lookup on the id URLs, (b) whether `harvestapi`'s profile scraper turns them into vanity URLs.

## Proposed product
- One card in the app, list side: **"Export a LinkedIn search"** — paste a LinkedIn people-search URL or a
  Sales Navigator URL, pick 25–2,500. A regular search URL is read into the harvestapi filters we already use;
  a Sales Navigator URL goes to the Sales Navigator provider.
- Output: name, title, company, location, LinkedIn URL → the user's usual next step (find emails / phones) on the
  same list, exactly like an uploaded CSV. Lists are where payment comes from (`docs/paste-a-list.md`).
- Price proposal: **3 credits per lead** (cost ~$0.015; a credit is ~$0.01 on Starter), charged per lead returned,
  maximum held then refunded like the Instagram exports. Owner to decide.
- SEO: "export sales navigator to csv", "sales navigator scraper", "linkedin search export" pages — only once live.
