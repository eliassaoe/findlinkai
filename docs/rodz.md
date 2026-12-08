# Rodz — intent signals for our outbound (read 1 Dec 2026, nothing launched yet)

Owner had the onboarding call with Peter Cools (Rodz) on 1 Dec 2026. Account: app.rodz.io, logged in as
support@linkfinderai.com, company "Linkfinderai", **600 starter credits**, 1 member. Nothing created or spent yet.
Owner: "analyse l'outil, comprends-le bien, et après on passera à l'action".

## What it is
Rodz produces its own intent data (LinkedIn activity, hiring, funding, tenders, company registrations…), no LinkedIn
account or cookie needed on our side. You create **signals**; each signal turns matching events into **leads**
(person and/or company), billed per lead, delivered to a sheet, webhook, CRM or sending tool.

## Price
- Credits: 500 = €50 (€0.10) … 51,000 = €4,000 (€0.078). Never expire. Agencies get +20% credits on every purchase.
- Per lead: 0.5 to 12 credits depending on the signal; + email 0.5 (only when found); + phone 5 (only when found).
- Default daily cap 100 leads per signal (we set `dailyLeadLimit`). Leads outside the filters are not billed.
- Bring your own enrichment keys (ContactOut, Findymail, Prospeo, Wiza, Zeliq, Enrow…): emails found with our key are free.

## The signal Peter says works best: "Connexions de l'équipe commerciale concurrente" (5 credits/lead)
People who connect on LinkedIn with a competitor's sales team = people that competitor is prospecting right now.
- Input: up to 100 competitor LinkedIn **company** pages, and/or up to 500 profile URLs of specific reps (profiles start faster).
- Choose which roles to watch at the competitor: SDR / BDR / AE / sales engineer (→ their prospects), CSM / account manager / support (→ their customers), leadership.
- Filters on the lead: company size, job titles (persona picker + free titles), location, industry, exclusions.
- New connections first, then the existing network is backfilled gradually within the daily cap.
- Lead carries `tracked_company` (which competitor) and `tracked_contact` (which rep they connected to): usable as a hook in the email.
- 600 credits ≈ 110 leads with email at 5.5 credits each.

Related competitor signals: competitor customer-service connections (5, finds their customers), competitor post reactions (2),
"clients des concurrents" by tool used (4), tool adoption / tool abandonment (12), company-page followers (0.5).
Other families: social engagement (post reactions 0.5, keyword mentions 1.5, event attendees 1, warm intros 3→5),
hiring (job offers 2, new decision-makers 2, departures 1), company (new French registrations 5, public tenders 7,
Google Maps new openings 1/5, headcount growth 2), funding & M&A (2–4).

## Agencies (our use: one space per client we prospect for)
- Agency mode = one Rodz account, **one space per client** (own signals, filters, caps, integrations; credits separate or shared).
  Not active on our account yet: ask support@rodz.io / Peter to turn on agency mode.
- White label possible (client never sees Rodz); resell 2x–10x.
- Commission: 20% of what a referred client pays Rodz, for 12 months; a client space funded with its own credits counts.

## Plugging it in
- Integrations in the app: HubSpot, Attio, Pipedrive, Salesforce, lemlist, LaGrowthMachine, Emelia, **Instantly**, Smartlead,
  Gong, Slack, Google Sheets, webhook. No Explee connector: use Google Sheets or webhook, then import.
- REST API `https://api.rodz.io/api/v1`, key `USR_…` (Integrations → API; store as a secret, never in git), 9,000 req/min.
  `POST /signals/competitor-connections`, `GET /signals/{id}/leads` (poll without webhook), `GET /account/credits`.
- MCP server `https://api.rodz.io/mcp` (Claude: Settings → Connectors → custom connector, OAuth with the Rodz login).
  Reading signals, leads and balance is free; paid actions cost the same as the API.
- Docs: https://www.rodz.io/en/docs/quickstart/

## Open questions before spending
- Which campaign gets the first test (Le P'tit Logiciel, the agency appointment campaigns, LinkFinder AI)? and its competitors.
- Agency mode on? one space per client.
- Success criteria: reply rate of Rodz leads vs our usual Explee leads on the same offer.


## Le P'tit Logiciel (Samuel, Explee 39965) — picking the signal (1 Dec 2026)
Offer: custom software that replaces Excel files that don't talk to each other, starting with one process.
Explee so far: 42,979 emails, 0.8% reply, 22 hot leads, $78 per hot lead, ICP nearly exhausted; replies mostly
"on a déjà un ERP" / not interested / out of office. So the lever is **timing**: reach a company when the Excel pain is visible.

Ranking (for this offer):
1. **Job offers that mention Excel** (2 credits/company, +1 per persona found, +0.5 email): ADV / planning / quoting jobs
   whose description asks for Excel = the process runs on spreadsheets and they are adding a person to carry it.
   Free preview, 1 Dec: France, 11-500 employees, Manufacturing, last 30 days, title contains planificateur / ordonnanceur /
   deviseur / chiffreur / ADV / administration des ventes / gestionnaire de production / responsable de production,
   description contains "Excel" → **92 companies, 122 offers** (~3 a day). Examples: Quipment (Assistant ADV), Boréal,
   Laboratoires FILLMED (Responsable ADV Export), Lemarié Pâtissier, HYPROMAT. Some non-industrial ones slip in
   (CFL cargo, Lunii): tick "Secteurs exacts uniquement" / exclude unknown sector before activating.
   Saved as a **draft** "Le P'tit Logiciel - offres ADV/planif avec Excel (test)" (stage/alternance excluded). Not active, 0 credits spent.
   The email hook writes itself: "vous recrutez un(e) [poste] qui passera ses journées sur Excel…".
2. **New decision-makers** (2 credits): new directeur industriel / des opérations / DAF in industrial SMEs, in their first
   months, while they review tools.
3. **Headcount growth / service growth** (2 credits): a company growing 20%+ outgrows its spreadsheets.
4. **Competitor sales-team connections** (5 credits): needs the competitors from Samuel (production-management / small-ERP
   vendors, custom-dev shops). Catches companies already shopping for a tool, but more expensive and they may be
   comparing ERPs (the exact objection we hear).
Not for this offer: funding (industrial SMEs rarely raise), tenders, Google Maps.

Preview note: the "Aperçu des résultats" is free but rate-limited (429 after a burst of edits); wait a minute and retry.

**1 Dec 12:20 — signal ACTIVE** (owner: "active le signal et lance la campagne sur Explee"). Job Offers #1 "Le P'tit Logiciel -
offres ADV/planif avec Excel (test)": 30 companies/day cap, 30-day backfill, exact sectors only (unknown sector excluded),
contact = "probable manager du recrutement" then CEO (best-ranked only), email found by Rodz (0.5), only companies where a
contact is found are delivered and billed (~3.5 credits/lead → 600 credits ≈ 170 leads).
Route to Explee: no connector. Explee project 39965 → New campaign → "Import leads" takes a CSV (email, first name,
last name, company domain, job title; max 30,000). So: export the leads from Rodz Prospects → CSV → import as a new
campaign whose campaign-level instructions say the list is companies recruiting ADV/planning/quoting people who will work in Excel.
Explee balance was -$18 on 1 Dec (owner tops up).

## 8 Dec 2026 — first Rodz leads sent (owner: same campaign as Le P'tit Logiciel)
- Signal "Job Offers #1 Le P'tit Logiciel - offres ADV/planif avec Excel (test)": 47 leads so far, 42 with an email
  (453 credits left of 600).
- Owner: send from Instantly with the same campaign, or from Explee if the ISB mailboxes are awkward. The only
  Instantly mailboxes are ISB's (domain redirects to isbecologis.fr), so they went to **Explee**: campaign
  **583033** "Rodz - recrutements ADV/planif sur Excel (offres d'emploi)" in project 39965, imported through the edge
  function `lpl-rodz-campaign` (action `explee_import`) with the first-email and follow-up instructions of the active
  campaign 278496, copied as they were. Import: 42 submitted, 39 imported, 3 already in the project. Imported campaigns
  start Active.
- Mixed personas in this batch (HR, talent, e-commerce, logistics; CFL cargo and Lunii are off-ICP): sent as asked.
  For the next ones, tighten the signal's contact roles to dirigeant / ADV / production.
- Read the reply rate against 278496 (0.5%) after ~2 weeks.
