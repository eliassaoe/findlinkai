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
   key regenerated each run; bump `version` to update). Next: Glama connector listing, awesome-mcp-servers PR #19252.
2. Claude connectors directory + ChatGPT apps directory (OAuth/review needed; check eligibility first).
3. Audit 30 buying prompts across ChatGPT / Perplexity / Claude / AI Overviews (unbiased: logged-out or a tracker;
   the owner's ChatGPT has memory of LinkFinder, so it is not a clean test).
4. Three evidence-based comparisons (Derrick, Clay, Wiza) with real tests, prices, limits.
5. 10 creators/consultants demoing LinkFinder inside Claude/ChatGPT (affiliate program).
Measure: PostHog `acquisition_source`, `mcp_client`, first successful call, first payment + "how did you hear about us".
