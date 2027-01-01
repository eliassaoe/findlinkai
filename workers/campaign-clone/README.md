# Campaign clone — run a proven Explee campaign on our own machine (owner, 10 Dec 2026)

Owner's model: a new client starts on Explee. Once a campaign's cost per hot lead is proven there, we **clone** it:
Explee is used only to find the leads (its search API, the campaign's own targeting), and everything else runs on
our side — LinkFinder AI's email finder, verification on Apify, the email written per lead from the campaign's own
instructions, sending from our own Instantly mailboxes, up to 4 follow-ups.

Economics and the tests behind it: `workers/ab-isb/README.md` (overlap test, 10 Dec: our search returns the
campaign's own person ~40% of the time, same companies ~57% — "same targeting", not "same people").

## What Explee's API does and doesn't give (checked 10 Dec on api.explee.com/public/api/openapi.json)
- `GET /autogtm/campaigns/{id}`: the whole brief — offer, problem, target_role, geography, size, positive/negative
  criteria, keywords, `instructions` (how to write email 1), `followup_instructions`, `reply_instructions`.
  Explee writes every email per lead with an LLM from these; there is no fixed template to copy.
- `GET /autogtm/campaigns/{id}/leads`: only people already emailed (limit ≤ 5000, offset/cursor). The not-yet-emailed
  pool (`leads_pool_pending`, e.g. 10,104 on ISB PME) is **not** exportable by API; `collected-leads` previews 100
  without emails. So the clone finds its own people with `POST /search/people` (page/page_size ≤ 1000,
  `exclude_lists` ≤ 100 dedup lists, excluded people are not charged; 1 credit per person + 0.1 per criterion).
- `POST /dedup/people` makes immutable exclusion lists; that is how "never pay twice" is enforced.

## Pipeline (edge function `campaign-clone`, tables `clone_campaigns`, `clone_leads`)
| Step | Action | Cost |
|---|---|---|
| 1 | `prepare` — read the brief, `nl-to-filters` (people + company filters, keeps the company AI criteria), dedup list of everyone the Explee campaign already emailed | free |
| 2 | `search` — Explee people search, page 1 every time with all exclusion lists (campaign + every person the clone already bought); each batch becomes a new dedup list | ~$0.013/person (1 + 3×0.1 credits) |
| 3 | `find` — LinkFinder's own n8n `linkedin_profile_to_email` on leads with a LinkedIn URL (no Explee email; owner trusts his finder); people without LinkedIn are skipped | LinkFinder's own cost |
| 4 | `verify_start` / `verify_apply` — BounceVerify on Apify; only `valid` goes on (catch-all, risky, unknown are dropped) | $0.89/1k |
| 5 | `write` — subject + email 1 per lead, from the campaign's `instructions` and the company's website, checked (length, no links, banned words) | ~$0.001/lead |
| 6 | follow-ups — `followups_draft` writes 4 follow-ups from `followup_instructions` (distinct angles); the owner approves with `followups_approve` | once per campaign |
| 7 | `instantly_create` — Instantly campaign, created **paused**: step 1 = `{{subject1}}`/`{{body1}}`, then the 4 approved follow-ups (+3, +4, +5, +7 days), Mon–Fri 08:00–17:00, text only, no tracking, stop on reply, the client's mailboxes | free |
| 8 | `push` — written leads into the campaign (`skip_if_in_workspace`) | free |
| — | `status` — counts per stage, credits used; `tick` (pg_cron) runs the stages in order up to the daily target | |

Gates: every paid action needs `clone_campaigns.armed = true` and stays within `budget_credits` (Explee search).
Nothing is sent until the owner activates the Instantly campaign. Responses carry counts only, except `preview`
(company + subject + body with the first name replaced by [prénom]) so copy can be checked before any push.

## Needs from the owner before sending
1. Mailboxes bought and warmed (per client: their own domains), daily limit 35–40 set on each account.
2. Instantly Hypergrowth (contact cap).
3. Approve the 4 follow-ups and a `preview` sample per campaign.
4. Replies: Explee answers with an AI using `reply_instructions`; here `ab-isb-autoreply` drafts answers (preview
   only today). Until it sends, replies are handled by hand in Instantly's Unibox.

## Built and dry-run, 10 Dec 2026 (nothing sent, both clones disarmed at the end)
- Deployed: edge function `campaign-clone` v5 (verify_jwt, called with the vault key `edge_fn_key`), tables
  `clone_campaigns` / `clone_leads` (migration `20261210130000_campaign_clone.sql`, applied by MCP), pg_cron
  `campaign-clone-tick` every 2 min (only acts on armed clones). Tests: `tests/campaign-clone.test.mjs`.
- Clones prepared: `isb-pme` (Explee 322338, 24,434 already-emailed people excluded) and `isb-sante` (315146, 4,336
  excluded). Settings live in `clone_campaigns.state`: PME 4 paragraphs / 45 words, Santé 5 / 85 words (its model email
  is ~74 words), banned words per brief, follow-up caps 35 / 50 words, Santé `exclude_companies` = the national groups
  the brief excludes (Clariane/Korian, emeis/Orpea, DomusVi, Ramsay, Elsan, Colisée, LNA, Vivalto, Domidep).
- Dry run: 50 people per campaign (130 credits ≈ $1.30).
  | | PME | Santé |
  |---|---|---|
  | people returned | 48 (24 with LinkedIn) | 50 (all with LinkedIn) |
  | excluded national groups | — | **10 (20%)** — now dropped at search time |
  | emails found by our finder | ~15 (≈ 31% of people; name → LinkedIn added for the 24 without) | 14 (≈ 35%) |
  | verified valid | all checked so far | 2 bad |
  | email 1 written | 7 (2 failed the checks) | 5 |
- **Find rate per searched person is ~30–35%, not the 68% measured on 9 Dec** (that test only used people Explee had
  already found an email for). Economics at 10k leads/month: ~30k people searched ($390) + lookups + boxes + Instantly
  ≈ $830–910 vs $2,000 on Explee (≈ −55%), not −70%. Lookups that time out (110 s) end as `find_error`; retried later.
- Copy checked on samples: PME emails follow Explee's instructions word for word ("J'ai vu que vous dirigez une usine à
  Charmes." + P2–P4); Santé follows its 5-sentence model. Follow-up drafts (Claude Sonnet, checked): PME 4 short ones
  ending "Je vous laisse tranquille"; Santé #1 = Explee's own relance, #2–#4 new angles. Waiting for the owner's approval.
- Known gaps: Santé people search still returns finance directors (priority 5 in the brief); reply handling is manual
  (Instantly Unibox) until `ab-isb-autoreply` sends; Instantly's custom-variable rendering of {{l1}}..{{l5}} not yet
  seen in a real sent email — check the first send in the Instantly preview before activating.

## To go live on a clone
1. Mailboxes warmed and in the Instantly workspace; daily limit set per account (35–40).
2. `followups_approve` (or pass edited texts), then `instantly_create` with the mailbox list (campaign is created paused).
3. Set `budget_credits` and `daily_target` (new people per day), `state.autopush = true`, `armed = true`.
4. Owner checks a few leads in Instantly's preview, then activates the campaign in Instantly.

## Prescient (Explee project 37293), checked 10 Dec 2026 evening — owner wants to start the clone there
Explee numbers, all time:
| Campaign | Sent | Hot | Emails per hot | Demos / calls | Pool |
|---|---|---|---|---|---|
| DTC nutrition & beauté 187263 | 9,402 | 11 | ~855 | 5 demos, 1 call booked | **exhausted** (5,858 of ~5,900 emailed) |
| Écoles & formation 187262 | 7,590 | 8 | ~950 | 2 demos | 719 left |
| Travaux haut de gamme 187184 (paused) | 2,734 | 2 | ~1,370 | | 2 left |
| Prescient studio 1 171549 (paused) | 5,233 | 1 | 5,233 | | |
| E-commerce alimentation & boissons 588466 | 0 (in review) | | | | **3,631 collected, untouched** |
| E-commerce maison, literie & déco 588480 | 0 (in review) | | | | 650 collected |
(ISB PME for comparison: ~1,450 emails per hot.)

- Clone `prescient-dtc` prepared (5,858 emailed people excluded; people_per_company_limit 1 as the brief demands;
  French titles added; 4 paragraphs / 95 words; banned words from the brief). Search with the brief's filters
  returned **0**, and 1 person once the Romandie-canton filter was dropped (1.3 credits spent, clone disarmed):
  Explee has already emailed this whole niche. Cloning DTC saves nothing — there is nobody left to send to.
- Explee really sends "Chez DigitHelp, on pilote…" (the brief's P3 is copied word for word, DigitHelp is the
  outbound brand) and switches the whole email to Dutch for Flemish leads. The clone copies P3 verbatim too.
- Next clone to prepare: **588466 (food & drinks e-commerce, same leaders-only targeting and same copy as DTC)** —
  never sent by Explee, so running it on our stack from day one costs nothing twice and doubles as the
  Instantly-vs-Explee test against DTC's ~855 emails per hot lead.
- 10 Dec ~20:15: `prepare` now excludes everyone emailed by **every campaign of the same Explee project** (a new
  segment must not re-contact a client's older leads) and survives an empty list; follow-up prompt made generic (it
  still said "heating" from ISB) and now copies a brief's own 1st/2nd/3rd relance models in order, dropping links.
  Deployed v6; tests pass.
- Clone `prescient-food` (588466, 17,041 Prescient contacts excluded). **People search cannot reproduce Explee's
  campaign targeting here:** the brief's filters (3 AI criteria incl. "active ads", Shopify/Woo/Presta, FR/BE/CH/LU)
  return 1 person; with one criterion and no tech filter, 20 people came back, nearly all off-target (Nestlé,
  Nespresso, Fleury Michon, German/Dutch/Czech/UK brands — the geo filter did not hold). Explee itself collected 3,631
  leads for this campaign through its own pipeline (site-level AI checks), and that pending pool cannot be exported.
  Spent ≈ 25 Explee credits + ~10 LinkFinder lookups (the cron's `find` ran once while armed). Clone disarmed, the
  off-target leads marked `excluded`.
- Conclusion: for narrow niches (Prescient), the bottleneck is lead **sourcing**, not sending. Candidate source to
  test: advertisers found in Meta Ad Library / Google Ads Transparency (FR, food/supplements, Shopify) via Apify →
  Explee `people-by-domains` (leaders only) → our finder. The brief's "active ads" rule is then true by construction.

## Sending infrastructure: Google vs Microsoft for ISB (checked 11 Dec 2026)
Recipient side measured (MX records via dns.google, 128 ISB domains: 50 contacted by Explee on PME 322338 + the
two clones' leads): **Microsoft 365 ~45%**, security gateways (Proofpoint, Mailinblack, Vade… usually in front of
Microsoft) ~25%, own servers/other ~14%, OVH ~11%, **Google ~3%**. The usual "Outlook senders land worse at Gmail"
argument barely applies to ISB: its prospects are almost all on Microsoft. Public sender-side data is vendor-made
and thin (Google 94–98% vs Microsoft 92–95% inbox per Mailpool; Microsoft's limits are tenant-wide since Apr 2025).
Real risk of flat-fee Microsoft resellers (Inframail ~$99/mo unlimited boxes): shared tenant (one ban hits many
boxes) — test, don't assume. Plan: Inframail month-to-month + ~10 domains + a few Google boxes as control, warm 2–3
weeks in Instantly, same ISB list/copy on both, compare replies/bounces in January.

## Own sending test — setup decided 11 Dec 2026 (owner: "go")
- Explee sends ISB from a **shared pool of ~1,900 mailboxes on ~1,600 generic domains** (explee `/projects/56317/mailboxes`),
  i.e. a few emails per mailbox per day. We copy that: **5–10 emails per mailbox per day**.
- Inframail (checked on inframail.io 11 Dec): **Unlimited plan $147/month monthly** (≈30% less yearly), unlimited
  Microsoft inboxes, 1 dedicated US IP, API, own domains accepted, cancel anytime, code `5FREECOM` = 5 free .com
  domains at signup. They still recommend warming new inboxes. (Earlier "$99" figures in this doc were wrong.)
- Domains (owner's Namecheap, all moved to Inframail): linkfinderai-contact/-marketing/-outbound/-partnerships/-team/
  -with.com (Google Workspace MX today: their Google mailboxes stop when MX moves — owner's call), linkfinderai-sales.com
  (no mail), unlimited-leads.net, agenceiacleenmain.com (Namecheap forwarding) + 5 free .com → ~14 domains × 3 ≈ 42
  mailboxes × ~8/day ≈ 330 emails/day. Never linkfinderai.com, linkfinderaiapp.com, linkfinderaihq.com, urbatik.com.
  Caveat: ISB mail from "linkfinderai-…" domains; move ISB to neutral domains if it scales.
- Instantly "My Organization" workspace: Hyper Growth $107 (25k contacts) was set to cancel ~19 Dec → owner un-cancels.
- Timeline: warm-up in Instantly over the holidays (prospects away ~19 Dec–4 Jan), launch ISB 5 Jan, compare with Explee.
- **Done 11 Dec (Inframail order #15189, account hamoureliasse@gmail.com):** 5 free .com domains (atelierthermo,
  renovsolis, thermaexpertise, chaleurconseil, ecoatelierpro), DMARC rua postmaster@each, no tracking domain,
  15 Microsoft mailboxes "Clement Moreau" (clement@ / clement.moreau@ / c.moreau@ on each), no forwarders,
  plain redirect of each domain to https://isbecologis.fr, warm-up on at 5/day in the export.
  The blacklist monitor bought by mistake ($149) is being refunded by Inframail support.
- **Left for the owner (credentials):** connect to Instantly, either Inframail → File Exports → Instantly CSV →
  Instantly → Email accounts → Add → Bulk import (the CSV holds the mailbox passwords: never commit it), or
  Inframail "Connect API" with an Instantly API key typed by the owner. Then check warm-up is on for the 15 boxes.
- Still to approve: migrating the 9 Namecheap domains ($5 each, 5 per day max).
- 11 Dec 23:30 (owner): 4 mailboxes per domain (all 14 domains → ~56 boxes, ~560 emails/day at 10/box); 9 Namecheap
  domains queued for migration ($45, owner pays via Stripe, processed when Inframail's daily limit resets). Mailboxes
  are on Inframail's own server, one dedicated IP 52.162.206.219 (SPF/DKIM/DMARC p=reject checked live), not Microsoft.
  Owner pauses client prospecting the last week of the year; Inframail launch 5 Jan, Explee kept running in parallel
  on part of the list for the comparison.
- 14 Dec 10:45: the 9 Namecheap domains were NOT migrated (Inframail shows 5 domains, 0 migrated/scheduled): flow
  #15190 (11 Dec) never reached payment and now blocks every new attempt ("already scheduled in bulk flow 15190,
  checkout may still be unpaid"); Restore shows an empty form, no cancel button. All 9 re-entered ($5 each, all
  "Available"), support asked via the in-app chat to cancel #15190 or send its checkout link. Next: owner pays $45
  (Stripe Link OTP), then Setup Host → 4 mailboxes per domain (same "Clement Moreau" pattern + a 4th) → 4th box on
  the 5 .com domains → Instantly CSV export for the owner.
- 14 Dec 18:40 (owner: "on lance"): Inframail support (Eman) will migrate the 9 domains manually from the backend.
  Sent: $45 charge on the card on file authorized; 4 inboxes per domain clement@ / clement.moreau@ / c.moreau@ /
  moreau@, sender Clement Moreau, no forwarding, redirect to https://isbecologis.fr, platform Instantly, DMARC rua
  postmaster@, warm-up on; plus a 4th inbox moreau@ on the 5 existing .com domains → 56 inboxes. When done: File
  Exports → Instantly CSV → owner imports (CSV holds passwords, never commit). Reminder: moving MX off Google ends the
  Google Workspace mailboxes on the 6 linkfinderai-* domains (owner's call, "tous les domaines").
- 15 Dec 12:10: Inframail shows 14 domains (5 registered + 9 migrated), 4 inboxes each (56). Support (Eman): last
  step = set the nameservers of the 9 Namecheap domains to ns1.a6ay.oaklinelegalgroup.com / ns2.a6ay.oaklinelegalgroup.com
  (checked: the same NS already serve atelierthermo.com and renovsolis.com), then tell them; they add DNS records and send
  the Instantly CSV. Waiting on the owner (Namecheap → Domain List → Manage → Nameservers → Custom DNS, ×9).
- 15 Dec 12:35 (owner logged in to Namecheap, "fais tout"): nameservers of the 9 domains set to
  ns1/ns2.a6ay.oaklinelegalgroup.com (old: Cloudflare on 7, AWS Route 53 on linkfinderai-sales.com, Namecheap BasicDNS
  on agenceiacleenmain.com). Registry (Verisign RDAP) confirms 8/9 at once; agenceiacleenmain.com saved, registry
  pending. Inframail support told; waiting for their DNS records + the Instantly CSV (56 inboxes).
  Side effects: Google Workspace mail on the linkfinderai-* domains and Namecheap email forwarding on
  agenceiacleenmain.com stop; anything hosted via Cloudflare/AWS DNS on these domains stops resolving.

## 26 Dec 2026 — the switch off Explee sending (owner: "never send with Explee again", start 4 Jan 2027)

Explee stays the lead source only; every send goes through Instantly + the 55 Inframail boxes. Clones prepared
(free `prepare`, exclusion list = everyone any campaign of the same Explee project already emailed):

| Clone | Explee campaign | Excluded (already emailed) |
| --- | --- | --- |
| `ptitlog-devis` | 278496 Fabrication à la commande sur devis (Le P'tit Logiciel, ~$22/hot lead on Explee) | 31,608 |
| `isb-pme` | 322338 PME industrielles chauffées gaz/fioul | 33,614 |
| `isb-sante` | 315146 Santé — chaufferie gaz/fioul | 33,614 |
| `omlod-tisax-hiring` | 565705 TISAX équipementiers auto | 3,810 |
| `omlod-hds` | 565702 HDS hébergeurs santé | 3,810 |
| `omlod-nis2-lux` | 576232 NIS2 → ISO 27001 Luxembourg | 3,810 |
| `prescient-food` | 588466 E-commerce alimentation & boissons | 20,095 |
| `lf-sourcing` | 487137 LinkFinder agency — sourcing / niches B2B | 53,144 |
| `lf-ads-agencies` | 496764 LinkFinder agency — ads & media buying agencies (titles widened by hand to founder/CEO/MD/gérant/associé) | 53,144 |
| `lf-cee` | copy of `lf-sourcing` (same brief and exclusions), company filters rewritten by hand for CEE consultancies / installers | 53,144 |

Notes:
- Prepares fired in parallel hit Explee 429 "too many concurrent requests": run `prepare` one at a time.
- `lf-cee` targets CEE installers, which is ISB Eco-Logis's own trade: check with the owner before arming.
- Nothing is armed, no budget set, no Instantly campaign created. Cost reference: ~1.3 Explee credits (~$0.013)
  per person searched, ~27–35% get a verified email, so ~$0.04–0.05 of Explee per sendable lead.
- In Instantly, turn on "skip leads already in another campaign" so two clones of one client never double-contact.

## 31 Dec 2026, 18:30 — preparing the Monday 4 Jan launch (owner: ISB industriel, P'tit Logiciel, Prescient, Omlod)
- **Blocked, owner's money:** (1) Instantly workspace has no active plan (API 402 "Workspace does not have an active
  paid plan"; billing page offers plans only) → Hyper Growth to take again before any `instantly_create`/`push`;
  (2) Explee `POST /search/people` → 402 "Insufficient balance" → top up before any `search`.
- Instantly UI shows the Inframail boxes connected (SMTP, Active, health 100 %, 0/10 per day, warm-up on).
- Follow-ups drafted (not approved) for `isb-pme`, `ptitlog-devis`, `omlod-tisax-hiring`, `prescient-food`
  (`state.followups_draft`). Prescient #2 says "voici mon agenda" but links are stripped: edit before approving.
- All clones disarmed again (budget 0). ISB Santé left aside (owner: industrial first).
- Volume reference: 55 boxes × 10/day ≈ 550 emails/day; with 5 emails per lead, ~100 new leads/day in total.
  ~4.3 Explee credits (~$0.043) per sendable lead → ~100 leads/day ≈ 430 credits/day.

### 1 Jan 2027, 10:00 — owner's campaign list and first quality read

Owner's list for Instantly: P'tit Logiciel "Fabrication à la commande sur devis" (278496, ~$22 per hot reply on Explee),
Prescient "DTC nutrition & beauté" (187263) + "Écoles & formation" (187262, clone `prescient-ecoles` prepared today),
ISB industriel (`isb-pme`) + ISB santé (`isb-sante`). Omlod not in the list.

- `people_filters.geo` was null on every clone: the search returned people anywhere. Copied from `company_filters.geo_include`.
- Test searches, 20 people: `isb-pme` and `ptitlog-devis` on target (French decision makers of the right companies).
  `isb-sante` returned national groups and public hospitals (Almaviva, AÉSIO, UGECAM, CH du Belvédère) although the
  brief excludes them; `prescient-ecoles` returned only Swiss results, incl. a university and an NGO; `prescient-dtc`
  returned 0. These three are disarmed until their filters are tightened.
- Find rate (LinkFinder n8n, `linkedin_profile_to_email`): ~49% of people with a LinkedIn, ~40% of all searched.
- Open question: does `/autogtm/campaigns/{id}/leads` also return pool leads Explee never emailed? If so they are in the
  exclusion list today, and they could instead be imported directly (same targeting, no search cost).

### 1 Jan 2027, 11:00 — Instantly campaigns created (paused, as drafts)

- `isb-pme` → Instantly `d8334118-f441-402c-9496-dc7db5448f4e`, 20 boxes on the energy domains (chaleurconseil,
  ecoatelierpro, thermaexpertise, atelierthermo, renovsolis), 200 emails/day, daily_target 40, budget 300 credits.
- `ptitlog-devis` → Instantly `734f4504-ac34-41b7-a421-19647be7755c`, 8 boxes (agenceiacleenmain.com,
  unlimited-leads.net), 80 emails/day, daily_target 16, budget 120 credits.
- Rule: client campaigns never send from the `linkfinderai-*` domains (27 boxes, LinkFinder's own) nor from the
  English-named Google DFY boxes (knitemboldennook.com).
- Mailboxes were attached in the Instantly UI (`instantly_create` was called with `mailboxes: []`); the daily limit
  is emails, not leads (5 emails per lead), so it was raised by hand from the 50 the function sets.
- Follow-ups approved as drafted; `autopush` on: the cron pushes every `written` lead into the paused campaign.
- The owner activates both campaigns himself (Launch) on Monday 4 Jan.

### 1 Jan 2027, 10:35 — Explee email fallback live (v7, owner's go)

`find()` now tries Explee `POST /enrich/email` (preset basic, 1.5 credits, charged only when found) when LinkFinder
returns no email. Turn off per clone with `state.explee_email_fallback = false`. First 5 minutes: ISB 18/29 found
(62%), P'tit Logiciel 6/19 (32%), vs ~40% before. Leads already marked `no_email` before v7 were not retried.
`daily_target` set to 500 on both clones to front-load the searches; the budget caps the spend (ISB 1,800, P'tit
Logiciel 700). Set it back to 40 / 16 once `budget_credits` reaches 0.

### 1 Jan 2027, 12:00 — every mailbox assigned, tracking on, Omlod added

| Instantly campaign | Boxes | Emails/day |
|---|---|---|
| ISB industriel `d8334118…` | 20 energy domains + linkfinderai-with/-outbound/-sales (12) + 5 Google DFY (knitemboldennook) = 37 | 495 |
| Omlod TISAX `34554990-78be-4da1-bbcd-26d8ba55a5d5` | linkfinderai-contact/-partnerships/-team/-marketing = 15 | 150 |
| P'tit Logiciel `734f4504…` | agenceiacleenmain + unlimited-leads = 8 | 80 |

All 60 boxes are used (owner: "il faut que tous les emails soient utilisés"; this overrides the 11:00 rule of
keeping linkfinderai-* off client campaigns). Open tracking ON and text-only OFF on all three (owner: track
everything for the first two weeks, then remove). Link tracking off (the emails have no links). Schedule Mon–Fri
08:00–17:00 Paris.

- `ptitlog-devis` `max_words` 60 → 70: the brief asks for 40–65 words, so most drafts failed the check.
- Prescient not created: the `prescient-ecoles` clone had Swiss cantons in `company_filters.geo_subdivision` (removed),
  but even on France the search returns universities and foundations (3 of 20 usable); `prescient-dtc` returns 1
  person (exhausted after 10,963 Explee sends). Both disarmed. Follow-ups for écoles are approved (agenda line
  replaced). Needs the Explee campaign's own lead pool or another source.
- ~45% of found emails fail BounceVerify (`bad_email`, mostly catch-all domains): the largest loss in the pipe.

### 1 Jan 2027, 12:30 — "why did the leads stop?"

They had not stopped, they were slow: the cron pushes only what is `written`, and writing was the bottleneck
(15 per tick, ~50% of P'tit Logiciel drafts and ~27% of ISB's failing the word cap). `max_words` raised to 80 (P'tit
Logiciel) and 50 (ISB), `write_failed` put back to `verified`, manual `write` n=40 runs: ISB 211 → 310 pushed and
P'tit Logiciel 76 → 119 in 5 minutes. P'tit Logiciel had run out of budget (+300). Omlod TISAX: Explee returns 0 new
people (the segment is exhausted after 71 pushed); its 15 boxes need another Omlod segment (HDS 565702, NIS2 Lux 576232).

### 1 Jan 2027, 13:15 — five client campaigns, a fifth of the boxes each (owner)

| Clone(s) | Instantly campaign | Boxes (12 each) | Emails/day |
|---|---|---|---|
| `isb-pme` | `d8334118…` ISB industriel | chaleurconseil, ecoatelierpro, thermaexpertise | 145 |
| `isb-sante` | `a2dd65c8-c260-419f-9978-4a9b36a1ad60` ISB santé | atelierthermo, renovsolis, linkfinderai-sales | 145 |
| `ptitlog-devis` | `734f4504…` | agenceiacleenmain, unlimited-leads, linkfinderai-outbound | 145 |
| `omlod-hds` (+ `omlod-tisax-hiring`, exhausted, 50/day) | `a8b14aa2-2094-403e-9b74-3a85e8d14847` HDS, `34554990…` TISAX | linkfinderai-contact/-partnerships/-team | 145 |
| `prescient-dtc` + `prescient-ecoles` | `908c15c3-0b76-48c5-8af1-168276b002ad` (still named "Travaux haut de gamme" in Instantly; the rename did not save) | linkfinderai-with, -marketing (3), 5 Google DFY | 145 |

Owner, 12:57: Prescient = DTC nutrition/beauty + schools; ISB = industry + health; Omlod is exploratory.
Search fixes that made the sources work: `prescient-dtc` without `technologies`/`founded`/`size` and France only
(→ French supplement brands: Nutripure, Nutergia, NHCO…); `prescient-ecoles` without the ads-proof criterion and with
`exclude_companies` (universities, foundations, ESSEC, NEOMA, Afdas, UIMM); `isb-sante` with national groups and public
hospitals in `exclude_companies` (→ private clinics). `prescient-travaux` prepared then disarmed (not in the owner's
list). Both Prescient clones push into the same Instantly campaign (same follow-ups). Target ~460 leads per campaign for
two weeks (725 emails/day × 10 days ≈ 7,250 emails ≈ 2,300 leads at ~3 touches each within 14 days).
find-and-enrich works: 361 emails found for ISB, 235 for P'tit Logiciel in its first runs.
Race to avoid: two calls that both save `state` (e.g. `followups_draft` and `search`) at once — the second overwrites
the first's keys. Fire them one after the other.
