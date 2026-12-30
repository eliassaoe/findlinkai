# InstaFinder AI quality audit — 30 Dec 2026

Owner ask: test 50+ accounts, be strict, aim for an 80% find rate on email, phone and profile data.
Everything ran through the **production API** (`api.linkfinderai.com`) with the owner's key, cache cleared first.
No email or phone is written here (public repo): only handles and found / not found. Raw results stay in `work/` (git-ignored).

## The set (50 accounts)

34 businesses found with our own keyword search (what customers export): dentists Miami (6), real-estate agents
Dubai (5), skincare brands (5), fitness coaches (6), NY bakeries (3), wedding photographers (4), Toronto hair salons (5).
16 brands and creators: glossier, gymshark, allbirds, huel, oatly, mejuri, sezane, rhode, pinchofyum, plantyou,
halfbakedharvest, minimalistbaker, garyvee, hormozi, nourishmovelove, simonsinek.

## Results

| | Baseline (v6) | After fixes (v7) |
| --- | --- | --- |
| Email, all 50 | 40/50 (80%) | **41/50 (82%)** |
| Email, businesses | 27/34 | 27/34 (79%) |
| Email, brands + creators | 13/16 | **14/16 (88%)** |
| Phone, all 50 | 32/50 (64%), 3 without country code, 1 impossible number | **32/50 (64%), all 32 in +international format, all valid lengths** |
| Phone, businesses | 28/34 | **28/34 (82%)** |
| Phone, brands + creators | 4/16 | 4/16 (25%) |
| Profile data | 48/50 (the 2 misses were wrong handles in my set) | **50/50** |
| Wrong email or phone returned | 0 seen | 0 seen |
| Time per email lookup | ~15 s | ~5–15 s |

**Every miss was checked**: the business email misses (littlestarsdentistry, tuleikowed, nybakery_official,
lorangebleuefrance, mayahairsalon.toronto, beautybrand.skincare, diana_shablistaya) publish no email anywhere —
contact forms only, no website, or a Telegram/YouTube link (checked by hand on their sites 30 Dec). The phone misses
are brands and creators that publish no phone (glossier, sezane, rhode, pinchofyum, plantyou, halfbakedharvest…).
On this set we return everything that is publicly there. **80% on phone overall is not reachable from public data**
for brands and creators; for businesses (the customers' real lists) it is 82%.

## Other providers tested on the same 50
- `data-slayer/instagram-user-info-scraper-cookieless` (588 monthly users): contact button only, 34 emails / 24 phones.
  Found nothing we missed. Not added.
- `vdrmota/contact-info-scraper` on the 39 linked websites: 13 with an email, 20 with a phone, nothing new for email;
  its phones showed what the website pass could add (and how much junk a crawl returns: "2010.188528", tracking ids).

## What changed in `supabase/functions/insta-finder` (v7)
1. **Phones in international format or not at all** (`toE164`, `countryHint`). The country comes only from the
   account's own clues: another +number, the website's domain, a North American city or state in the name/bio. A number
   whose country cannot be told, or whose length is impossible for its country (`NSN` table, NANP rule), is dropped.
   Fixed: 3 numbers without country code, 1 Spanish number that was one digit short (now the right one from the website).
2. **Phone fallback from bio and website** (`phonesIn`, `scanBioAndSite`): `tel:` links, WhatsApp links and
   +numbers, home page then /contact, /contact-us, /contacts. One pass serves email and phone.
3. `phone_source` in the answer (contact_button, bio_or_website, website, website_contact_page, whatsapp_link).
4. Cache version 3, so every account is read again with the new rules.
`tests/insta-quality.test.mjs` pins the real cases of this audit (16 tests).

## Found while testing (not fixed here)
- **Bursts from a web page fail**: 2+ parallel calls from a browser on one key get `Failed to fetch` (no readable
  answer), even the first one; one call at a time works. Likely the CORS preflight or a Cloudflare rule answering
  without CORS headers. Server-side callers (scripts, Zapier, n8n) do not preflight and were not tested from here.
  Check from a server before telling a customer to run parallel calls.
- Keyword search results arrive only when polled (`finalize` runs on `status`): a run can look "processing" for
  minutes after Apify finished. Fine for the API (you poll anyway); worth a cron if the app ever shows stale runs.
- `instagram_profile_to_instagram_info` (n8n) returns Apify's raw array; for a non-existent handle it answers
  `error: not_found` inside a 200. Documented behaviour, n8n not touched (owner rule).

Test credits used and given back: balance restored to 80.05.

---

# Export audit — 30 Dec 2026 (afternoon)

Every export type through the production API, then fixed and re-run (edge function **v8**).

| Export | Asked | Before | After v8 | Notes |
| --- | --- | --- | --- | --- |
| Followers, small account (figarosalon, ~1.1k) | 100 / 1,000 | 100 / **1,000** | same | 48 of 48 accounts in Apify's official follower scraper are in our list: the followers are real |
| Followers, huge account (nike) | 300 | 44, no explanation | 44 + `note` | **Instagram limit**, not ours: 4 other providers (apify official, datadoping, instagram-data-api, ours with cache bypass) all stop at 44–46; one says "Instagram shows only part of this account's list" |
| Following (wearegroupx) | 100 | 100 | same | |
| Likers (pinchofyum post) | 200 | 100 | capped at 100 + `note` | Provider claims 1,000; returned exactly 100 per post on 3 posts. Max set to 100; pages and docs corrected |
| Commenters (post with 106 comments) | 200 | 70 | **72** (replies included) + `note` | Every distinct commenter. The provider returns no full name: pages no longer promise one |
| Hashtag (#veganbakery) | 100 | **74** | **100** | We capped the provider at 100 posts, then removed duplicate owners. Now 2× posts are asked |
| Keyword ("dentist miami") | 30 | 30 in ~3 min | same | Slow but complete |
| Private account (alexhormozi) | 25 | 0, "success", silent | 0 + "This account is private…" | Nothing charged either way |
| Wrong input (profile URL for likers) | — | refused, 0 charged | same | |

Credits were right in every case: the maximum is held, only returned rows are charged, the rest comes back.
No duplicate usernames in any export; username and id on 100% of rows.

**Apify accounts**: the Apify connector here is a *free* account (`TwnF…`, $5/month, 5 leads per run on some
actors). Production runs on another account (`Wme6…`, paid tier: $0.00065 per follower row vs $0.00085 free).
Test runs made through the connector can hit free-plan caps (700 followers, "daily limit reached"); production does not.
