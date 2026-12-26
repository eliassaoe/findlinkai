# Earn-credits tasks: a rail beside the form, not a button

**Date:** 2026-10-09 · **Source:** PostHog, last 60 days · **Test:** `tests/tasks-rail.test.mjs`

## Why

The credit tasks (G2 review, referral, first API call, Sheets add-on,
HubSpot, YouTube) were only reachable through the corner **Get Free Credits**
button (`#reopenTasksBtn`). Over 60 days:

| | People |
| --- | --- |
| Signups | 1,111 |
| Opened the tasks from the button | 56 |
| Auto popup on 2nd enrichment (since retired) | 76 |
| Started the G2 review | 42 |
| G2 completed / waiting for a check | 5 / 7 |

About 11% of signups ever saw the list. The idea comes from Derrick, whose
home page keeps "Earn free credits" visible next to the main content.

## What shipped (`app.html`)

- `<aside id="tasksRail">`: fixed on the left of the 680px column, **only at
  1200px and wider**. Below that it would cover the form, so the corner button
  stays. When the rail is visible the button is hidden (`body.lf-rail-on`).
- `renderTasksRail()` lists `OTP_TASKS` in the modal's order (open first,
  done last), one line each with its reward, plus a total of the credits still
  available. Called once task status has loaded, and from
  `renderOnboardingTasksPopup()`, so a completion in the modal updates it.
- A row goes **straight to the task's link** (`railTaskLink`), the same one
  the modal's button uses: G2, the Sheets add-on, YouTube, the API page, the
  HubSpot page, the affiliate page. No modal in between (changed 2026-10-15;
  the extra popup was a step people complained about). `railTaskClicked`
  does what the modal's button does on that click: honour tasks are
  credited, the others fire `onboarding_task_started`.
- Only rows that need typing open the modal (`openTaskFromRail` →
  `openOnboardingTasksPopupManually('rail')`): the G2 row *after* they have
  been to G2, so they can paste the review URL, and the survey. The rail
  itself still has no inputs.
- It is not a popup and never auto-opens. That follows the rule in
  `docs/next-step-routing.md`: interrupting prompts converted at about 1%.

## Events

`tasks_rail_shown` {credits_available, open_tasks}; `tasks_rail_clicked`
{task_name, direct (true when the row went straight to the link)}; `onboarding_popup_shown` now has `trigger: 'rail'` beside
`manual_reopen`.

## What to watch

The share of signups with any `onboarding_task_started` (around 5% today), and
G2 `onboarding_task_completed`. Credits handed out are a cost: if completions
rise with no lift in activation or payment, trim the list rather than add to it.

## Not done

No browser extension exists, so there is no "install the extension" task.
The Google Sheets add-on is the closest thing and is already a task (100 credits).

## 8 Dec 2026 — below the menu (owner)
The rail used a fixed `top:150px` and covered the menu. `lfPlaceRail()` now sets `--lf-rail-top` to the nav's
bottom + 16px, and never above the sticky header, recomputed on scroll and resize.
Same day: the app menu lost Outreach and Affiliates; the other tabs keep their look (owner: no "Next step" label,
no blue tint). Affiliates is a one-time corner card after the 5th successful lookup
(`lfAffiliateCard`, `affiliate_card_shown` / `_dismissed`, click = `affiliate_nav_clicked` source `affiliate_card`).

## Bug found 26 Dec 2026: four tasks never pay (DB check constraint)
`user_task_completions_task_name_check` only allows: youtube_subscribe, twitter_follow, linkedin_share, g2_review,
trustpilot_review, referral. The worker's TASK_CONFIG also pays **product_survey (500), first_api_call (100),
sheets_addon (100), hubspot_connected (300)**: every insert for those fails, so nobody has ever been credited for them
(0 rows ever for sheets_addon). Found when Duane Buziak (annual Starter) asked where his Sheets bonus was; credited
by hand (+100, 26 Dec), no task row possible until the constraint is fixed.
Fix (owner to approve; auto mode blocked the migration), via apply_migration:
```sql
ALTER TABLE public.user_task_completions DROP CONSTRAINT IF EXISTS user_task_completions_task_name_check;
ALTER TABLE public.user_task_completions ADD CONSTRAINT user_task_completions_task_name_check
  CHECK (task_name = ANY (ARRAY['youtube_subscribe','twitter_follow','linkedin_share','g2_review','trustpilot_review','referral',
                                'product_survey','first_api_call','sheets_addon','hubspot_connected']::text[]));
```
After it: check what the app shows a user when /tasks/complete fails (it probably displayed an error or nothing).
