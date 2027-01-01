# Landing destinations: every tool page lands its signups on its own tool (1 Jan 2027)

Owner, 1 Jan 2027: "la personne qui s'inscrit tombe sur son use case à elle … ça fait automatiquement
l'onboarding". More features make the app harder to find your way in, so each page decides where its
visitor lands.

## How it works
- `js/lf-attribution.js` (loaded on every page) holds one map: page slug → tool URL, e.g.
  `export-instagram-likes` → `/insta-exports?tool=likers`, `sales-navigator-scraper` → `/lead-search?src=sn`.
  On a mapped page it stores `lf_dest` (2 h) and, for a signed-out visitor with no intent yet,
  `lf_intent=dest`. Signed-in visitors: the page's `/sign-up` links are rewritten to the tool itself.
- `app.html`, right after signup: intents `dest`, `insta` and `leads` call `window.lfTakeDest()` and
  open that URL (event `onboarding_route_picked` with `route: 'dest'`). Without one, the old routing runs.
- Tools read their deep links:
  - `/lead-search?src=sn|li|ai&q=…` or `lf_lead_prefill {q, src, from}` opens the right source card with
    the link or sentence filled (`export_prefill_used`).
  - `/insta-exports?tool=followers|following|likers|commenters|hashtag|keyword&q=…` or `lf_ig_prefill`
    (`insta_deeplink_opened`); `/insta-finder?tool=email|phone|profile|name|by_phone` forwards export
    tools to `/insta-exports`.
- Adding a page: add its slug to the map in `js/lf-attribution.js`. Only `/insta-exports`, `/insta-finder`
  and `/lead-search` are accepted destinations.

## Live previews on the Export Leads tool pages
`lead-search` action `preview_auto {input, page}`: a Sales Navigator link shows 10 real profiles
(`snpreview`, step 1 only, ~$0.13), a LinkedIn search link or a sentence 5 (`preview`). No emails,
no account, nothing billed. Caps (owner, 1 Jan 2027: at most ~$2 a day): 1 tool-page preview per visitor
a day, 10 Sales Navigator previews a day (~$1.30), 5 sentence / LinkedIn-link previews a day (~$0.75);
the older caps still apply (2 per IP a day with /liste-gratuite, 60 anonymous runs a day). Events: `tool_page_preview_started`,
`tool_page_preview_shown`, `tool_page_preview_limited`, `tool_page_signup_clicked`.
