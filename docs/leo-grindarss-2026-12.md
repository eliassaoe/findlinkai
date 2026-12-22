# Leo Grindarss (LPS Studio) videos → decisions for LinkFinder (22 Dec 2026)

Owner asked: watch his channel (@grindarss), take what we have not seen, decide with ChatGPT.
Read: "Mon plan exact … conversion 2027", "Regarde ça si ton SaaS est bloqué", "Si tu ne comprends pas
l'acquisition…", "Tierlist des 9 méthodes d'acquisition", "Personne ne veut de ton SaaS".
His caveat: below ~15 k€ MRR the problem is acquisition/offer, not funnel polish. We are ~1 k$.

His ideas that apply to us: RPM (revenue per 1,000 views) as the only video metric; the tool is the means,
not the subject (hook = topic + result, tool as a step, show the result appearing); affiliates as
"partners" on application, recruited from people who already have the ICP's trust and from our own
customers; a human who talks to high-value new users during their first days; fix the bottleneck first.
Mostly already in the app: blurred locked rows, list-sized paywall title, "Unlock all X rows", annual first,
Google sign-in, one CTA on the homepage.

## ChatGPT verdict (same thread "Augmenter les conversions CSV"): D → A → C → B
- **D. Big-list prospect alert — DONE.** PostHog workflow "Internal — big list prospect → email Eliasse"
  (`01a29f04-e0ff-0000-e695-7d2094381769`, active 22 Dec): `bulk_results_gated_shown` without
  `gate_reason` (credit wall on a list) or `csv_uploaded` with `row_count >= 500` → email to support@,
  once per person per 7 days. Sizing: last 30 days 25 people hit the list credit wall, 2 uploaded 500+ rows.
  ChatGPT's addition: the founder acts as CSM for these — offer to run the first list together, ask how
  often they need it, steer to recurring use. Measure: share of alerted accounts that pay.
- **A. YouTube RPM — measured.** Elias IA channel 1 Aug–22 Dec 2026: 15,678 views; PostHog people who came
  via YouTube: 1,304, 109 signups, 21 CSV uploaders, **0 payments** (`checkout_payment_success`,
  `ltd_purchased`). RPM day one = **0 $**. ChatGPT: do not wait for 1M views (B2B niche, quality over volume);
  **stop treating the 1,000-video plan as a target** until a format shows a payment. The already-built queue
  can keep running (no new production effort); decision on the daily task is the owner's.
- **C. Partners — to test by hand.** 10 people (agency customers, community owners / coaches teaching
  LinkedIn prospecting), each committing to one post or demo. Keep the current commission; the problem is
  partner activation, not the rate. Not started: every outreach message needs the owner's go.
- **B. Result-first Shorts — limited test.** 10 Shorts where LinkFinder is one step of a process with a result
  in the hook (e.g. "I found 40 CEO emails from my LinkedIn connections"); long videos stay search tutorials.
  Not started.
