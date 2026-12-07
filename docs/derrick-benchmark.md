# Derrick App benchmark — positioning to copy (owner, 7 Dec 2026)

Owner: LinkFinder AI was built as a direct challenger to Derrick App. Position = **enrich existing lists**: the missing
LinkedIn data (email, phone, URL) in your Google Sheet, CRM or via API. Not a lead-list builder (saturated market).
One-off CSV converts but doesn't retain; Sheets / API / CRM retain. Churn plan = move users from CSV to those.

Read 7 Dec 2026 (derrick-app.com/en, Marketplace listing 3746789989):
- Marketplace: "LinkedIn, Email, Phone Finder & AI — Derrick", 34K+ installs, 4.8/5 (343 ratings), 2 demo videos,
  free plan 100–200 credits every month, paid €9–175.
- Site: "Same engine, four surfaces" (web app, Google Sheets, Claude MCP, API); Zapier/Make/n8n; one sharp line per
  competitor (Kaspr: "No extension to open profile by profile"; Clay: "Pick an action, map a column, run").
- Credits: 1 per LinkedIn profile, 5 per email, 200 per phone; charged only when found; unused credits roll over on paid plans.

Ours (listing 1096371450007): "Linkedin profile URL Finder : LinkFinder AI", 0 reviews, published version does URL only,
API key pasted by hand. The 20-lookup version is ready in `integrations/google-sheets-addon/` (not published).

To do, in order: publish the 20-lookup add-on (owner: Apps Script new version + Marketplace SDK publish) · retitle the
listing "LinkedIn Email, Phone & URL Finder — LinkFinder AI" · one-click connect instead of API key · ask real active
users for a review after a successful lookup (never fake reviews) · tag lookups by source (app/sheets/api/crm) to
measure retention per channel · after each CSV, offer the Sheets add-on inside the result (docs/next-step-routing.md) ·
Sheets tutorials first in the YouTube refill · decide a small monthly free quota and credit rollover (owner).
Plan doc: Claude Doc "LinkFinder AI — plan de croissance 2027", sections "Diviser le désabonnement par 2" and
"Ce qu'on copie de Derrick App".

## Acquisition and retention, read 7 Dec 2026
- Similarweb (Oct 2026): ~44.4k visits/month; US 20%, India 13%, France 9%, UK 6%, Canada 5%. **Organic search 67%**,
  then direct, then organic social (LinkedIn). No paid keywords; only ~4 referring sites (GitHub first).
- Google Sheets Marketplace itself is a channel: 34K+ installs, keyword-first listing title, 2 demo videos.
- **Partner program** (derrick-app.com/fr/partenaires): for LinkedIn creators, agencies, consultants, freelancers;
  20% of the first €500/month a partner brings, 25% from €500 to €2,000, 30% above, **for life**; paid by transfer from
  €50, 60 days after the client pays; no ads on the brand, no coupon sites, no self-referral.
- **Benchmark studies** as content: email finder benchmark (23 tools, 979 contacts, Nov 2026), phone (13 tools, 250
  contacts), 51 sales tools compared — linkable data pages.
- No sponsored YouTubers or newsletters found in a search. Their onboarding / retention emails can only be seen by
  signing up (needs the owner's go to create an account).
- **Do not copy "credits for a review":** the Google Workspace Marketplace program policies forbid "fraudulent or
  incentivized downloads, reviews and ratings" (risk: listing removed). Ask for a review after a successful run, with no
  reward; credits can reward a feedback form, not a rating.

## Inside Derrick (owner's free account, read 7 Dec 2026) — retention mechanics to copy
- **Free plan: 100 credits that renew every month** ("Renews 5 Jan"). Habit, not a one-shot trial.
- **Earn free credits, monthly and recurring** ("One-time actions, credits every month", "+200 / mo available"):
  install the Chrome extension +25/mo, run a first enrichment +25/mo, give 5 stars +50/mo, share on LinkedIn +50/mo,
  review Derrick +50/mo. (Ours: one-time rewards. The "5 stars for credits" part breaks Google Marketplace policy: we
  copy the monthly-recurring idea, not the rating incentive.)
- Home: credits left · lists · LinkedIn connected; three starts: describe with AI, upload a CSV, pick an import.
- **Founder newsletter "Fill Down" by Jonathan Maurin, every two weeks**: "One list-building idea every two weeks".
  Each issue = one concrete workflow in numbered steps tagged with the plan it needs ("4 STEPS · PAID PLANS"), plus a
  new feature ("Push to HeyReach / Instantly, 0 credits per push") and a market note. Promos in the founder's voice
  ("Our CFO is going to kill me": Black Friday, 50% more credits on any paid plan, until Monday).
- Integrations as retention: push lists to HeyReach, Instantly, La Growth Machine, lemlist with no CSV.

Copy for LinkFinder (owner, 7 Dec: "fais comme eux"): monthly-renewing free credits (owner sets the amount) · earn-credits
rail rewards turned into "+X / month" · a biweekly founder newsletter "one enrichment workflow in Sheets/CRM/API" to
confirmed users in paying countries · push to Instantly/HeyReach after an enrichment · the add-on upgrade above.

## Done 7 Dec 2026 (late)
- Sheets add-on v7 + listing "LinkedIn Email, Phone & URL Finder - LinkFinder AI" sent to Google review (add-on README).
- After a list: Sheets first in the bulk panel, one line after a History download (docs/next-step-routing.md).
- Homepage hero, like Derrick's: "or use it in Google Sheets / API / CRM" + a "Use LinkFinder AI in Google Sheets" block
  linking the Marketplace listing (`sheets_addon_clicked` source `home_hero` / `home_sheets_block`).
- PostHog broadcast 26 (draft, `01a252a9-e03a-0000-5935-673eb2812b23`): idle subscribers (no lookup in 30 days,
  32 addresses, 30 known to PostHog) told their credits work inside Google Sheets. Sent 8 Dec 00:03 Paris: 26 sent, 26 delivered, 2 opted out, 2 suppressed. Replies go to support@linkfinderai.com.
