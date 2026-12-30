# Pricing rule for every lookup and export (owner, 30 Dec 2026)

**Every enrichment and export keeps at least a 70% margin on a Professional credit, and 80–90% on a Starter credit.**
A credit is worth $99 / 20,000 = **$0.00495** on Professional and $49 / 5,000 = **$0.0098** on Starter
(the same on InstaFinder and LinkFinder; one wallet). Minimum price in credits = cost per unit ÷ 0.3 ÷ 0.00495 ≈ cost × 673.

Costs are what **production** pays (Apify account `Wme6…`, read from real runs' `pricingInfo` on 30 Dec 2026), not the
Store's free-tier prices. Use the cheapest provider that passes the quality checks; Apify's official actors are fine
when they are better.

| Lookup / export | Provider | Cost to us | Credits | Margin Pro / Starter |
| --- | --- | --- | --- | --- |
| Followers / following | `scraping_solutions` | $0.00065 / account | 0.5 / account | 74% / 87% |
| Post likers (max 100 per post) | `datadoping` likes | $0.0013 / account | 1 / account | 74% / 87% |
| Post commenters | `apify` comment scraper, 2× comments fetched | ≤ $0.0042 / account | **3** / account | ≥ 72% / 86% |
| Hashtag accounts | `apify` hashtag scraper, 2× posts fetched | ≤ $0.0042 / account | **3** / account | ≥ 72% / 86% |
| Keyword accounts | `apify` search scraper (measured $0.097 for 30) | $0.0032 / account | **3** / account | 78% / 89% |
| Email or phone of an account | `memo23` (profile + per contact, capped $0.03) + our bio/site pass | ~$0.010 per found (misses spread) | **7** when found | 71% / 85% |
| Name → Instagram | n8n search + profile check + backup search (5 results) | ~$0.0085 per found | **6** when found | 71% / 86% |
| Profile data (`instagram_profile_to_instagram_info`) | n8n, Apify profile scraper | $0.0021 | 1 (should be **2**) | 58% / 79% — **below the rule; price lives in the n8n main workflow, owner's call** |
| LinkedIn search export (planned) | `harvestapi/linkedin-profile-search` short mode, $0.10 per 25 | $0.004 / lead | 3 / lead | 73% / 86% |
| Sales Navigator export (planned) | `pratikdani` no-cookie scraper | $0.015 / lead | 10 / lead | 70% / 85% |

Before changing a price or a provider: recompute this table from a real production run (`/v2/actor-runs/<id>` →
`usageTotalUsd`, `pricingInfo`), and update the edge function, `insta/build.py` (`CREDIT_COSTS`, API card),
`insta-exports.html` (`KINDS` + card costs), `insta-finder-ai.html` cards, `api-documentation.html`, the
`seo_2026_11/pages_*_instagram.py` copy and `docs/insta-finder.md`.
