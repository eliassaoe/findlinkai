"""Point every hand-made Instagram page at Insta Finder AI (owner, 29 Dec 2026:
"improve the existing Insta pages to really redirect toward Insta AI, that's our
first way to monetize it").

Idempotent: the block lives between <!-- insta-promo --> markers and is replaced
on every run. Pages built by seo_2026_11/build.py are skipped (their generator,
pages_e_instagram.py, already links to /insta-finder-ai).

What it does on each page:
  * a strip under the page header: "Insta Finder AI: emails, phones, follower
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
BLOCK = START + """
<style>.lfip{background:#faf5ff;border-bottom:1px solid #e9d5ff;font-family:Inter,system-ui,sans-serif}.lfip__in{max-width:1100px;margin:0 auto;padding:.65rem 1.25rem;display:flex;align-items:center;gap:.75rem;flex-wrap:wrap;font-size:.9rem;color:#4b5563}.lfip__i{width:30px;height:30px;border-radius:7px;background:#8134af;color:#fff;display:inline-flex;align-items:center;justify-content:center;flex:none}.lfip b{color:#6a2a91}.lfip__go{margin-left:auto;display:flex;gap:.5rem;flex-wrap:wrap}.lfip__go a{font-weight:600;font-size:.85rem;padding:.45rem .8rem;border-radius:7px;text-decoration:none}.lfip__a{background:#8134af;color:#fff!important}.lfip__b{color:#8134af!important;border:1px solid #e9d5ff;background:#fff}</style>
<div class="lfip"><div class="lfip__in"><span class="lfip__i"><i class="fas fa-search"></i></span><span><b>Insta Finder AI</b> finds the email and phone behind Instagram accounts and exports followers, likers and commenters. No Instagram login.</span><span class="lfip__go"><a class="lfip__a" href="/sign-up?intent=insta" onclick="try{posthog.capture('insta_promo_clicked',{page:location.pathname,cta:'signup'})}catch(e){}">Start free</a><a class="lfip__b" href="/insta-finder-ai" onclick="try{posthog.capture('insta_promo_clicked',{page:location.pathname,cta:'home'})}catch(e){}">See all tools</a></span></div></div>
<script>try{localStorage.setItem('lf_intent','insta');}catch(e){}</script>
""" + END


def fix(s):
    s = re.sub(r"\n?" + re.escape(START) + r".*?" + re.escape(END) + r"\n?", "", s, flags=re.S)
    # every sign-up link lands in Insta Finder AI
    s = re.sub(r'((?:https://linkfinderai\.com)?/sign-up)(\?intent=[a-z_]+)?(?=["\'#&])', r'\1?intent=insta', s)
    m = re.search(r"</header>", s) or re.search(r"<body[^>]*>", s)
    if not m:
        raise SystemExit("no <body>")
    return s[:m.end()] + "\n" + BLOCK + "\n" + s[m.end():]


def main():
    check = "--check" in sys.argv
    for rel in PAGES:
        path = os.path.join(ROOT, rel)
        s = open(path, encoding="utf-8").read()
        if "seo_2026_11/build.py" in s:
            print("skip (generated)", rel)
            continue
        out = fix(s)
        if out != s:
            print(("would update " if check else "updated ") + rel)
            if not check:
                open(path, "w", encoding="utf-8").write(out)


if __name__ == "__main__":
    main()
