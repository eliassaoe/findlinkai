# Next-step routing — CSV, Google Sheets, API, CRM offered inside the result

**Date:** 2026-09-09 · **Sources:** PostHog 263837 (90–120d), `app.html`, `js/lf-gate.js`
**Test:** `tests/next-step-routing.test.mjs`

## Why

Who pays, by what they did first (last 120 days, 24 payers, so direction not precision):

| Behaviour | Users | Paid | Rate |
| --- | --- | --- | --- |
| Enriched, never touched CSV or API | 1,420 | 2 | 0.14% |
| API key only | 178 | 5 | 2.8% |
| CSV only | 252 | 11 | 4.4% |
| CSV + API | 26 | 5 | 19.2% |

22 of 24 payers did CSV or API. Only 17% of people who enriched ever uploaded a
CSV, 12% ever copied an API key, 1.6% did both. Reach is the problem, not the
feature.

Every prompt that tried to fix reach by interrupting people converted at ~1%:

| Prompt | Shown | Clicked |
| --- | --- | --- |
| `first_result_offer` (tool pages) | 3,283 | 31 (0.9%) |
| `activation_nudge` | 280 | 4 (1.4%) |
| `milestone_upgrade_banner` | 308 | 3 (1.0%) |
| `bulk_tutorial_popup` | 170 | 3 (1.8%) |
| `bulk_nudge` | 102 | 4 (3.9%) |
| `onboarding_popup` (credit tasks) | 154 | 145 dismissed |

Every surface that appears **after a result the person earned** converts at
18–34% (`bulk_results_gated` 17.8%, `credits_wall_rescue` 17.9%,
`free_limit_modal` 33.7%). The rule that falls out: **earn, then show. Never
interrupt.**

## What shipped

### 1. The next-step panel (`renderNextStepPanel`, `app.html`)

Rendered inside `#resultsSection` after every successful result, single or
bulk. It is part of the result, not a prompt over it.

**Single lookup.** The row they just got, drawn as line 1 of a spreadsheet
(same columns and cells the bulk CSV export would write — it reuses
`csvEnrichColumns()` / `csvEnrichCells()`), with three empty rows under it and
four ways to fill them:

| Route | What it does | Event |
| --- | --- | --- |
| Upload a CSV (primary) | `jumpToBulkUpload('next_step_single')` | `next_step_clicked` route=csv, plus the existing `activation_nudge_clicked` |
| Do it in Google Sheets | Opens the Marketplace add-on listing | `next_step_clicked` route=sheets, `sheets_addon_clicked` source=next_step_single |
| Run it from code | Toggles a runnable `curl` for **this exact lookup**, with the user's **real** API key (`lfApiKey()`, same derivation as `api-access.html`) and a Copy button | `next_step_clicked` route=api; copy fires `api_key_copied` source=next_step_single **and** `api_snippet_copied` |
| CRM | Connected + contact-shaped result: **Send to HubSpot**. Not connected: **Sync to my CRM** → `/crm-sync` | `next_step_clicked` route=crm_send / crm, plus existing `sent_to_hubspot` / `crm_sync_nudge_clicked` |

Footer: **Download this row as CSV** (`single_result_csv_exported`) and the
2-minute bulk walkthrough video that used to be the second-visit popup.

**Bulk run.** "N of M rows enriched. Next time, skip the upload." with Sheets,
the API call for this run, and CRM (send all / connect). Rendered only when
credits did **not** run out — the gated table and upgrade banner are the
best-converting surface in the product and nothing competes with them.

Shown event: `next_step_panel_shown` {context, input_type, output_type,
hubspot_connected, rows}.

### 2. First-visit route chooser (`maybeShowRouteChooser`, `pickRoute`)

One inline question above the quick-start cards, first visit only: *Where is
the data you want to enrich?* — CSV / Google Sheets / my own code or n8n / my
CRM, or "I just need one lookup for now". Picking lands them on the thing
(bulk mode + selector, the add-on, `/api-access`, `/crm-sync`). It never comes
back once answered (`lf_route_picked`), once a CSV was ever uploaded, or once
anything has been enriched. Events: `onboarding_route_shown`,
`onboarding_route_picked` {route, source: chooser | intent}.

`?intent=csv|sheets|api|crm` on `/app` — or `localStorage.lf_intent`, which
`/sign-up` and `/log-in` set from the same parameter — skips the question and
runs `pickRoute` directly.

### 3. Tool-page first-result offer (`js/lf-gate.js`)

The 0.9% "Want 50 more lookups?" card is replaced by the same spreadsheet
shape: the visitor's input and result as row 1, empty rows under it, **Enrich
my list free →** to `/sign-up?intent=csv`, and text routes to Sheets, API and
HubSpot with their own intent. The five pages that render their own
`.post-result-cta` have it hidden while the offer is on screen — one ask per
answer. Events keep their names, with `variant: 'spreadsheet'` and `route` on
the click.

### 4. Retired

| Surface | Why |
| --- | --- |
| First-enrichment top bar ("Upload a CSV / See plans") | 1% CTR; the panel says it inside the result, every time |
| Third-enrichment "See what a plan gets you" bar | 1.4% |
| `bulk_nudge` top bar on 2nd success | 3.9%; same message now lives in the panel |
| Second-visit bulk tutorial popup | 1.8%; the video is a link in the panel |
| Credit-tasks popup auto-opening on the 2nd enrichment | 94% dismissed; still one click away (the fab) and `?action=tasks` |
| `showAutomationNudge` | had been commented out at its only call site |

Kept untouched: the founder-call corner card, the time-based return-visit
banner, the NPS at 10, the VIP banner at 25, the gated bulk table, the credits
rescue, the free-limit modal.

## What to watch

The activation metric worth tracking weekly is **uploaded a CSV or copied an
API key** (either fires `csv_uploaded` / `api_key_copied`). Those users pay at
4–5%; everyone else at 0.14%.

For this change specifically:

- `next_step_clicked` / `next_step_panel_shown`, by route and context. The
  old bars were ~1%; anything under 5% here means the panel is being ignored
  too and the answer is not another surface.
- `first_result_offer_clicked` / `_shown` with `variant: 'spreadsheet'` against
  the 0.9% baseline.
- `onboarding_route_picked` split by route — this is the first direct read on
  what people arrive wanting.
- `api_key_copied` now has three sources; keep `source` in any funnel that
  reads it. `api_first_call_succeeded` still does not exist (see
  `INTEGRATION-STRATEGY.md`); it is what would tell whether a copied snippet
  ever ran.

## Facts that are easy to get wrong

- The panel's API snippet contains the user's **real key**. It is derived
  client-side from the session token exactly as `api-access.html` does; if
  that derivation ever changes, `lfApiKey()` must change with it (there is a
  test).
- The Sheets route always points at the published Marketplace listing, never
  at `integrations/google-sheets/` (unpublished). See `CLAUDE.md`.
- CRM route copy never mentions PAYG. CRM users go to subscriptions.
- The panel is not rendered on a "Not found" result, and not after a bulk run
  that hit the credit wall.

## Round two (9 Sep) — attract integrators, then keep them integrated

Six changes on top of the panel, all built the same way: earn, then show.

| # | Change | Where |
| --- | --- | --- |
| 1 | **Run it now.** The API request under a result and in the docs sends itself with the person's real key and shows the response. First 2xx per browser fires `api_first_call_succeeded` (sources `in_app_test`, `api_docs_test`); every run fires `api_test_call_started` / `_succeeded` / `_failed`. The worker-side half, for calls made from outside the app, is specified in `workers/api-first-call/README.md`. | `app.html` (`runNextStepApiTest`), `api-documentation.html` |
| 2 | **Intent on every integration page.** 61 pages whose subject is Sheets, CRM, the API or bulk now send their sign-up links with `?intent=`, so the account opens on the route the page was about. Tool pages keep their own offer. YouTube description links are the one place this was not applied (see below). | 61 `*.html` |
| 3 | **Route lifecycle emails.** Four PostHog workflows on `onboarding_route_picked` (csv / sheets / api / crm): the how-to an hour later, the usual blocker three days later, stopping the moment the thing happens. Drafts; ids in `workers/lifecycle-email/NEW_CAMPAIGNS.md`. | PostHog workflows 7–10, `workers/lifecycle-email/route_workflows.py` |
| 4 | **List-sized paywall.** The bulk credit gate says how many rows are left, what they cost, and the smallest plan that covers them, how many times over. The pricing modal opens on that plan with the same sentence. The pricing page leads with the four routes and lists them first on every plan. | `sizePlanForRows`, `showUpgradeBanner`, `showPricingModal` (`bulk_credits_gated`), `pricing.html` |
| 5 | **Idle credits.** A subscriber with a renewal or payment and no lookup for 20 days gets one email with a list to run and the pause option; the pause-instead-of-cancel flow already existed on the account page for the "not using" reason. | PostHog workflow 11 |
| 6 | **Sixty-second docs.** The quick start opens with the request, the reader's key already in it when signed in, a Run button, and three one-click ways in (n8n community node, Zapier app, Make / MCP). The header key button carries `intent=api`. | `api-documentation.html` |

### The one manual step

YouTube description links. Every video in `claude/guidee/catalog.json` should
link to sign-up with the intent its topic implies (bulk → `?intent=csv`, API
and n8n → `?intent=api`, Sheets → `?intent=sheets`), so the channel's traffic
lands on a route too. Editing descriptions is a channel-side change and was
left for a human.

### New events (round two)

`api_test_call_started`, `api_test_call_succeeded`, `api_test_call_failed`
{context, type, http_status}; `api_first_call_succeeded` {source};
`api_key_copied` gains sources `api_access_snippet` and `api_docs_snippet`;
`integration_card_clicked` gains source `api_docs`;
`bulk_results_upgrade_cta_clicked` unchanged but the modal it opens is now
`pricing_modal_opened` trigger `bulk_credits_gated`.

## Round three (9 Sep) — keep the integration alive, remember the value, pay for the integration

| # | Change | Where |
| --- | --- | --- |
| 1 | **Auto top-up at the moment of integration.** Under a Run-it-now call that worked, and in the bulk panel's API note, one line: *Running this on a schedule? Turn on auto top-up so a job never stops for credits.* It links to the account page with `#auto-topup`, which opens the panel on arrival (that handler already existed for the low-credit bar). Nowhere else: a scheduled job dying at zero credits is how an integration quietly ends, and these two places are where someone is about to schedule one. The API route's first email says the same. Event: `auto_topup_offer_clicked` {source: `api_test_single` / `api_test_bulk` / `bulk_api_note`}. | `autoTopupUrl`, `autoTopupOfferClicked` in `app.html`; workflow 9 email 1 |
| 2 | **Monthly value receipt.** On the 1st, `workers/monthly-receipt` counts what was *found* for every account with a lookup in the last 30 days (the account page's own RPC, `user_value_summary`, wrapped by `monthly_value_receipts`) and captures `monthly_value_receipt` with the numbers as properties. PostHog workflow 12 turns that into one email: the total, the breakdown by kind, the hours it would have taken by hand, a button to the account page's "What you've found" (`#what-you-found` scrolls there once it has loaded) and a link to the history. Nobody gets a receipt for zero. | `workers/monthly-receipt/`, `account.html`, workflow 12, `variants.json` step `monthly_receipt` |
| 3 | **Credits for integrating.** Three rows in the credit tasks: *Make your first API call* (100), *Install the Google Sheets add-on* (100), *Connect HubSpot* (300). The first and third pay themselves: the app calls `otpAutoCompleteTask` when a Run-it-now call returns 2xx and when the CRM worker reports a live connection, and the worker verifies the HubSpot one against that same CRM worker before paying. The Sheets install is not observable, so it is on honour like the YouTube row. Auto-completion is silent on every failure — the person did not ask for anything, so a worker that is down must never turn "your call worked" into an error. | `OTP_TASKS_ALL`, `otpAutoCompleteTask` in `app.html`; `TASK_CONFIG`, `crmConnected` in `workers/onboarding-tasks/worker.js` |

### Why these three

The people who pay are the ones who put the product inside something. Round
one and two get them there; this round is about what happens after. An
integration that runs on a schedule fails silently at zero credits (auto
top-up). A subscriber who never opens the account page never sees what the
product did for them, and "not using" is the top cancellation reason (the
receipt). And the tasks list was paying for reviews and YouTube subscriptions
but not for the one behaviour that predicts paying (the credits).

### Manual steps

- `wrangler deploy` in `workers/onboarding-tasks` (new `TASK_CONFIG` rows; until
  then the auto-completion gets a 400 and stays silent) and in
  `workers/monthly-receipt` (secrets in its README).
- Workflow 12 is a draft: Test run it with a real `monthly_value_receipt`
  event, then enable. `workers/lifecycle-email/NEW_CAMPAIGNS.md`.

### New events (round three)

`auto_topup_offer_clicked` {source}; `monthly_value_receipt` {found_total,
lookups, csv_batches, emails, phones, profiles, profiles_full, websites,
companies, people, hours_saved, is_subscriber, plan_type, month_label,
month_key, account_url, history_url}; `value_receipt_link_opened` (account page
arrived at with `#what-you-found`); `onboarding_task_completed` gains
`auto: true` and `source` for the two self-paying tasks; `sheets_addon_clicked`
gains source `tasks`.

## 7 Dec 2026 — Sheets leads after a list (owner: Derrick-style positioning)

Read before: in 90 days 91 people uploaded a CSV and 58 finished a batch, but the bulk panel was shown to
16 people only (runs that hit the credit wall skip it by design; runs finished in the background or downloaded
from History never saw it) and its Sheets route got 0 clicks.

- Bulk panel: **"Your next list: do it in Google Sheets"** is now the first route, above HeyReach outreach,
  with the new add-on wording (emails, phones, LinkedIn URLs in the column). Same `next_step_clicked` route=sheets.
- History: after a finished list is downloaded, one line under the button offers the add-on
  (`sheets_next_list_shown` / `sheets_addon_clicked` source=`history_download`). Inline, never a popup.
- Re-check ~7 Jan 2027: `sheets_addon_clicked` by source; anything under 5% of `sheets_next_list_shown` means
  the line is ignored and the answer is not another surface.

## 10 Dec 2026 — the list offer now opens bulk on the page's own search
PostHog, 30 days to 10 Dec: `first_result_offer_shown` 3,349 people → CSV offer clicked 166 → sign-up page 157 →
`signup_success` 33 → `onboarding_route_picked` csv 32 → **`csv_uploaded` 3**. After signup, `intent=csv` opened bulk mode
with no search picked ("Pick a search, then drop your list"), and 9 of them switched back to single lookups.
Change: `js/lf-gate.js` maps the tool page to its pair (`TOOL_PAIRS`, 9 pages) and stores `lf_pair` on the offer click
(also sent as `pair` on `first_result_offer_clicked`); `maybeShowRouteChooser()` in `app.html` reads it for `intent=csv`
and calls `quickStartBulk(input, output)` — upload box highlighted. Re-check ~24 Dec: csv_uploaded / csv-intent signups
(was 3/33).

## 10 Dec 2026 (2) — the free-limit gate resumes the lookup after signup (ChatGPT lever 1, change 1)
30 days: 348 signups, only 89 (26%) ever ran a lookup; the tool-page gate was shown to 498 anonymous visitors mid-lookup.
`js/lf-gate.js`: a gate sign-up click stores `lf_pending` = {pair, input, ts} (and `pair` on `free_limit_cta_clicked`).
`app.html` `maybeShowRouteChooser()`: with no `intent`, a `lf_pending` under 2 hours old calls `quickStart(pair, input)` and runs it
(name → LinkedIn is only pre-filled: it needs a company). Event `pending_lookup_resumed`. Re-check ~24 Dec: signup → first lookup (was 26%).

## 10 Dec 2026 (3) — "Add mobile numbers to this list" after a LinkedIn → email bulk run (ChatGPT lever 4)
Bulk next-step panel, only when the run was linkedin_profile → email: a route that switches to linkedin_profile → phone and reloads
the same file (`window.__lfLastBulkFile`, set in `handleFile`); the normal preview/cost step still comes before anything runs.
Event `next_step_clicked {route: 'add_phones'}`. Phones are 50 credits each, so one Starter month covers ~100.
(Lever 4's other idea, sizing the plan to the list before checkout, already exists: `bulk_credits_gated` + `planIndex`.)
