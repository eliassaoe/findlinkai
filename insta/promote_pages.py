"""Point every hand-made Instagram page at InstaFinder AI (owner, 29 Dec 2026:
"improve the existing Insta pages to really redirect toward Insta AI, that's our
first way to monetize it").

Idempotent: the block lives between <!-- insta-promo --> markers and is replaced
on every run. Pages built by seo_2026_11/build.py are skipped (their generator,
pages_e_instagram.py, already links to /insta-finder-ai).

What it does on each page:
  * a strip under the page header: "InstaFinder AI: emails, phones, follower
    exports" with a Start free button (sign-up?intent=insta) and a link to the
    Insta home;
  * every sign-up link on the page gets intent=insta, so the signup lands in
    /insta-finder (app.html routes lf_intent=insta there);
  * localStorage lf_intent=insta, the same as the widget sets.

Run: python3 insta/promote_pages.py   (--check to list what would change)
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = [
    "clusters/instagram.html",
    "best-instagram-scrapers.html", "best-instagram-api-for-automations.html",
    "bulk-instagram-profile-url-finder.html", "instagram-api-python.html",
    "instagram-email-finder.html", "instagram-profile-scraper.html",
    "instagram-profile-url-finder-api.html", "instagram-profile-url-finder-google-sheets.html",
    "instagram-profile-url-finder.html", "instagram-scraper-api.html",
]
START, END = "<!-- insta-promo -->", "<!-- /insta-promo -->"
LSTART, LEND = "<!-- insta-links -->", "<!-- /insta-links -->"
# Keyword anchors to every page of the cluster (30 Dec 2026: push the cluster up with internal links).
LINKS = [
    ("instagram-finder", "Instagram finder"), ("instagram-scraper", "Instagram scraper"),
    ("instagram-keyword-search", "Instagram keyword search"), ("find-instagram-by-phone-number", "Find Instagram by phone number"),
    ("instagram-profile-url-finder", "Instagram profile finder"), ("instagram-email-finder", "Instagram email finder"),
    ("instagram-email-scraper", "Instagram email scraper"), ("instagram-phone-number-finder", "Instagram phone number finder"),
    ("instagram-username-search", "Instagram username search"), ("instagram-account-details-by-url", "Instagram account details by URL"),
    ("instagram-id-finder", "Instagram ID finder"), ("instagram-profile-analyzer", "Instagram profile analyzer"),
    ("linkedin-to-instagram", "Find Instagram from LinkedIn"), ("export-instagram-followers", "Export Instagram followers"),
    ("export-instagram-following", "Export Instagram following"), ("export-instagram-likes", "Export Instagram likes"),
    ("instagram-comment-exporter", "Instagram comment exporter"), ("instagram-hashtag-scraper", "Instagram hashtag scraper"),
    ("instagram-follower-scraper", "Instagram follower scraper"), ("instagram-lead-generation", "Instagram lead generation"),
    ("how-to-find-someones-email-on-instagram", "How to find someone's email on Instagram"),
    ("best-instagram-email-finders", "Best Instagram email finders"), ("best-instagram-follower-export-tools", "Best follower export tools"),
    ("best-instagram-scrapers", "Best Instagram scrapers"), ("phantombuster-instagram-alternative", "PhantomBuster Instagram alternative"),
    ("instagram-scraper-api", "Instagram scraper API"),
    ("bulk-instagram-email-finder", "Bulk Instagram email finder"), ("bulk-instagram-phone-number-finder", "Bulk Instagram phone finder"),
    ("bulk-instagram-profile-scraper", "Bulk Instagram profile scraper"), ("igleads-alternative", "IGLeads alternative"),
    ("inflact-alternative", "Inflact alternative"), ("apify-instagram-scraper-alternative", "Apify Instagram scraper alternative"),
    ("mailerfind-alternative", "MailerFind alternative"),
    ("instagram-influencer-search", "Instagram influencer search"), ("find-micro-influencers", "Find micro influencers"),
    ("influencer-email-list", "Influencer email list"), ("modash-alternative", "Modash alternative"),
    ("instagram-reel-scraper", "Instagram reel scraper"),
]

# 1 Jan 2027 (docs/instagram-monetization-plan-2027-01.md): the buyer pages on page 2 of Google get the tools and the
# prices at the top, so a visitor from Apify / PhantomBuster sees what to run and what 1,000 rows cost.
BSTART, BEND = "<!-- insta-buyer -->", "<!-- /insta-buyer -->"
PRO = 99 / 20000  # $ per credit on the Professional plan
JOBS = [  # (label, deep link tool, credits per row, what comes back)
    ("Find influencers by niche", "influencers", 15, "followers, engagement rate, quality, public email"),
    ("Export followers or following", "followers", 0.5, "username, name, profile link"),
    ("Export reels of an account", "reels", 2, "views, likes, comments, caption"),
    ("Export post likers", "likers", 1, "up to ~100 per post"),
    ("Export post commenters", "commenters", 3, "username and the comment"),
    ("Accounts behind a hashtag or keyword", "hashtag", 3, "username, name, post"),
    ("Email of an account", "email", 7, "charged only when found"),
]
BUYER = {  # page -> (heading, intro)
    "best-instagram-scrapers.html": ("Run an Instagram scraper now, no setup",
        "Every job below runs in the browser, needs no Instagram login and shows the first rows free before you pay."),
    "best-instagram-api-for-automations.html": ("The same jobs by API",
        "Each job is one call to <code>api.linkfinderai.com</code> with your key (<a href=\"/api-documentation#instagram\">docs</a>), or one click in the app. Same prices."),
    "instagram-email-finder.html": ("Emails of Instagram accounts, one or a whole list",
        "Paste one username or a list, or find influencers with a public email in a niche. Nothing is charged when no email is found."),
}


def buyer_block(rel):
    head, intro = BUYER[rel]
    rows = "".join(
        f'<tr><td><a href="/insta-exports?tool={t}">{lab}</a></td><td>{str(per).rstrip("0").rstrip(".") if isinstance(per, float) else per} / row</td>'
        f'<td>{int(per * 1000):,} credits · ${per * 1000 * PRO:,.2f}</td><td>{out}</td></tr>'
        for lab, t, per, out in JOBS)
    return (BSTART + """
<style>.lfib{font-family:Inter,system-ui,sans-serif;max-width:1100px;margin:1.5rem auto;padding:0 1.25rem}.lfib__c{border:2px solid #e9d5ff;border-radius:14px;padding:1.25rem 1.4rem;background:#fff}.lfib h2{font-size:1.25rem;margin:0 0 .3rem;color:#4a1d6b}.lfib p{margin:.2rem 0 .9rem;color:#4b5563;font-size:.95rem}.lfib table{width:100%;border-collapse:collapse;font-size:.88rem}.lfib th,.lfib td{text-align:left;padding:.5rem .45rem;border-top:1px solid #f3e8ff}.lfib th{color:#6b7280;font-weight:600}.lfib td a{color:#8134af;font-weight:600}.lfib__go{display:flex;gap:.6rem;flex-wrap:wrap;margin-top:1rem}.lfib__go a{font-weight:700;font-size:.9rem;padding:.6rem 1rem;border-radius:9px;text-decoration:none}.lfib__a{background:#8134af;color:#fff!important}.lfib__b{border:1px solid #e9d5ff;color:#8134af!important}.lfib small{display:block;color:#6b7280;margin-top:.7rem}</style>
<section class="lfib"><div class="lfib__c"><h2>""" + head + "</h2><p>" + intro + """</p>
<div style="overflow-x:auto"><table><thead><tr><th>Job</th><th>Price</th><th>1,000 rows</th><th>What you get</th></tr></thead><tbody>""" + rows + """</tbody></table></div>
<div class="lfib__go"><a class="lfib__a" href="/sign-up?intent=insta" onclick="try{posthog.capture('insta_buyer_block_clicked',{page:location.pathname,cta:'signup'})}catch(e){}">Try it: first rows free</a><a class="lfib__b" href="/insta-exports" onclick="try{posthog.capture('insta_buyer_block_clicked',{page:location.pathname,cta:'exports'})}catch(e){}">Open the exports</a></div>
<small>Dollar figures use the Professional plan ($99 a month for 20,000 credits). One-time packs of any size start at $29 for 1,000 credits. Unlike Apify there is no actor to configure, and unlike PhantomBuster nothing uses your Instagram session cookie; you pay per row returned.</small>
</div></section>
""" + BEND)


def links_block(rel):
    me = rel.replace("clusters/", "").replace(".html", "")
    items = "".join(f'<a href="/{s}">{t}</a>' for s, t in LINKS if s != me)
    return (LSTART + """
<style>.lfil{font-family:Inter,system-ui,sans-serif;border-top:1px solid #e9d5ff;background:#faf5ff;padding:1.5rem 1.25rem}.lfil__in{max-width:1100px;margin:0 auto}.lfil h2{font-size:1.05rem;margin:0 0 .75rem;color:#4a1d6b}.lfil__g{display:flex;flex-wrap:wrap;gap:.45rem}.lfil__g a{font-size:.85rem;color:#6a2a91;background:#fff;border:1px solid #e9d5ff;border-radius:999px;padding:.35rem .75rem;text-decoration:none}.lfil__g a:hover{border-color:#8134af}</style>
<nav class="lfil" aria-label="Instagram tools"><div class="lfil__in"><h2>More Instagram tools from InstaFinder AI</h2><div class="lfil__g">""" + items + """<a href="/insta-finder-ai"><b>All tools: InstaFinder AI</b></a></div></div></nav>
""" + LEND)
BLOCK = START + """
<style>.lfip{background:#faf5ff;border-bottom:1px solid #e9d5ff;font-family:Inter,system-ui,sans-serif}.lfip__in{max-width:1100px;margin:0 auto;padding:.65rem 1.25rem;display:flex;align-items:center;gap:.75rem;flex-wrap:wrap;font-size:.9rem;color:#4b5563}.lfip__i{width:30px;height:30px;border-radius:7px;background:#8134af;color:#fff;display:inline-flex;align-items:center;justify-content:center;flex:none}.lfip b{color:#6a2a91}.lfip__go{margin-left:auto;display:flex;gap:.5rem;flex-wrap:wrap}.lfip__go a{font-weight:600;font-size:.85rem;padding:.45rem .8rem;border-radius:7px;text-decoration:none}.lfip__a{background:#8134af;color:#fff!important}.lfip__b{color:#8134af!important;border:1px solid #e9d5ff;background:#fff}</style>
<div class="lfip"><div class="lfip__in"><span class="lfip__i"><i class="fas fa-search"></i></span><span><b>InstaFinder AI</b> finds the email and phone behind Instagram accounts and exports followers, likers and commenters. No Instagram login.</span><span class="lfip__go"><a class="lfip__a" href="/sign-up?intent=insta" onclick="try{posthog.capture('insta_promo_clicked',{page:location.pathname,cta:'signup'})}catch(e){}">Start free</a><a class="lfip__b" href="/insta-finder-ai" onclick="try{posthog.capture('insta_promo_clicked',{page:location.pathname,cta:'home'})}catch(e){}">See all tools</a></span></div></div>
<script>try{localStorage.setItem('lf_intent','insta');}catch(e){}</script>
""" + END


def fix(s, rel=""):
    s = re.sub(r"\n?" + re.escape(START) + r".*?" + re.escape(END) + r"\n?", "", s, flags=re.S)
    s = re.sub(re.escape(LSTART) + r".*?" + re.escape(LEND), "", s, flags=re.S)
    f = s.rfind("<footer")
    if f < 0:
        f = s.rfind("</body>")
    s = s[:f] + links_block(rel) + s[f:]
    # every sign-up link lands in InstaFinder AI
    s = re.sub(r'((?:https://linkfinderai\.com)?/sign-up)(\?intent=[a-z_]+)?(?=["\'#&])', r'\1?intent=insta', s)
    m = re.search(r"</header>", s) or re.search(r"<body[^>]*>", s)
    if not m:
        raise SystemExit("no <body>")
    s = re.sub(r"\n?" + re.escape(BSTART) + r".*?" + re.escape(BEND) + r"\n?", "", s, flags=re.S)
    extra = ("\n" + buyer_block(rel)) if rel in BUYER else ""
    return s[:m.end()] + "\n" + BLOCK + extra + "\n" + s[m.end():]


def main():
    check = "--check" in sys.argv
    for rel in PAGES:
        path = os.path.join(ROOT, rel)
        s = open(path, encoding="utf-8").read()
        if "seo_2026_11/build.py" in s:
            print("skip (generated)", rel)
            continue
        out = fix(s, rel)
        if out != s:
            print(("would update " if check else "updated ") + rel)
            if not check:
                open(path, "w", encoding="utf-8").write(out)


if __name__ == "__main__":
    main()
