# Insta Finder AI — growth strategy (owner, 30 Dec 2026)

Goal: make Insta Finder AI a profitable product inside LinkFinder AI (same domain, same account, same credits),
and use it to speed up the growth of the whole business.

## Where we start (GSC 2–29 Dec 2026)
- 804 clicks / 28 days on Instagram pages; **699 on `/instagram-profile-url-finder` alone** (position 12.2,
  8,368 impressions). Peak was 2,338/month in June 2026 at position 8.5.
- Visitors → signups ≈ 3.75% (PostHog, 180 days). Paid: unknown until now (no Insta product before 30 Dec).
- At today's traffic: ~100–300 $ MRR at steady state. Target: 2,500+ clicks/month → 550–1,800 $ MRR.

## The plan, in order
1. **Sell it** (done 30 Dec): own Dodo products (9), checkout on in the Insta app, n8n "upgrade dodo" grants
   credits (published, version e2d8e77d). First real purchase to test.
2. **One account, two tools** (done 30 Dec): LinkedIn / Instagram switch in the header of `/app`,
   `/insta-finder` and `/insta-exports`; same token, no new signup. Event `product_switch_clicked`.
3. **Cluster** (wave 1: 29 Dec, wave 2: 30 Dec, 18 generated + 11 hand-made pages): every Instagram query family
   we get impressions on has a page; all signups `?intent=insta`; every page links to the Insta home, the profile
   finder and 6 rotating cluster pages; the 11 hand-made pages carry a 22-link block. Next waves only from new
   GSC queries (re-pull every 2 weeks), never pages nobody searches for.
4. **Push the page that already has the traffic**: `/instagram-profile-url-finder` from 12 to top 5 roughly
   doubles Instagram clicks. Backlinks first (below), then the "get their email too" hand-off in its result.
5. **Backlinks** (`docs/link-targets.md`, Instagram section): every Instagram-topic partner (social media,
   influencer, creator, e-commerce, local business) links to an Instagram page; other partners keep the LinkedIn
   priority pages. Order of Instagram targets: profile finder → email finder → export followers.
6. **Cross-sell**: LinkFinder users see the Instagram switch; Insta users see LinkedIn. Measure switches and
   paid conversions per product (Dodo `metadata_product`, PostHog `product`).

## Check dates
- 13 Jan 2027: GSC clicks per Instagram page vs the 804 baseline; indexation of wave 2; first Insta payments.
- 30 Jan 2027: signups → paid for Insta signups. If ≥1% pay, more pages + more Instagram backlinks; if not, fix
  the offer before adding traffic.
