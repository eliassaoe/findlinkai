# CLAUDE.md — read before doing anything

## ⛔ MAKING A YOUTUBE VIDEO? STOP AND READ THESE TWO FILES FIRST

    claude/youtube/METHOD.md      <- the production chain
    claude/guidee/STYLE.md        <- the content law

**Do not write a script, generate a voiceover, or render anything before you
have read both.** They have been ignored twice, and both times the result was
thrown away.

### The format, non-negotiable

A **real screen recording of LinkFinder AI**, narrated, walking ONE enrichment
slowly from start to a visible result. It is a tutorial. It is not an
explainer, not a talking-points video, not text animation over a script.

1. **Title** is `<Action> With LinkFinder AI`, and must score **>= 80** on
   `vidiq_score_title` (`type: long`, `channelId: UCAq5URh_O2gbg4bFFwBWfdg`).
2. **The first line of narration is fixed**:
   *"In this video we are going to see how to … using LinkFinder AI."*
   Not a hook. Not a cold open. That exact construction.
3. **Keyword is a tutorial search** — "find a CEO's email address", "scrape
   LinkedIn profiles". Never a problem statement or an opinion.
4. **Step 01 shows the payoff** — the found email, the exported CSV — before
   showing how.
5. **The demo is slow and complete.** 22–35 steps, 2–4 minutes, real demo data
   (Microsoft, Tesla, Salesforce), a real value visible in every result step.
6. Name the credit cost out loud once. Close by naming the next action.
7. Never "simply", "just", "easily".

### The one thing an agent cannot do

**Record the demo.** The sandbox blocks `linkfinderai.com`, so the app cannot
be loaded or captured. The recording is a human step in Guidde at 1727x1080 —
that is why storyboards exist.

**Never substitute motion graphics for the demo to work around this.** A video
without the product on screen is not this format. Deliver the storyboard,
voiceover and cards, and say the recording is outstanding.

---

## This session is ephemeral

Nothing survives except what is committed to this repo. No memory carries
between sessions. If you establish a process, a decision, or a rule — write it
into a file here in the same session, or it is gone.

## Project map

| What | Where |
| --- | --- |
| **Urbatik (dossiers de mairie, ex-Dossier Express / Urbaa)** — not part of LinkFinder AI any more | Lives entirely in the repo **eliassaoe/urbatik** (site on https://urbatik.com, Supabase functions, migrations, Explee notes). Only redirect stubs remain here (`declaration-prealable/*.html`, `admin/dossiers.html` → urbatik.com). Never touch Explee project 30475 (linkfinderai.com) for Urbatik. |
| Video rules | `claude/youtube/METHOD.md`, `claude/guidee/STYLE.md` |
| **Video factory: daily tutorials built with no human step** (real app UI from this repo + real lookup values, narration, scheduled via vidIQ on Elias IA) and the data-quality list of flows not to film; **the 1,000-video plan (3 long + 2 shorts a day, 500 searched ideas, `schedule1000.json`) and the overflow releases (a GitHub release holds 1000 assets max)** | `video_factory/README.md` — read it before adding a video; it replaces the Guidde recording step for single-lookup + CSV flows |
| **Positioning = Derrick App challenger: enrich the missing LinkedIn column in Sheets / CRM / API** (owner, 7 Dec 2026); churn plan = move CSV users to the Sheets add-on, API, CRM | `docs/derrick-benchmark.md` — read it before touching the add-on listing, homepage message or churn work |
| **2027 growth autopilot (owner, 7 Dec 2026): recurring scheduled tasks** — traffic partners every Tue (`docs/traffic-partners.md`), directories & integrations on the 10th (`docs/directories.md`), product health & costs on the 2nd (`docs/monthly/`), YouTube refill quarterly (3 Mar/Jun/Sep/Dec), daily YouTube wave, Monday MRR review; plan doc "LinkFinder AI — plan de croissance 2027" (Claude Doc) | none of them pays, creates accounts or touches running Railway services without the owner's go |
| **Wrong results found while filming → fixed in n8n** (owner rule 13 Nov 2026: videos double as product tests) | `docs/workflow-fixes-from-videos.md` — log every fix there |
| Storyboards | `claude/guidee/scripts/`, catalog in `claude/guidee/catalog.json` |
| App UI ground truth (never invent a label) | `claude/guidee/app-ui.md` |
| CSV enrichments in History | `docs/csv-enrichment-history.md` |
| **The public API worker (`api.linkfinderai.com`, live name `linkedfinderapiaccess`)** — master copy, the 9 Dec 2026 refused-key fix (500 "text is not defined"), how to deploy | `workers/api-worker/README.md`; `tests/api-worker.test.mjs` pins it |
| The `api_first_call_succeeded` event: what fires it today, the 20-line patch the API worker still needs, and the CORS headers the Run-it-now buttons depend on | `workers/api-first-call/README.md` |
| **How CSV / Google Sheets / API / CRM are offered in the app** — inside the result, never as a popup; which prompts were retired and why | `docs/next-step-routing.md` — read it before adding any nudge, banner or popup to `app.html` |
| **Single lookup is the default mode in `/app`; bulk is one click away** (bulk-first was tried 9 Oct 2026 and rolled back: activation fell 68% → 41%) | `docs/bulk-first-default.md` — read the "Result" section before changing the mode toggle, `currentMode`, or the quick-start cards; `tests/default-mode.test.mjs` pins it |
| **Start screen: "What do you want to find?" search cards, LinkedIn profile first, list line (CSV / Google Sheets) under them**; the paste box was removed 7 Nov 2026 at the owner's call | `docs/smart-start.md` — read it before touching `#smartStart`, `smartStartClassify`, `quickStart` or the route chooser; also explains the PostHog signup under-count since 20 Sep 2026 |
| **Onboarding: "Get started" checklist (example → own search +25 → first list +50) and the 3-step tour of the first result** (18 Nov 2026) | `docs/onboarding-checklist.md` — read it before touching `#starterList`, `starter*` functions or `lf_starter_reward`; `tests/onboarding-checklist.test.mjs` pins it |
| **Earn-credits tasks shown in a rail beside the form** (wide screens), not only behind the corner button | `docs/earn-credits-rail.md` — read it before touching `OTP_TASKS_ALL`, `renderTasksRail` or `#reopenTasksBtn`; `tests/tasks-rail.test.mjs` pins it |
| **Free-limit gate leads with "Continue with Google"**, email one link below (added at runtime to all 26 tool pages) | `docs/gate-google-first.md` — the numbers, the re-check date and how to roll back; `tests/gate-google-first.test.mjs` pins it |
| **LinkedIn profile + email** (`linkedin_profile_to_profile_email`, 15 credits): harvest then Filtrat, pre-set under the free-list panel in the app | `docs/profile-email.md` — the n8n `PE ·` branch, the app's `lfProfileOut()`, the runner; `tests/profile-email.test.mjs` pins it |
| **InstaFinder AI** — the Instagram sub-product on this domain (`/insta-finder`), the Instagram page cluster (generated by `seo_2026_11/pages_e_instagram.py`), `intent=insta` routing after signup; same layout as `/app` (cards → I have → single/CSV → History), Instagram purple; exports and the charged name search run in the edge function `insta-finder` | `docs/insta-finder.md` — read it before touching `insta-finder.html`, `js/lf-ig-widget.js` or any Instagram page |
| **Instagram monetization plan (1 Jan 2027): sell lists to the Apify/Modash audience, not lookups** — preview + pay-to-unlock, push the 4 buyer pages, Reel scraper, lean influencer search (15 credits/influencer with email proposed), no auto-follow; ChatGPT review and revenue estimate | `docs/instagram-monetization-plan-2027-01.md` — read it before adding an Instagram tool or page |
| **The Finders family (owner 29 Dec 2026): one product per platform, PhantomBuster-style, same domain, one credit wallet** — order TikTok → YouTube → Facebook → `/finders` hub; demand per platform, build recipe, pricing proposal | `docs/finders-portfolio.md` — read it before starting a new finder |
| **Export Leads (was Lead search)** — `/lead-search`, the app's 2nd tab since 30 Dec 2026 (Enrich Data · Export Leads · API & MCP · History · Account); Lead Finder AI (a sentence), a LinkedIn search link or a **Sales Navigator link**: criteria → LinkedIn profiles + emails, no cookies (harvestapi/linkedin-profile-search), 15 credits per lead with email / 10 without (Sales Navigator link 20 / 17), via the edge function `lead-search` and the n8n workflow "LF · lead search proxy"; **no app tab since 17:10 10 Nov** — offered as an input (free list page, LinkedIn enrichment); phone providers compared | `docs/lead-search.md` — read it before touching `lead-search.html`, `supabase/functions/lead-search/` or `lead_finder_*` tables; `tests/lead-search.test.mjs` pins it |
| **Billing recovery (1 Jan 2027): card declined / payment failed emails 35-36 + in-app bar, Dodo mirror (`dodo-sync`, read-only), credit packs of any size (slider, list wall leads with a one-time pack for exactly the list)** | `docs/billing-recovery.md` — read it before touching the PAYG tab, `lfGateButtonsHTML`, `supabase/functions/billing` or `dodo-sync`; `tests/custom-credits.test.mjs` pins the price curve |
| **Churn: "I finished my list" is the first cancel reason → pause 1 month; last-chance pause for every reason** (most leavers ran one list in 1–3 days) | `docs/churn-pause.md` — read it before touching the cancel flow in `account.html`; `tests/churn-pause.test.mjs` pins it |
| **Rodz (intent signals: competitor sales-team connections, hiring, funding…)** — account, prices, agency mode, API/MCP | `docs/rodz.md` — read it before creating a signal, it spends credits |
| **Black Friday 2026 lifetime deal via creators / deal platforms** — terms offered (small fee + 25% of LTD sales, 50 seats, 27–30 Nov), partners in talks, and the warm Explee replies worth reopening | `docs/black-friday-ltd-2026.md` |
| **Conversion x2 / churn ÷2 plan (21 Nov 2026)**: list card on the start screen, drop-a-list on the single result, workflow 31, annual-first paywall, cancel-flow stay offers, worldwide phone provider options | `docs/conversion-levers-2026-11.md` |
| **AffiliateFinder.ai test (23 Nov 2026)**: affiliate recruitment tool, first 15-contact campaign, decide by ~30 Nov | `docs/affiliatefinder-test.md` |
| **Affiliate emails sent outside AffiliateFinder (Instantly/Inframail) reuse AF Wave 2's copy word for word** (13.9% replies; owner rule 12 Dec) | `docs/affiliate-outreach-copy.md` |
| **Outreach demand test (21 Nov → 21 Dec 2026)**: Outreach tab + "Reach them on LinkedIn" after a list → HeyReach (affiliate); decides whether to white-label a LinkedIn outreach tool | `docs/outreach-test.md` — `tests/outreach-test.test.mjs` pins it |
| **Export is disabled while a list runs** (a prospect exported 1 row mid-run and thought the tool had stopped) | `docs/export-while-running.md`; `tests/export-while-running.test.mjs` pins it |
| **Big-list prospects: internal alert (credit wall on a list or 500+ rows → support@) and an automatic founder check-in email to anyone uploading 200+ rows (24 h later)** — two PostHog workflows, live 22 Dec 2026 | `docs/big-list-alert.md` |
| **Leo Grindarss (LPS Studio) ideas → decisions**: big-list prospect alert (PostHog workflow, live), YouTube RPM = 0 $ (0 payments from 15.7k views since Aug), partners test, result-first Shorts test | `docs/leo-grindarss-2026-12.md` |
| **Enrichment quality audit (24 Dec 2026)**: found rate + quality per lookup over 30 days, the email → LinkedIn empty-answer bug (22%, fixed in draft), the 27-person reference set (23/27, 0 wrong) and the plan | `docs/quality-audit-2026-12.md` — re-run the reference set after every n8n change |
| What the account page counts as "found" | `docs/account-value-summary.md` |
| **/liste-gratuite** (free 50-profile list, FR): one person at a time, end-of-run signup popup, and the app downloads the saved list after signup | `docs/liste-gratuite.md` — read it before touching `run()`/`processOne` there or `lfDownloadFreeList` in `app.html`; `tests/liste-gratuite.test.mjs` pins it |
| **Lists are where payment comes from** (CSV users pay 5.4% vs 0.17% single-only): paste a list into the search box, the "your list stopped at X of Y" email, the banner's direct monthly/pack checkout, and the 8 Nov email changes (workflows 2, 5, 7 now link straight to checkout or the sample list) | `docs/paste-a-list.md` — read it before touching the paste handler, `showUpgradeBanner`, `?action=` links, `bulk_results_gated_shown` props or PostHog workflows 2/5/7 |
| $10 / 300-credit Mini pack — **dropped by the owner 8 Nov**, code left switched off | `docs/payg-mini.md` |
| **Find rate per lookup: subscribers ~88% email, a free account's first lookup 40%; name→email 1–15%; misses cost 2.5 credits; employee search fixed 7 Nov (b2bsearch → braveleads waterfall, 2 credits per employee)** | `docs/find-rate.md` — read it before promising a find rate or touching `missRescueHTML` / `lfChain`; `tests/find-rate.test.mjs` pins it |
| **LinkedIn rescue in n8n: Apify LinkedIn search as a backup only when the original Google step finds nothing** (name and company → LinkedIn, app v4 + free tools; original step untouched by owner decision) | `workers/n8n-linkedin-rescue/README.md` — node names, the rollback, the live checks |
| **Next-use-case emails: one email per person about the next step for what they already use** (list for a lookup run one by one, API/Sheets after lists, Instagram exports, Sales Navigator after Export Leads) — SQL picker, edge function `next-use-case`, PostHog workflow 32 (draft) | `workers/next-use-case/README.md` — the weekly cron is only scheduled after the owner enables workflow 32 |
| The monthly value receipt email — how the numbers are computed, the worker, workflow 12 | `workers/monthly-receipt/README.md` |
| The AI SDR service offer, and who is allowed to see it | `docs/ai-sdr-offer.md` |
| **Checkout: the two doors to a Dodo payment page, and the hourly canary** | `workers/dodo-checkout/README.md` — read it before touching `launchCheckout()`, `showCheckoutError()` or the rescue banner in `app.html`; `tests/checkout-second-door.test.mjs` pins the wiring |
| **Agency pricing** — who is "agency" (cookie → `linkfinderai_users.segment`), why the $49 plan lives only in `js/lf-starter-plan.js`, and the checkout worker's refusal | `docs/agency-pricing.md` — read it before touching `plans[]`, `SUBSCRIPTION_PLANS` or the pricing cards; `tests/agency-pricing.test.mjs` pins it |
| **Sales partners (commission-only sellers on CommissionCrowd / Agentco / MyCloser)** — annual prepaid is the goal; 30–35% of the customer's first-year payments (annual paid at once, monthly paid month by month for 12 months) + 10% renewal, `/sales-partners` (noindex), partner code `?ref=` on `/talk-to-sales` → `sales_leads.utm.ref` | `docs/sales-partners.md` — terms and the listing texts (FR/EN) |
| **The sales-led motion** — the Enterprise tier, `/talk-to-sales`, the page CTA and the three high-ticket lifecycle emails | `docs/sales-led-motion.md` — read it before touching `plans[]`, the pricing modal, or `js/lf-highticket-cta.js` |
| **Growth diagnosis (12 Nov 2026): why we are stuck under $10k ARR, the country block at signup (~73% of organic clicks refused), the forecast and the order of work** | `docs/growth-diagnosis-2026-11.md` — read it before planning growth work |
| **MRR baseline (Dodo ≈$394; legacy Gumroad renewals ≈$474 counted as $0 by owner's rule), churn ~22%/month, and the end-2027 projection** | `docs/revenue-baseline-2026-11.md` — read it before quoting MRR or projecting revenue |
| **Lifetime deals (Dealify + AppSumo) reviewed 10 Dec 2026: what to buy/test (LeadOcean, Reoon, Visby, Press Ranger) and what to skip (SEOAgent, Mails.now, rank trackers); LeadOcean may not power LinkFinder (no resale)** | `docs/ltd-deals-2026-12.md` — read it before buying any LTD |
| Next quick-cash offers to run (ranked) | `docs/quick-cash-ideas.md` |
| **Lifetime deal campaign** — the audience, `/lifetime-deal`, the `ltd_monthly_credits` column, workflow 28, the churn win-back, and the launch checklist | `docs/ltd-campaign.md` — read it before changing `ltd_*` tables, the page, or sending anything to free users |
| **InfoStack partner lifetime codes** — `LFIS-` codes, 5,000 credits/month for life ($99, changed 12 Nov; tiers proposed), redeemed on `/redeem-code` (`/redeem` redirects), refunds via `appsumo_revoke`; deal terms, dates and the 30-day guarantee | `docs/partner-ltd-codes.md` — codes never committed; `tests/partner-ltd-codes.test.mjs` pins it |
| **AppSumo codes** — `/redeem-code` with `LFAS-` codes, 60,000 credits/year, account created on redeem; generating, exporting and revoking codes | `docs/appsumo-codes.md` — never commit codes, this repo is public |
| Selling Done For You to the 67 idle pack buyers | `docs/dfy-activation-campaign.md` — read the correction in it before quoting any "paying accounts" number |
| **Paying for visibility (links, ads, sponsorships): outreach first, pay only for ~80%-off offers** | `docs/paid-visibility-rule.md` — read it before buying links, ads or sponsorships |
| **Link building: which page every swap or paid link points at** (mid-size competitor *alternative* pages on page 2-3, keyword anchor; never the big names) and the links already traded | `docs/link-targets.md` — read it before answering any MentionAgent thread |
| Who the SEO traffic actually is, before aiming an offer at it | `docs/traffic-capture-verdict.md` |
| **Which pages bring organic visitors, signups and payments** — and why more competitor pages won't move it | `docs/organic-to-paid-2026-10.md` |
| **SEO pages plan (Nov 2026): ~65 pages on KD<10 keywords, "[role/industry] email list" is the money family, revenue estimate** | `docs/seo/seo-pages-plan-2026-11.md` + `docs/seo/keyword-plan-2026-11.csv` — read before creating any SEO page |
| **Every tool page lands its signups on its own tool** (`lf_dest` map in `js/lf-attribution.js`, followed by `app.html` after signup) and the **live previews on the Export Leads tool pages** (`lead-search` `preview_auto`, capped) | `docs/landing-destinations.md` — add a new page's slug to the map |
| **"[role] email list" pages (family A, 15 + hub `/email-lists`, 1 Jan 2027)** → Export Leads with the search pre-filled (`intent=leads`, `lf_lead_prefill`); Instagram widget gate now Google-first | `docs/seo/built-2027-01-01.md` (generator `seo_2026_11/pages_i_email_lists.py`) |
| **SEO pages built 31 Dec 2026 from Search Console gaps**: /instagram-finder, /instagram-scraper, /instagram-keyword-search, /ai-lead-finder; why no synonym pages for "linkedin email extractor"; SEMrush volumes still to check | `docs/seo/built-2026-12-31.md` (generator `seo_2026_11/pages_h_2026_12.py`) |
| **SEO pages built 12 Nov 2026: 26 new pages, blocks on 16 existing ones, FR/DE/ES versions of the 5 main tool pages (hreflang), what overlaps the plan above, the "scraper" honesty rule** | `docs/seo/built-2026-11-12.md` — read before building any page from `keyword-plan-2026-11.csv`; pages are generated by `seo_2026_11/build.py`, never hand-edited; after editing one of the 5 translated English tool pages, re-run `seo_2026_11/i18n/localize.py` |
| **Search Console read-out: bot impressions, the bulk-retitle results, and the email-finder title decision** | `docs/gsc-seo-2026-10.md` — read it before changing a tool page's title or judging a page by CTR |
| Listicle outreach on a cron (the `ai_keywords` table) | `docs/ai-keyword-outreach.md` — read it before adding keywords, it spends credits |
| **Campaign clone: run a proven Explee campaign on our own stack** (Explee search → LinkFinder finder → BounceVerify → per-lead email from the brief → Instantly, 4 follow-ups), ISB PME + Santé prepared and dry-run 10 Dec 2026 | `workers/campaign-clone/README.md` — read it before touching `campaign-clone`, `clone_*` tables or the `campaign-clone-tick` cron; nothing sends until the owner activates the Instantly campaign |
| Explee AutoGTM: shorter sequences, pre-qualified leads, win-back of replies that never booked | `workers/explee-autogtm/` — the README's "three changes" section first, then `SENDING.md` and `BASELINE.md` for the real numbers; everything is dry-run by default and runs from `.github/workflows/explee-*.yml`; no call in it has ever reached the real API from a sandbox |
| **`/relance` — hot-lead follow-up cockpit** (3 emails + 1 call, every Explee project; no password by choice, so readable in the public repo) | `workers/explee-autogtm/README.md`, section "/relance" — read it before adding a project to `recover.py` (double cadence) or touching `relance.html` (generated, rewritten every sync); sending goes through `explee-relance-act.yml` |
| **Our own GTM system — the code** | `workers/gtm/` — read its README before touching it; nothing has made a live call, and `run.py capacity` is the first thing to run |
| Why we built it and what it costs | `docs/own-gtm-agent-plan.md` — the economics, the 135/day capacity ceiling, and why leads are not the bottleneck |
| Self-hosting an agentic outreach pipeline | `docs/autogtm-evaluation.md` first (the pick, and why it must not carry the paid offer), then `docs/gtm-mcp-swap-map.md` — read the credit-cost discrepancy in either before trusting a cost estimate |
| CRM cleanup + HubSpot | `CRM-SETUP.md` |
| Outbound campaign | `OUTBOUND-CRM-AUDIT.md` |
| Workers | `workers/` — but most live workers are NOT in this repo; read them with the Cloudflare connector |
| Integrations (all generated from one catalog) | `integrations/` — `integrations/catalog/` is the source; `npm run build && npm test` in `integrations/` |
| Internal links must point at the clean URL, never `.html` | `fix_html_links.py` — run it (dry-run by default, `--write` to save) after any script that adds links; both forms of a page were being crawled and split link equity |
| **API, bulk and Google Sheets page for every tool, and the "Also available as" strip on the parent** | `build_tool_variants.py` — read its docstring before adding a tool page; re-run it after adding one so the three siblings and the strip exist |
| **The published Google Sheets add-on** | `integrations/google-sheets-addon/` — read its README before touching it |

## Facts that are easy to get wrong

**Credit costs** (`app.html`, `creditCosts` — authoritative):

    linkedin_profile_to_phone       50     linkedin_profile_to_email       10
    linkedin_profile_to_profile_email 15  (full profile + email, 8 Nov 2026)
    linkedin_profile_to_linkedin_info 10   email_to_linkedin_url            5
    lead_full_name_to_email          7     lead_full_name_to_linkedin_url   1
    linkedin_company_to_linkedin_info 6    linkedin_company_to_employee_count 1
    company_name_to_email            5     company_name_to_* (website/phone/
    linkedin_url/employee_count)     1
    *_to_employees  2 per employee returned (was 0.5 until 7 Nov 2026)

`company_name_to_email` is 5, not 1 — the only exception to the
`company_name_to_*` pattern. This has already caused one wrong "cheapest
lookup" claim in a video script (see git history on
`claude/guidee/scripts/company-to-email.md`). Read the real
`creditCosts` object in `app.html` before stating a cost in anything
user-facing — don't extrapolate from the `company_name_to_*` pattern.

**Plans** (checked in `app.html` 10 Nov 2026): Starter $49 / 5,000 mo · Professional $99 / 20,000 · **Scale** $249 / 70,000 — annual is 40% off. Older notes said Pro $89 and Scale $149 / 50,000. `app.html` stores the ANNUAL figure and divides by 12 — that is not a
bug. **Packs** (repriced 18 Dec 2026, `docs/payg-repricing-2026-12.md`): Essential $50 / 2,000 · Business $100 / 5,000 (Recommended) · Volume $250 / 15,000 — keys still `payg_small/medium/large`; credits are granted by n8n "upgrade dodo" from the **product id**, so a new pack product must be added there too. (+ $10 / 300 "Mini", switched off, see `docs/payg-mini.md`).

**"Scale" is a display name; the plan KEY is still `enterprise`.** The $149 tier
was called Enterprise until a sales-led tier took that name. The key was left
alone deliberately — it is the database `plan_number`, the Dodo product, and the
`?plan=enterprise` in every abandoned-checkout email already delivered.
`PLAN_PARAM_ALIASES` resolves both `enterprise` and `scale` to it. So: **UI says
Scale, code says enterprise, and neither is wrong.** A test pins this
(`tests/sales-led-motion.test.mjs`).

**Enterprise is the fourth tier and has no price, no product and no checkout.**
Quoted on a call, from $999/month, 250,000+ credits. Its button goes to
`/talk-to-sales`, which writes to `sales_leads` before redirecting to Calendly.
It is not in `plans[]` — `renderEnterpriseCard()` appends it.

**Who counts as a subscriber**: `subscription_id IS NOT NULL` on
`linkfinderai_users`. `is_unlimited` and `plan_type` do NOT mean subscribed —
credit-pack buyers have `is_unlimited = true` and no subscription.

**`email_verified` on `linkfinderai_users` is NOT trustworthy.** A migration
backfilled every existing row to `true`; 4,616 of those accounts have no
Supabase auth row at all. The only real signal is
`auth.users.confirmed_at IS NOT NULL`. And `@gmail.com` says nothing about
signup method — anyone can type a fake gmail into an email+password form.
See `docs/email-verified-is-wrong.md` before any bulk send.

**Three different things are called "the Google Sheets integration".** Do not
confuse them:

| Thing | Where it lives | Who uses it |
| --- | --- | --- |
| The Marketplace add-on | `integrations/google-sheets-addon/` — master copy; live copy is an Apps Script project in Drive | Everyone who installed it from the store |
| The copy-paste script | `linkedIn-enrichment-google-sheets.html` | Anyone who follows that page and pastes `=LINKFINDER()` in |
| An unpublished second add-on | `integrations/google-sheets/` | Nobody — it has never been deployed |

The add-on's manifest has **no `oauthScopes` block**, so Apps Script infers scopes
from the code. Adding any new Apps Script service (`DriveApp`, `GmailApp`,
`ScriptApp`…) widens them and pulls the add-on from the store until Google
re-verifies it. A test enforces this.

**Never pay twice for the same lead** (owner, 4 Dec 2026). Any paid lead extraction (Explee API, Apify, LinkFinder
bulk…) must exclude everyone already bought or already contacted before the call, also after changing filters or
restarting a search. See `workers/ab-isb/README.md` for the $3 lesson.

**Never recommend PAYG to a CRM user.** CRM users go to subscriptions; they are
stickier and the HubSpot connection costs money every month.
