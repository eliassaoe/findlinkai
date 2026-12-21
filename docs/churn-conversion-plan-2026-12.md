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
- 21 Dec: plan written; **validated by ChatGPT 21 Dec ~20:45** with these changes, which win over the text above:
  1. **Order: pause check first** (full path, billing and reactivation included — quick job), then list watch, then
     win-back at day 30.
  2. **List watch = pilot with 5–10 subscribers**, job/company changes only. Guardrails: **opt-in, never on by
     default**; spend cap (e.g. 20% of monthly credits), configurable; monthly report of changes found and credits
     spent; customer controls keeping/deleting the lists (GDPR).
  3. **Not zero cost**: credits that used to go unused become real provider calls. Measure cost per watched contact
     and margin per subscriber.
  4. Win-back at day 30 shows **changes actually detected** when we have them, not "your list has probably aged".
  5. **Cheaper "watch only" plan: postponed** until the pilot shows people want it (Starter cannibalisation risk).
  6. Conversion order validated; don't force CSV upload artificially (list users likely have higher intent anyway).
- Next: pause check (cancel worker `cancel-subscription.hamoureliasse.workers.dev`, Dodo pause), then list-watch
  pilot design (who: subscribers active in the last 90 days with a list of LinkedIn profiles in history).
