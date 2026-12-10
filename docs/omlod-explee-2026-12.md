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
