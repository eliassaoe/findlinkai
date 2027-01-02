# Company name → LinkedIn page: picker v2 (2 Jan 2027)

Live flow in "linkfinder ai app v 4" (`LntSghdJrXAAFYmr`, published version 19d17bc4, 24 Dec 2026):
`Switch1` → `HTTP Request6` (Serper, `"<input> site:linkedin.com/company"`) → `If28` (Google returned a link?)
→ `Code in JavaScript9` (the picker) → `If34` (Not found?) → `Co filtrat: company-to-linkedin` → `Co filtrat: pick`
→ `Co filtrat: found?` → Respond to Webhook29 (hit) / Respond to Webhook65 (miss + refund).
Note: the 7 Nov Apify rescue nodes (`Co rescue: …`, `LI rescue: top 10 …`) are NOT in the 24 Dec version, and
Filtrat is back although docs/find-rate.md says it was removed on 10 Nov.

Files:
- `scorer-v1.js` — the live picker, retyped from the editor (it reproduces the live wrong picks).
- `scorer-v2.js` — the new picker. Changes, all marked `v2`:
  1. a page whose legal form is from another country is rejected (a.s. / s.r.o. / sp. z o.o. / Pte / A.Ş. now
     recognised; "Ltd"/"Limited" no longer counts as British when rejecting, since Chinese, Turkish and Indian
     companies use it);
  2. on a name of several words, at least half of the distinctive words (not cities, not "technology", "rail",
     written-out legal forms…) and half of all words must be in the page address or title.
- `retry.js` — the name without legal forms, for a second search (`opts.retry`: stricter forms, a one-word name
  must match the address exactly).
- `n8n-picker-v2.js` — `scorer-v2.js` wrapped as the code of `Code in JavaScript9` (same output fields).
- `compare.js` — replays v1 and v2 on the same Google results.

## Test (60 companies from the November lists, Google results via Apify, test data in work/co-li/, git-ignored)
Same Google results for both pickers:
- 8 clearly wrong pages now answer "not found" (and get refunded) instead of another company;
- 3 stay wrong but change to a different wrong page; 2–3 plausible pages are lost (a brand page for a long
  legal name, a parent group for a subsidiary);
- the 20 previously correct picks: unchanged except one parent-group page;
- the second search without legal forms found nothing new on this set, so it is not proposed yet.
Net: fewer wrong answers, find rate about 2–3 points lower on this hard set (mostly rail-industry legal names).

## Still to do
- Put `n8n-picker-v2.js` into `Code in JavaScript9` and save as a draft (owner publishes).
- Run Filtrat's answer through the same check (`Co filtrat: pick` accepts any "matched").
- Decide whether to bring back the 7 Nov Apify rescue nodes.
