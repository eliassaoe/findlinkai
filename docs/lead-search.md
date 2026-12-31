# Lead search — `/lead-search` (10 Nov 2026)

**17:10, owner's call: no Lead Search tab in the app for now.** The page and
the backend stay live but unlinked. The search starts as an *input* instead:
"no list? describe who you want" on `/liste-gratuite`, and "no URLs? search
LinkedIn" for LinkedIn profile enrichment in the app (sections below).

A separate tool next to `/app` (nav tab "Lead Search"): the user describes who
they want (search words, current job titles, cities, seniority, company size,
10/25/50/100 leads) and gets each person's full LinkedIn profile and email,
with a CSV export. Built because recruiters on calls (Atelier Du Sourcing)
wanted "développeur java à Paris" → a list, and lists are where payment comes
from (`docs/paste-a-list.md`).

This is NOT the AI lead finder removed on 23–27 Aug (`docs/lead-search-bugs.md`):
that one ran an unapproved Apify actor that 403'd for everyone. This one runs
the same vendor as the profile + email enrichment.

## Provider

`harvestapi/linkedin-profile-search` on Apify — no LinkedIn account or cookies.
Mode "Full + email search". Cost to us (Silver tier): $0.08 per search page of
25 + $0.009 per profile with email search ≈ **$0.012 per lead**.

Test on 10 Nov, "développeur java", Paris, 25 leads: 25 relevant profiles in
109 s, $0.30. 14 of 25 with an email (8 work, 6 personal gmail-type; 12 marked
valid). Personal emails matter for recruiters, so they are a separate column.

## Billing

- 15 credits per lead with an email (same as `linkedin_profile_to_profile_email`),
  5 per lead without one.
- The maximum (15 × leads asked) is reserved at start; the difference comes back
  when the run ends. A run that fails to start or to return gives everything back.
- One `enrichment_history` row per search, type `linkedin_people_search`.

## Pieces

| Piece | Where |
| --- | --- |
| Page | `lead-search.html` (noindex, out of the sitemap). Token from `?token=` or `localStorage.linkFinderToken`. |
| Server | Supabase edge function `lead-search` (`supabase/functions/lead-search/`), `verify_jwt: false`, auth = app token. Actions `start`, `status`, `list`. `map.js` is shared with the test. |
| Tables | `lead_finder_runs` (one row per search, leads stored as jsonb), `lead_finder_config` (proxy URL + secret). RLS on, no policies: service role only. |
| Apify access | The production Apify key is only in n8n (credential "apify api key"), so the function calls an n8n workflow **"LF · lead search proxy"** that checks the `x-lf-secret` header and allows three calls only: start a run of this one actor (with a `maxTotalChargeUsd` cap), read a run, read a dataset. Its URL and secret are in `lead_finder_config`, never in this repo. |
| Tests | `tests/lead-search.test.mjs` (synthetic rows only — public repo). |

A search left running when the tab closes is settled the next time the user
opens the page (`list` checks up to 3 running searches), which also returns the
unused credits.

## As an input (10 Nov 2026, evening) — the owner's scope for now

Two places, same function (`kind` in `map.js` `KINDS`), both in "Full" mode
without email search (~$0.0036 a profile + $0.10 a page of 25):

| Where | What | Cost to the user |
| --- | --- | --- |
| `/liste-gratuite`, "ou pas de liste ? décrivez qui vous cherchez" | poste/mots-clés + ville + 25/50 → action `preview` (no account) → up to 50 full profiles go straight into the page's usual run; only the email is looked up per person (`it.pre` skips the profile call). Events `fr_list_query_started/done/empty/failed` | Free. Capped at **2 searches per IP per 24 h** and **60 anonymous searches a day** in total (`PREVIEW_PER_IP_PER_DAY`, `PREVIEW_PER_DAY` in `index.ts`) |
| App, bulk card, input = LinkedIn profile: "No LinkedIn URLs? Search LinkedIn" (`#lfLiSearch`, `lfLiSearchRun`) | query + location + 25/50/100/200 → action `start` with `kind: 'urls'` → the found profiles become a CSV (`linkedin url, full name, job title, company, location`) passed to `parseCSV`, then the user runs their chosen lookup as for an uploaded file. Events `li_search_input_started/done/empty` | 1 credit per profile found (reserved up front, the rest returned); history type `linkedin_search_to_linkedin_url` |

Live, same evening: preview "chargé de recrutement", Lyon, 25 → 25 profiles
(vanity URLs, 25 with experience, 22 with a photo), 0 credits. `urls` "data
engineer", Bordeaux, 25 → 25 profiles, 25 credits. The free list page was run in
Playwright with both services mocked: 6 profiles from the search, 0 profile
calls, 6 email calls, popup shown.

## Live check, 10 Nov

Through the deployed function with an internal test account: "head of sales",
Lyon, 10 leads -> 10 leads, 10 work emails, 150 credits charged, history row
written. Two earlier starts failed (wrong proxy host) and gave the 150 credits
back. Proxy URL must be the **webhook-processor** host
(`webhook-processor-production-a61c...`), not the editor host: n8n runs in queue
mode and the editor host answers 404 for production webhooks.

## Not yet

- **Phone numbers.** Harvest returns none. Candidates and prices are in the
  "Phone providers" section below; nothing is wired.
- Company filter takes LinkedIn company URLs only (the actor's format).

## Phone providers (researched 10 Nov 2026)

Our phone lookup sells for 50 credits: ~$0.49 on Starter, ~$0.25 on
Professional, ~$0.18 on Scale. A provider that charges more than that per
number found loses money on the bigger plans.

| Provider | Price per mobile found | France | API | Notes |
| --- | --- | --- | --- | --- |
| FullEnrich | ~$0.35–0.55 (10 credits, $0.035–0.058/credit) | Strong (waterfall, French team) | Yes, Pro plan | Charged only when a mobile is found |
| Kaspr | ~€0.40 effective | Best known for FR mobiles (66% in one FR benchmark) | Basic / Business (60 req/min) | Per-licence plans, built around the Chrome extension |
| Prospeo | ~€0.09–0.21 (10 credits) | Not published | Yes | Cheapest on paper; test FR hit rate first |
| Datagma | n/a | French company | Yes (phone finder) | Was an agency client |
| LinkUp | ~$0.25 | 25% EU coverage in a ColdIQ test (with outages) | Via marketplaces | Fast, weak coverage |

Sources: fullenrich.com/pricing.md, help.kaspr.io (pricing article),
basile.cc/blog/phone-finder, coldiq.com/benchmarks/fullenrich-vs-linkup.

## 30 Dec 2026: Export Leads tab, Sales Navigator, new prices (owner)

- The page is now **Export Leads**, the second tab of the app menu: Enrich Data,
  Export Leads, API & MCP, History, Account. CRM Sync and Integrations left the
  menu; their pages still exist and route. `tests/crm-sync-ui.test.mjs` pins the order.
- **Sales Navigator link** mode: the user pastes a people search link
  (`linkedin.com/sales/search/people…`). Edge function `kind:'salesnav'` runs
  `pratikdani/sales-navigator-search-scraper-no-cookies` directly with the
  `APIFY_TOKEN` secret (the n8n proxy only allows harvestapi). 100–1,000 leads.
  It returns name, title, company, industry, location, time in role, open
  profile and LinkedIn URL. There is no email; the user runs the CSV in Enrich Data.
- Prices follow the 70%-margin-on-Professional rule (`docs/insta-pricing.md`):
  - search with email: 15 per lead with an email, **10** without (was 5);
  - app "search LinkedIn" input: **6** per profile (was 1);
  - Sales Navigator: **10** per lead ($0.013–0.015 cost, 70% Pro / 85% Starter).
- Live test, function v10 (30 Dec):
  - 25-lead "Head of Sales, France" export: 25/25 had a sales title, a company and a
    LinkedIn URL; it billed exactly 250 credits.
  - The URLs are ID-style (`/in/ACwAA…`), and the normal email lookup works on them:
    3/3 found, each on the right company domain.

## 30 Dec 2026 (afternoon): one box, AI search, emails in every export (owner)

- The page is rebuilt on the app chrome and the 680px column, like History. It has one box,
  a 25 / 100 / 500 choice and one button. No filter grid.
- The box takes three things. Edge function `start {kind:'auto', input}`, `classifyInput()` in map.js:
  - **Sales Navigator link**: step 1 pratikdani lists the leads. Step 2 `harvestapi/linkedin-profile-scraper`
    "Profile details + email search" finds the emails and swaps the `/in/ACwAA…` ID link for the clean
    one. Billed 20 per lead with an email, 17 without, and 10 if step 2 can't run.
  - **LinkedIn people search link**: its `keywords` and `titleFreeText` become a normal search
    (15 per lead with an email / 10 without).
  - **Plain words**: gpt-4.1-mini (OpenRouter, `OPENROUTER_API_KEY`, under $0.001) fills the filters
    (`AI_SYSTEM`, cleaned by `criteriaFromAi`), then a normal search runs.
- The AI must stay light on filters. A first prompt added "SaaS startup" as required words plus a seniority
  filter on top of the titles, and found 6 of 25. The rule now is: one short word at most in `query`, and no
  seniority when titles are given.
- Live tests, function v12, owner account (topped up, then put back to 80.05):
  - French request "Responsables marketing dans des startups SaaS à Paris, 11–200 salariés":
    25/25 in Paris, 24 marketing titles, 20 emails, 350 credits.
  - Sales Navigator "Head of Sales, France": 25 leads, 21 emails (84%), clean links, 488 credits.
- `MAX_ITEMS` for a search is raised to 500; the Apify cap is $10 per run.

## 31 Dec 2026: three source cards, then one input; "Enrich this list" (owner)
- Step 1 "Where do your leads come from?": **Lead Finder AI** (description in words), **LinkedIn search link**,
  **Sales Navigator link**, each with its price. Step 2 asks only for that one thing (description or link), with an
  example and the count. The page refuses the wrong kind of input (a Sales Navigator link on the LinkedIn card, a link
  on the AI card) and says which card to pick. Backend unchanged (`kind:'auto'`).
- Owner: "our strength is enrichment, not lead export". After the results, **Enrich this list**: "Add phone numbers"
  / "Add full LinkedIn profiles" put the list (linkedin_url, name, title, company, email) in sessionStorage and open
  `/app?action=enrich_export`, which runs `quickStartBulk('linkedin_profile', out)` and loads the CSV into the real
  file input, as `?action=clean_crm` does for the CRM audit.

## 31 Dec 2026, ~13:40 — owner's three changes
- **LinkedIn / Instagram switch** in the Export Leads header (same pill as `/app`); Instagram goes to `/insta-exports`
  with the token, and the switch on `/insta-exports` now comes back to `/lead-search` instead of `/app`.
- **"Your exports" redesigned**: one card per export (icon by source: Lead Finder AI, LinkedIn search, Sales Navigator),
  the search as title, "N leads · N emails · date" under it, a **Download CSV** button straight on the card (fetches the
  run, builds the same CSV columns, file named after the search and date), View, Running/Follow, Failed. A search box
  appears from 6 exports. Event `lead_search_csv` now carries `from: 'history'` for those downloads.
- **InstaFinder Export Leads**: the "Already have a list of accounts? … Enrich Data" line under the start card is gone.
  The "Find their emails (7 credits per email found)" button after an export is kept.
