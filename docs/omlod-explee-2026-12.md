# Omlod on Explee (project 80950) — diagnosis and changes, 10 Dec 2026

Owner: "more than $100 spent, no hot lead that booked". 30 days: 3,135 emails, 28 replies (0.9%), 1 hot, $125.
ISB PME needs ~1,450 emails per hot lead ($58), so Omlod is about on par; the sample is small.

| Campaign | Sent | Replies | Hot |
| --- | --- | --- | --- |
| TISAX 565705 | 1,434 | 15 | 0 |
| HDS 565702 | 1,297 | 10 | 1 (CPage: quality manager forwarded to their RSSI, unanswered) |
| eIDAS 565728 (already paused) | 404 | 3 | 0 |

## Changes made 10 Dec ~19:20 (owner: "go do all"), through `explee-campaign-patch` (gate re-disarmed)
Originals saved in `ab_isb_runs('explee-patch').state.omlod_backup_2026_12_10` (rollback = PATCH them back).
- Email 1, TISAX + HDS (shared instructions text):
  - P2 TISAX → « Sans label TISAX, les constructeurs allemands ne vous confient plus certains projets. »
  - P2 HDS → « Sans certification HDS, un hôpital français ne peut pas vous confier ses données patients. »
  - P4 (CTA) → « Voulez-vous la liste de ce qu'il faut avoir en place ? » (was « Est-ce un sujet pour vous en ce moment ? »)
- HDS targeting: geography "France first; BE/LU/Suisse romande only if they sell or want to sell in France; no
  Swiss-German"; two negative criteria added. (HDS's brief deliberately includes foreign vendors entering France,
  so the other countries were narrowed, not cut.)
- Auto-reply instructions are **project-level and not editable through the API** (PATCH refuses `reply_instructions`).
  New text (≤3,000 chars: softer, call only on clear interest, new cases "transfer to RSSI" and "yes to the list",
  the 5-point TISAX/HDS requirement lists) is ready; the browser dropped before it was pasted in
  Explee → Auto-replies. `explee-campaign-patch` now accepts `reply_instructions` anyway (harmless; Explee refuses it).
- ENX does not publish a public list of TISAX label holders (results are shared only among registered participants),
  so "exclude companies already labelled" cannot be automated.

## 11 Dec 2026, ~10:00 (owner: "go the changes and reply")
- **CPage answered** in Explee at 09:55 (sent 08:55 UTC). The RSSI (Jérôme, cpage.fr) had joined the thread, so
  the reply goes to Marie with him in Cc: thanks, offer to send him the 5-line HDS requirement list, one question.
  Explee's auto-reply had NOT answered this hot lead in 24 h (it holds hot leads for a human): check the inbox daily.
- Since the 10 Dec fixes: +568 emails, only out-of-office / email changed / 1 not interested. Too early: replies
  answer emails written before the change. Read-out ~17–18 Dec (≈1,500 emails with the new copy).
- **NIS2 Belgium (576250, never started)**: its offer and customer_problem were pasted twice into themselves
  (garbled). Cleaned through `explee-campaign-patch` (originals in `ab_isb_runs('explee-patch').state.
  omlod_nis2be_backup_2026_12_11`). Its brief already avoids "cyber" (sells ISO 27001 as the NIS2 proof). Starting it
  spends money: owner's call. NIS2 Luxembourg (576232) text is clean.
- **Hiring-signal test blocked**: clone `omlod-tisax-hiring` prepared (all Omlod contacts excluded; criteria = tier-2/3
  auto supplier + "open job offer for information security / TISAX / ISO 27001 / quality / compliance";
  `hiring_is` = true), but Explee's search balance is at **−220 credits** (`/billing/balance`), so the search
  returned 402. Campaign sending is separate (postpaid, fine). Needs a top-up of search credits; clone disarmed.

## 12 Dec 2026, ~12:00 — refocus on NIS2 + ISO 27001 (client feedback, owner: "go")
Client (omlod): best bets are **NIS2 and/or ISO 27001**; HDS, TISAX, eIDAS are niche. NIS2 law already in force in
Belgium and Luxembourg, not yet in France. Sectors = NIS2 annexes I and II.
- Found: the two NIS2 campaigns (BE 576250, LU 576232) had **no NIS2 sentence** in their writing instructions (P2 only
  offered TISAX/HDS/eIDAS cases) and LU carried Belgian examples/keywords. Rewritten (backups in
  `ab_isb_runs('explee-patch').state.omlod_nis2_backup_2026_12_12`):
  P2 « La loi NIS2 s'applique déjà aux entreprises de votre secteur en Belgique. » / « …maintenant… au Luxembourg. »,
  suppliers « Vos clients soumis à NIS2 vont exiger une preuve de conformité de leurs fournisseurs. »;
  P3 « On prépare toute l'entreprise jusqu'à la certification ISO 27001, qui le prouve. »;
  P4 « Voulez-vous la liste de ce qu'il faut avoir en place ? »; subject « nis2 {entreprise} »; follow-up angle =
  management responsibility + proof asked by clients/tenders. Targeting: annex I/II sectors (10 criteria ≤200 chars),
  **50–500 employees** (NIS2 threshold), exclude public bodies, banks/insurers, ISO/cyber consultancies, IT roles.
- Explee API refuses `daily_limit_usd` (and criteria >200 chars). Budgets changed in the Explee dashboard
  (Daily cap column): **TISAX $13 → $5, HDS $12 → $5** (total $25 → $10/day until January). A typo briefly set TISAX
  to $513 on a Saturday (no sending day) and was corrected within a minute.
- NIS2 BE/LU are "Not started — pool building": nothing sends until started. **Plan: start both on 5 Jan with daily
  caps BE $8, LU $7** (total back to ~$25). ISO 27001 France later, once NIS2 numbers exist.
- 12 Dec 13:15 (owner: "stop TISAX and HDS, full focus NIS2"): **TISAX and HDS paused** in the Explee dashboard
  (0 of 8 running, $0/day). Replies still arrive in the inbox. NIS2 BE/LU still "Not started — pool building".
  Explee project balance −$11.88.
- 12 Dec 13:30 (owner: "launch now, 14–19 Dec"): **NIS2 Belgium (576250) and Luxembourg (576232) started** from each
  campaign page's own "Start campaign" button (the dashboard menu's "Start campaign" opens a project onboarding wizard:
  avoid it). Both "Finding leads — pool building". Project daily budget $10 → **$15** (Explee splits it; per-campaign caps
  appear once they send). Run 14–19 Dec, then pause for the holidays; read-out with ~1,500 emails.

## 17 Dec 2026, ~10:40 — read-out after $200 (owner: "catastrophique, il faut faire quelque chose")
All time: **5,015 emails, 38 replies (0.8%), 12 auto-replies, 2 "hot", $200.60, 0 meeting.**
| Campaign | Status | Sent | Replies | Hot | Spend |
| --- | --- | --- | --- | --- | --- |
| TISAX 565705 | paused | 1,763 | 16 | 0 | $70.52 |
| HDS 565702 | paused | ~1,000 | ~13 | 1 (CPage, forwarded to RSSI, no answer since 11 Dec) | ~$40 |
| eIDAS 565728 | paused | 404 | 3 | 0 | ~$16 |
| NIS2 LU 576232 | outreach, **lead_pool_exhausted** (921/988 used) | 1,255 | 6 (0.5%) | 1 (Luxtram) | $50.20 |
| NIS2 BE 576250 | **review / pipeline_completed: 3,882 leads waiting for approval, 0 sent** | 0 | 0 | 0 | $0 |
- The "hot" leads are both polite hand-offs ("transmis aux services concernés", "forwarded to our RSSI"), not interest.
- Luxtram (Anthony Mopty, Directeur Nouvelles Lignes) answered in Explee 17 Dec ~10:35: asked who to send the NIS2
  list to (RSSI / DSI / qualité), offered to send it to him directly.
- NIS2 BE never sent: the 12 Dec "start" left it at Explee's lead-review step (same trap as LinkFinder 590697/590705).

## 17 Dec 2026, ~11:00 — owner: "optimise au maximum : bon angle, bonnes personnes, bonne certification, France"
**Root cause of the "transmis au service concerné" replies:** every NIS2 campaign was briefed to write to the CEO/DG
and to **exclude DSI, RSSI, CISO, IT managers** (target_role + a negative criterion). The people who carry an ISO 27001 /
NIS2 project are exactly the excluded ones, so directors forward and nothing comes back.
- **NIS2 Luxembourg 576232 paused** (pool exhausted 921/988; it was only sending follow-ups, ~$7/day). 0 of 10 running.
- **NIS2 Belgium 576250 patched** (backup `ab_isb_runs('explee-patch').state.omlod_nis2be_backup_2026_12_17`):
  target_role = RSSI/CISO, DSI, responsable informatique/SI, responsable qualité/conformité/QHSE, not the DG;
  negative criterion "contacts informatiques" replaced by "direction générale"; email 1 now written to that person,
  P4 = « Est-ce vous qui portez ce sujet chez {entreprise} ? » (qualifies the person instead of a forwardable "list").
  Still in review with the 3,882 leads collected under the old CEO role: **do not approve that list**; it must be
  re-searched with the new role first.
- **Blocker: Explee search balance is −5,004 credits** (`/billing/balance`) and project balance −$50.04: no new lead
  search (Belgium re-search, France campaign) can run until the owner tops up.
- **France, the new bet:** Parliament definitively adopted the French NIS2 transposition (loi « résilience ») on
  **15 Dec 2026** — "plus de 18 000 entités dans 18 secteurs critiques" (minister, Senate vote, sudradio/AFP 15 Dec);
  details by decree, ANSSI to give "un temps d'adaptation". Fresh, true, dated news = the angle. Campaign spec ready:
  France, NIS2 annex I/II sectors, 50–500 employees, private companies (no collectivités: no fines for them),
  persona = RSSI / DSI / responsable SI / responsable qualité-conformité. Email 1: P1 detail; P2 « Le Parlement vient
  d'adopter la loi NIS2 : plus de 18 000 entreprises françaises sont concernées, dont votre secteur. »; P3 « On prépare
  l'entreprise jusqu'à la certification ISO 27001, la preuve de conformité la plus simple. »; P4 « Est-ce vous qui
  portez ce sujet chez {entreprise} ? ». Start **5 Jan 2027** (holidays), $10/day, read-out at ~1,500 emails.
- 17 Dec ~10:50 — owner relays the client: **aim at compliance people**. NIS2 BE 576250 patched again: target_role =
  responsable conformité / compliance officer, responsable qualité / QHSE / certifications, GRC, DPO; RSSI only as a
  fallback; no DG, no IT (DSI/IT manager moved to the negative criterion). Instructions: « On écrit au responsable
  conformité, qualité ou certifications (à défaut le RSSI). » Explee moved the campaign from review to **discovery**
  (new lead search with the new role; the old CEO list is no longer the one waiting). The search may stall while the
  search balance is negative. France spec uses the same persona.
- 17 Dec ~11:15 (owner: "feu vert pour la France", don't worry about the Explee balance): **campaign 646251 "NIS2
  France - responsables conformité et qualité, PME 50-500 secteurs NIS2" created** (New campaign, geography France
  only) and filled through `explee-campaign-patch`: offer/problem built on the 15 Dec vote, persona = conformité /
  qualité / QHSE / certifications / GRC / DPO (RSSI fallback, no DG, no IT), 50–500 employees, annex I/II criteria,
  no public bodies/banks/competitors, email 1 P2 « Le Parlement vient d'adopter la loi NIS2 : plus de 18 000
  entreprises françaises sont concernées. », P4 « Est-ce vous qui portez ce sujet chez {entreprise} ? », one
  follow-up on the decrees + clients/tenders asking for proof. Auto-filled example clients (VusionGroup, Econocom:
  large groups) removed. State: "Finding leads"; sending waits for the list approval. **Approve on 5 Jan** (scheduled
  check 5 Jan 09:13), FR ~$10/day, BE ~$5/day.

### 19 Dec 2026 — holiday check (scheduled task), read with explee-read (gate re-disarmed)

| Campaign | State | Sent | Replies | Hot | Spend | Pool used |
| --- | --- | --- | --- | --- | --- | --- |
| LU 576232 | listening, user_pause (since 17 Dec) | 1,256 | 7 | 1 | $50.24 | 920 / 988 |
| BE 576250 | review, pipeline_completed | 0 | 0 | 0 | $0 | 0 |
| FR 646251 | review, pipeline_completed | 0 | 0 | 0 | $0 | 0 |

Project 80950 all time: 5,016 emails, 39 replies, 12 auto-replies, 2 hot leads, $200.64. Nothing is sending:
LU is paused, BE and FR wait for list approval in "review" — so nothing to pause for the holidays. Route note:
a campaign is read at `/public/api/v1/autogtm/campaigns/{id}`; `projects/80950/campaigns/{id}` is a 404.
