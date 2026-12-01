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

