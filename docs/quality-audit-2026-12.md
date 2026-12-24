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

## 24 Dec 2026 (later): toward 80% — draft 78b23a06, now c9391922 (not published)

Owner goal: 80% found on every lookup, first name → LinkedIn and email → LinkedIn.

**Name → LinkedIn (70% overall).** Split by what was typed in the name field (30 days, 1,036 lookups):

| Input in the name field | Lookups | Found |
| --- | --- | --- |
| A real name | 935 | 77.1% |
| A LinkedIn people-search URL (`linkedin.com/search/results/people/?keywords=First+Last+Company`) | 93 | 0% |
| One word | 5 | 0% |

The 93 URLs (9% of volume) all went to Google as the query. New Code node `Name→LI: clean input`
(between Switch1 output 8 and HTTP Request64) pulls the name out of `keywords=` and drops the
company, which is already in its own column. HTTP Request64, `Name→LI: pick profile`, If35 and
`LI rescue: prepare` now read the cleaned input instead of `Webhook1`. Tested offline on the real
inputs ("…keywords=Mark+Ridley+Savills+UK+%E2%80%94…" → "Mark Ridley"); real names pass through unchanged.
Expected: ~76–77% overall from this alone, ~78–80% with the goto fix already in the draft.

**Email → LinkedIn (45%).** 40 recent distinct misses (35 webmail) run through two Apify actors:

| Actor | Found | Cost for 40 |
| --- | --- | --- |
| `oday/mawsool-email-linkedin-lookup` (exact match only) | 8 | ~$0.08 |
| `b2bsearch/email-to-linkedin` | 5 (3 also found by Mawsool) | ~$0.03 |
| Union | 10 / 40 (25%) | |

Mawsool added as a backup after neuralverge (`Apify Found?3` false → `ETL Mawsool: lookup` →
`ETL Mawsool: found?` (hasLinkedIn, matchType exact, linkedin.com/in) → `ETL Mawsool: respond`;
not found → `RE b2b: reverse email` as before, so the refund path is unchanged).
b2bsearch email-to-linkedin not added: only 2 finds Mawsool missed.
Expected with the empty-answer fix: ~55–60%. **80% is not reachable on webmail with these sources**
(68% of volume is gmail/yahoo etc.; most of those people never put that address on LinkedIn).
The honest lever beyond that is the app: ask for name + company when the email is webmail.

After publishing: one live email → LinkedIn lookup on a known miss (e.g. a Mawsool hit from the test)
to check the Apify call and that the refund still fires once on a real miss.

### Work emails: why only 52% (24 Dec 2026)

216 email → LinkedIn lookups on non-webmail domains in 30 days, found 53%:

| Local part | Lookups | Found | Empty `{}` (bug) |
| --- | --- | --- | --- |
| first.last / first_last | 78 | 79% | 9 |
| one word (`john@`, `jsmith@`) | 125 | 39% | 32 |
| initials (≤3 letters) | 9 | 44% | 0 |
| generic (`info@`…) | 4 | 0% | 0 |

- 41 of the 101 misses (19% of all work-email lookups) are the empty-answer bug: they skipped every backup. The draft fixes this.
- About 24 "work" domains are really ISP webmail (comcast, bluewin, blueyonder, ziggo…), plus a few disposable and `info@`/`kontakt@` addresses. Those can't be expected to match.
- The real gap is one-word local parts: `jane@piqins.com`, `rhayward@gasinc.us`.

67 real work-email misses run through both actors: **b2bsearch/email-to-linkedin 8, Mawsool 5, union 12 (18%)**, with 1 overlap.
b2bsearch is the better of the two on work emails, and misses are free ($0.006 per find only).
It now runs after Mawsool in the draft (`ETL b2b e2l: lookup / found? / respond`, then `RE b2b: reverse email` as before).
Draft **c9391922** includes everything since 256360a0.

Expected for work emails after publishing: ~53% + 19% (empty fix, partly recovered) + ~18% of what's left. That gives **~65–70%**.
Next lever (not built): for one-word local parts, a strict Google search on first name + company from the domain.

### One-word work emails get a strict Google search (draft ba7c5623, 24 Dec 2026)

Checked first: Parse Email3 only gives `confidence: high` to `first.last@`. `jane@piqins.com` is `low`,
`rhayward@gasinc.us` is `medium`, so High Confidence Name?3 sends them straight to Filtrat. They never got a Google search.

New branch, last before `RE b2b: reverse email` (after Mawsool and b2bsearch e2l):
- `ETL G1: build query`: skips webmail/ISP domains, generic boxes (`info@`, `kontakt@`…), domain labels under 4 letters, and first.last (already searched).
- Queries sent: `jane piqins site:linkedin.com/in` and, for 5+ letters, `hayward gasinc site:linkedin.com/in`.
- `ETL G1: Google` (same Serper setup as HTTP Request64) → `ETL G1: pick`.
- A result counts only if:
  - the name in the title fits the email: `jane` = first name, `rhayward` = R. Hayward, `j.fakir` = J. Fakir, `janebell` = Jane Bell;
  - and the company from the domain is in the title or snippet.
- Exactly one profile must pass, otherwise not found. Answer `confidence: medium`.
- Not found or skipped → `RE b2b: reverse email` as before (refund path unchanged).

Logic tested offline on mocked results (Jane Bell / Piqins found, namesakes without the company rejected).
Not tested against live Google: auto mode blocked a temporary test workflow with a public webhook.
First live check after publishing: `jane@piqins.com`, `rhayward@gasinc.us`, `j.fakir@nisshametallizing.com`.

### Right person, not just a result: name guard on every email → LinkedIn answer (draft 335412e2, 24 Dec 2026)

Checked the 337 distinct email → LinkedIn finds of the last 30 days against the email itself:
- **~27 (8%) were clearly the wrong person or junk**, for example:
  - `first.last@company` answered with a colleague at the same company;
  - slugs such as `hotmail-login-…`, `mail-ru-service-…`, `marguerite-undefined-…`.
- Most came back with `confidence: high`.

The **name → LinkedIn** finds look clean: 6 of 559 (1%) have neither the first nor the last name in the slug, and most of those 6 are custom slugs.

Fix: a `nameguard` condition is added to all 8 IF nodes that accept an email → LinkedIn answer:
- Exact Email Match;
- Confident Match;
- Filtrat;
- neuralverge;
- Mawsool;
- b2bsearch e2l;
- the one-word Google search;
- b2b reverse email.

When the guard fails, the chain goes on to the next source instead of answering. Rules:
- Always rejected: slugs containing hotmail / gmail / yahoo / outlook / mail-ru / login / undefined / null.
- `first.last@` (both parts 2+ letters): one name (4+ letters) must be in the slug, and the other must also show (its first 3 letters, its initial at the start, or it is an abbreviation).
  - `bianchi.andrea` → `abianchi` kept.
  - `ellah.bocala` → `brian-d-heureux` dropped.
  - `john.doe` → `john-smith` dropped.
- One-word local part on a domain that is the person's own name (`laura@lauragjones.com`): the rest of the domain (`jones`) must be in the slug, so `lauramicu` is dropped.
- Anything else (handles such as `racersave2003@`, `jane@piqins`): unchanged; no name to check against.

Replayed on the 30-day finds: drops the ~27 wrong ones. It also loses a few that may have been right but can't be confirmed: `kim.willbrand` → `kim-hamrick` (possibly a married name), `atul.vkga` → `atul-gupta`. That is the intended trade-off: precision first.
In the 67-email test, every Mawsool / b2bsearch find that could be checked was the right person (`pbaker` → Paul Baker at Global Travel Management, `j.fakir` → Juliana Fakir at Nissha Metallizing…).

### Published 24 Dec 10:55 (335412e2): live checks, and one more bug (fix in draft 4911a0af)

Live email → LinkedIn checks through the public API right after publishing:
- `sachinlalwani51@gmail.com` → sachin-lalwani, via Mawsool (a miss before).
- `pbaker@g-t-m.co.uk` → found, via b2bsearch e2l (a miss before).
- `ellah.bocala@intrimgroup.com.au` → ellah-bocala (before: brian-d-heureux, the wrong person).
- `rhayward@gasinc.us` → the Google step ran, nothing strict enough, so not found and refunded once.

**Bug found in the ellah.bocala run:**
- Score Candidates3 emits one item per search query (3 items).
- The best item answered through Respond to Webhook69.
- The other 2 went down the whole backup chain (Filtrat, neuralverge, Mawsool, b2b…) and ended in `ETL Postgres Refund Not Found1`.
- So **a found first.last lookup was also refunded**, and the backups were paid for nothing.
- This is older than today's changes.

Fix (draft 4911a0af): Score Candidates3 now returns only the best item (high name confidence first, then score). **Owner to publish.**

Side note: the API's async `check_job_status` still said "processing" minutes after the n8n executions had finished. To look at in `workers/api-worker/`.

## Employee search (company_domain_to_employees): input resolver (draft 19d17bc4, 24 Dec 2026)

Live checks before the fix (public API, 3 employees each):
- `https://www.jameco.com/`: 3 right people with emails (CFO, COO, Director of Sales).
  So the empty answer on 11 Dec was probably a department/seniority filter, not the provider.
- `harrisonclarke.com`, `vancityrv.com`: found.
- `valencianatextil.com`: nothing, from either provider.
- `https://www.linkedin.com/company/uvd-robots/`: **LinkedIn's own executives** (Daniel Shapero, Ryan Roslansky…), labelled "Faire", and charged.
  The input was cut down to `linkedin.com`.
- `UVD Robots` (a name): nothing. The name was cut down to its first word, `uvd`.

Fix, at the start of Switch1 output 13, before If30:
- `EMP: classify input` sorts the input into one of five kinds:
  - LinkedIn company URL;
  - email (its domain is used);
  - URL or domain (host without `www.`);
  - company name;
  - unusable: linkedin.com/in, youtube, gmail…
- `EMP: LinkedIn company lookup` (harvestapi/linkedin-company, $0.004 a company) runs only for LinkedIn URLs and names.
- `EMP: resolve input` keeps the company's website domain:
  - for a name, only if the LinkedIn company name matches the typed name;
  - unusable input becomes `no-domain.invalid`, so no provider can return random people.
- `Code in JavaScript13/14/17/18` and both `Employees: normalize b2bsearch` nodes now read `$('EMP: resolve input').first().json.body` instead of `$('Webhook1')…body`.

Tested offline:
- `linkedin.com/company/amplifymeofficial/people/` → amplifyme.com (harvestapi confirmed the website live);
- `UVD ROBOTS AMERICAS INC.` → uvd-robots.com;
- `infor@quanji-tech.com` → quanji-tech.com;
- `youtu.be` and `linkedin.com/in/…` → nothing.

Seen but not changed yet:
- braveleads (the second provider) is always asked for `maxResults: 100`, whatever the user's limit.
- Switch1 output 7 (`linkedin_company_to_employees`) is wired to nothing; no such lookup in 30 days.
- A fallback when both providers miss was tested but not built: `harvestapi/linkedin-company-employees` returned the real Jameco and UVD Robots staff.
  Its cheap mode gives `ACwAA…` profile URLs, not public slugs; the full mode costs $0.008 a profile.
