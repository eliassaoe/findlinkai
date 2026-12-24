# Enrichment quality audit — 30 days to 24 Dec 2026 (owner request), plan agreed with ChatGPT

Source: Supabase `enrichment_history`, 2,511 lookups (aggregates only; no personal data here).
"Found" = a non-empty value (a `{}` body or `{"result": ""}` counts as a miss).

| Lookup | Volume | Found | Quality checks |
| --- | --- | --- | --- |
| Name → LinkedIn | 1,036 (116 users) | 70% (paid 75%, free 65%) | 90% of profiles have first + last name in the slug, <2% neither; 11 Google `goto` links before the 22 Dec fix, 0 after. Owner's test: 2/12 namesakes (fixed 22 Dec by requiring the company). |
| Email → LinkedIn | 767 (64) | 45% (work email 52%, webmail 42%; webmail = 68% of volume) | **171 (22%) returned an empty `{}`** — bug below. |
| LinkedIn → email | 225 (94) | 58% | 100% valid format, all through Filtrat, 1 generic. |
| Company → email | 320 (9) | 91% | 64% generic (info@, contact@) — expected for this product. |
| LinkedIn → phone | 34 | 41% | Mixed formats ("(203) 306-7980" vs "16179551521"). |
| Company → employees | 26 (45 days) | 46% non-empty | Right company when found, except a LinkedIn company URL given as input → returned LinkedIn's own employees. |

## Bug found and fixed (draft): email → LinkedIn empty answers
n8n app v4, node `Score Candidates3`: it keeps only Google results that are `linkedin.com/in/` links. With none
(no results, or only the new `google.com/goto` redirects) it output 0 items, the run stopped there, the app got `{}`,
and the two backups behind `Confident Match?3` (reverse email via Filtrat, then Apify) and the not-found/refund path
never ran. Every day since late Nov, 20–40% of these lookups. Fix: when the list is empty, emit one item
`bestScore: 0, nameConfidence: 'none', noCandidates: true` → false branch → backups. Simulated: empty / goto-only →
one zero-score item; a real profile → unchanged. Draft versionId 256360a0…, live 65b74f8d… (owner publishes). The
draft also carries the 22 Dec v2 (follow `google.com/goto` to the real profile in `Name→LI: pick profile`).

## Reference set (ChatGPT: measure precision, not only find rate)
`samples/linkedin-profiles-demo.csv` (27 public executives, known LinkedIn URLs), name + company → LinkedIn, live
version 24 Dec: **23 correct, 0 wrong person, 4 misses** (Satya Nadella, Marc Benioff, Eric Yuan, Reid Hoffman —
likely Google goto links, which the draft fixes). Re-run after every n8n change; target ≥ 95% precision, misses down.
To grow to ~100 with other lookup types (public data only, the repo is public).

## Plan (ChatGPT order)
1. **Publish the draft** (empty-answer fix + goto v2), then re-run the reference set and re-measure in 7 days;
   check refunds fire exactly once. Targets J7: email → LinkedIn empty answers 22% → 0%, found 45% → 55–60%.
2. **Follow goto links in the email → LinkedIn branch too** (only to linkedin.com/in/ destinations).
3. **Namesakes**: name + company required when a company is given; prefer a miss to a wrong person (done for name →
   LinkedIn on 22 Dec).
4. **Normalise inputs before charging**: LinkedIn company URL → company name/domain for employee search; refuse
   malformed emails before the lookup.
5. **Weekly automatic audit** (found rate per type, empty answers, non-LinkedIn links) with an alert on drops.
6. Phones to E.164 — lower priority, never guess the country code.
Watch provider cost per correct result: extra backups cost money.
