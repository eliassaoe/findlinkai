# Directories & integrations — listing log

Monthly scheduled task (10th of each month, approved by the owner 7 Dec 2026 for 2027).
Goal: be listed where buyers of contact data already look. Rules: no new accounts, no passwords,
no payment, no fake reviews; paid listings are flagged, never bought. Newest first.

**Facts to reuse in every listing** (from `mcp-server/server.json` and README — nothing else):
name *LinkFinder AI*; one-liner "Find work emails, phones and LinkedIn profiles; enrich people and
companies from Claude or ChatGPT."; remote endpoint `https://linkfinderai-mcp-production.up.railway.app/mcp`
(Streamable HTTP, `Authorization: Bearer <API key>`, free key at https://linkfinderai.com/api-access);
repo https://github.com/eliassaoe/findlinkai (subfolder `mcp-server`, MIT); official registry name
`com.linkfinderai/linkfinder-ai`; homepage https://linkfinderai.com/integrations; contact support@linkfinderai.com.

| Directory | Type | URL of our listing / status | Date | Next step |
| --- | --- | --- | --- | --- |
| awesome-remote-mcp-servers (punkpeye) | MCP list, GitHub PR | Branch `add-linkfinder-ai` pushed on the fork `eliassaoe/awesome-remote-mcp-servers`, entry in **Sales** (🔑, Glama badge). PR **not opened**: this run's GitHub access does not reach the upstream repo | 10 Dec 2026 | Eliasse: star the upstream repo (required to merge), then open the PR — https://github.com/punkpeye/awesome-remote-mcp-servers/compare/main...eliassaoe:awesome-remote-mcp-servers:add-linkfinder-ai?expand=1 — title "Add LinkFinder AI (Sales) 🤖🤖🤖", body = `docs/directories-pr-awesome-remote.md`. CI checks the endpoint answers `initialize`: our server returns 401 without a key, which may be flagged; if so, answer in the PR |
| mcpservers.org | MCP directory, public form | Not submitted (form needs a browser; none in this run) | 10 Dec 2026 | Eliasse: https://mcpservers.org/submit — Name "LinkFinder AI"; Category **Search** (or Marketing); description = one-liner above; Website https://linkfinderai.com/integrations; Registry name `com.linkfinderai/linkfinder-ai`; tick "supports remote connections"; contact support@linkfinderai.com. Free (review ≤2 weeks). **Paid option $39 — flagged, not bought** |
| Smithery | MCP directory | Not listed; submission at smithery.ai/new takes a public Streamable HTTP URL, sign-in likely needed | 10 Dec 2026 | Eliasse: https://smithery.ai/new with his GitHub login, paste the endpoint above; config = API key header |
| mcp.so | MCP directory, form | Not listed | 10 Dec 2026 | Eliasse: https://mcp.so/submit — repo https://github.com/eliassaoe/findlinkai (or the `mcp-server` folder), name "LinkFinder AI". Free = review queue. **$39 skip-review — flagged, not bought** |
| MCP Market | MCP directory, form | Not listed | 10 Dec 2026 | Eliasse: https://mcpmarket.com/submit — GitHub repo URL. Free queue 4–6 weeks. **$29 "Get Listed Now" — flagged, not bought** |
| PulseMCP | MCP directory | Submissions reported paused since 3 Sep 2026 (secondhand); it imports from the official MCP Registry, where we are | 10 Dec 2026 | Nothing; re-check next month |
| Official MCP Registry | MCP registry | **Listed** `com.linkfinderai/linkfinder-ai` | 9 Dec 2026 | Bump `version` in `mcp-server/server.json` to update |
| Glama (connectors) | MCP directory | **Listed** https://glama.ai/mcp/connectors/com.linkfinderai/linkfinder-ai (auto from the registry) | 9 Dec 2026 | Server score badge needs a Glama account (owner) + Dockerfile |
| awesome-mcp-servers (punkpeye) | MCP list, GitHub PR | PR #19252 open; maintainer wants a Glama *server* badge or a link from our site | 12 Nov 2026 | Owner's GitHub session to edit the PR (see `docs/aeo-plan-2026-12.md`) |
| osint_stuff_tool_collection (cipher387) | OSINT list, GitHub PR | PR #289 open | 12 Nov 2026 | Wait |

Not yet attempted (later months, in order): n8n (node blocked on npm trusted publisher, `integrations/SUBMITTING.md`), Make,
Zapier, Pipedream, Clay, HubSpot marketplace; then There's An AI For That, Futurepedia, SaaSHub, AlternativeTo, G2/Capterra free profiles.

Run limits seen 10 Dec 2026: no browser in the scheduled run (public forms cannot be filled), GitHub API reaches only the
repos attached to the task (upstream PRs cannot be opened; add punkpeye/awesome-remote-mcp-servers and
punkpeye/awesome-mcp-servers to the task to let it open them), and the sandbox cannot reach our Railway MCP endpoint.
