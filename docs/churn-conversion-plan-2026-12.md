# Churn ÷2, conversion ×2 — plan (21 Dec 2026)

Owner, 21 Dec: focus on conversion and churn before adding channels. SEO and link swaps keep running on their own;
YouTube sponsors and paid affiliation stop (offers never pay back at our size).

## Why this first
- ~22% monthly churn → MRR tops out near new MRR ÷ 0.22, whatever the traffic (`docs/churn-pause.md`).
- 60 days: ~680 signups → 6 paid (<1%). CSV uploaders pay 5.4% vs 0.17% single-only (`docs/paste-a-list.md`).
- Leavers mostly ran **one list in 1–3 days** and left: the product is a one-off job, the subscription has no
  monthly reason to exist. 43% of free accounts never run a lookup; 35% leave with credits unused.

## Constraint found
The Sheets add-on cannot get a scheduled refresh: a time trigger needs `ScriptApp`, which widens the OAuth scopes
and pulls the add-on from the store until Google re-verifies it (`integrations/google-sheets-addon/README.md`).
So any "automatic" refresh runs **on our server**, not in the add-on.

## Retention (do first)
1. **List watch — the monthly reason to stay.** For subscribers, the lists they already enriched are kept; once a
   month we re-check them and email "N of your contacts changed company or title, M new emails found", with the
   updated CSV / Sheet. It spends **their own monthly credits** (capped, opt-out), the credits they otherwise leave
   unused, so it costs us nothing extra and turns unused credits into visible value. Start with job changes on
   LinkedIn profiles already in `enrichment_history`.
2. **Pause that works.** The cancel worker's pause last succeeded in May (`docs/churn-pause.md`, "not verified"):
   test it end to end before anything else; a broken pause = a lost save.
3. **Win-back 30 days after cancel**: "your list is 30 days old, X% of it has likely changed — refresh it for one
   month" with the list watch as the offer.
4. Cancel flow: offer "keep my lists watched" on a cheaper plan instead of cancelling.

## Conversion
1. First session → a list: the list card and +50 first-list reward exist; measure whether new signups reach a list
   upload in week 1 and push harder if not (`docs/onboarding-checklist.md`).
2. The 43% who never search: the day-1 "we do it for you" email (workflow 3, live 18 Dec) — read its numbers on
   ~4 Jan before changing anything.
3. Credit wall: annual stays first (owner).

## Measure
PostHog dashboard "Growth x3 — weekly" (2525848). Targets by end of Feb 2027: churn ≤ 12%/month,
signup → paid ≥ 2%. Read-out every Monday with the MRR review.

## Status
- 21 Dec: plan written, to validate with ChatGPT before building.
