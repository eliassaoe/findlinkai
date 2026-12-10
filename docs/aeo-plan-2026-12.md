# AEO / AI-assistant distribution plan (started 9 Dec 2026, owner: "go go go", with ChatGPT)

## Why
US Google demand for our #1 queries is shrinking while we keep position 1–2 (e.g. "find linkedin profile by email"
178 → 64 US impressions/month, Jul → Nov; LLM-rewritten queries now appear in GSC). See `docs/gsc-seo-2026-10.md`,
section "Is x3–4 qualified traffic in 12 months realistic?".

## Baseline (Semrush AI Visibility via RankerFox, 8 Dec 2026)
| Domain | AI visibility | Mentions / month | ChatGPT share |
| --- | --- | --- | --- |
| linkfinderai.com | 14/100 | 16 (81% Google AI Overview, **0 in ChatGPT**) | 0 |
| wiza.co | 15/100 | 342 | 25% (87) |
Our only performing topic: "Instagram user search". The RankerFox Semrush session shows the overview only; Prompt
Research, Source Opportunities and Prompt Tracking need Semrush One (paywalled there).

## 90-day plan (ranked by expected payers per hour, ChatGPT + me)
1. **MCP directories** — DONE 9 Dec 23:56: official MCP Registry `com.linkfinderai/linkfinder-ai`
   (`mcp-server/server.json`, workflow `publish-mcp-registry.yml`, HTTP domain proof at `/.well-known/mcp-registry-auth`,
   key regenerated each run; bump `version` to update). **Glama picked it up within minutes**: glama.ai/mcp/connectors/com.linkfinderai/linkfinder-ai.
   awesome-mcp-servers PR #19252: the maintainer wants a Glama *server* score badge (needs a Glama account signed in with
   the owner's GitHub + a Dockerfile) or a link from our site; the PR text can only be edited from the owner's GitHub session.
2. Claude connectors directory + ChatGPT apps directory (OAuth/review needed; check eligibility first).
3. Audit 30 buying prompts across ChatGPT / Perplexity / Claude / AI Overviews (unbiased: logged-out or a tracker;
   the owner's ChatGPT has memory of LinkFinder, so it is not a clean test).
4. Three evidence-based comparisons (Derrick, Clay, Wiza) with real tests, prices, limits.
5. 10 creators/consultants demoing LinkFinder inside Claude/ChatGPT (affiliate program).
Measure: PostHog `acquisition_source`, `mcp_client`, first successful call, first payment + "how did you hear about us".

## Notes
- MentionAgent's "AI Visibility (beta)" tab (mentionagent.ai/dashboard/#ai-visibility) stayed on its loading skeleton
  on 10 Dec 00:05 (hidden in the sidebar, loads nothing). Re-try later.
- Derrick publishes Markdown twins of its pages for LLMs (derrick-app.com/pricing.md, /tools/*-pricing.md). Copy idea:
  `llms.txt` + `.md` versions of the money pages and pricing.
- Clay pricing (clay.com/pricing, read 9 Dec): Free 100 data credits + 500 actions/mo (no phone); Flex $50/500 credits;
  Launch $167/mo monthly (2.5K credits); Growth $446/mo (6K credits); data credits from $0.05 each.
- Head-to-head test (comparisons, step 4) needs: the owner's Derrick session (app.derrick-app.com asks to log in) and his
  go to open free Wiza and Clay accounts. Same 30 LinkedIn URLs through each tool, every found email verified with
  BounceVerify, publish aggregates only (found rate, deliverable rate, cost per deliverable email), no personal data.

## 10 Dec 00:30 — AI-cited roundups to target (ChatGPT: "switch 80% of MentionAgent to these")
Found with web search on 6 buyer prompts (what search-grounded assistants read). LinkFinder AI is in none of them.
Ask for **inclusion as an entry** (free test credits, accurate pricing, screenshots), not just a link.
- Independent / editorial (best odds): popupsmart.com/blog/linkedin-email-extractor · theguidex.com/resources/best-email-finder-tools-for-linkedin ·
  cleverly.co/blog/linkedin-email-finder · emailanalytics.com/linkedin-email-finders · lilachbullock.com/wiza-alternatives ·
  syncgtm.com/blog/wiza-alternatives · addtocrm.com/alternatives/wiza · moderninbound.com/blog/best-wiza-alternatives ·
  withorbital.com/data/wiza-alternatives · spotsaas.com/list/wiza-free-alternative (already talking, $100 offered) ·
  instantly.ai/blog/email-to-linkedin-lookup-6-tools-ranked-by-match-rate-cost-and-agency-features (6 tools ranked: fits /linkedin-search-by-email) ·
  pipedrive.com/en/blog/look-up-email · woodpecker.co/blog/derrick-app
- Vendor roundups (swap only): pipeline.zoominfo.com (linkedin-email-finder, wiza-alternatives), snov.io (3 posts), phantombuster.com
  (linkedin email finder tools), salesforge.ai, mailshake.com, cognism.com, apollo.io/insights/wiza-alternatives,
  saleshandy.com/blog/wiza-alternatives (we already traded a link with Saleshandy), warmly.ai, overloop.com, cufinder.io, prospeo.io.
- Directories LLMs cite on "X alternatives": Capterra / GetApp (Wiza alternatives pages in 10 countries), SoftwareSuggest,
  softwares.com, peerpush.com, Slashdot "email extractors for LinkedIn", G2 (reverse email lookup category).
- Bulk name/company → LinkedIn URL: the results are **all Apify actors**. Idea: publish a LinkFinder AI actor on the Apify
  store (rides that ranking and the Apify audience; console.apify.com already sends us ~100 people).

## 10 Dec ~10:10 — MentionAgent retargeted (ChatGPT step 2)
Before: the queue mixed off-topic posts (podcast lists, real-estate leads, Fivetran alternatives, Zendesk MX, investor guides).
Change applied via Campaign settings → plain-English box: prioritise roundups/comparison tables where LinkFinder AI can be an
**entry** (LinkedIn email finders, email finder tools, LinkedIn email extractors, reverse email lookup / email→LinkedIn, B2B data
enrichment, alternatives to Wiza, Kaspr, Lusha, Apollo, ContactOut, Hunter, RocketReach, Derrick, Clay, PhantomBuster); emails ask
to be included as an entry, not only for a link; 109 off-topic search terms retired. Drafts already queued keep the old wording.
Note: a roundup entry links the homepage with the brand as anchor (MentionAgent's rule); in-article mentions keep
/linkedin-search-by-email + the 4 "More pages". Re-check the queue's topics on ~13 Dec.
