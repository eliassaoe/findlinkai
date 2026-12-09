#!/usr/bin/env python3
"""gen_sitemap.py - build sitemap.xml + robots.txt for a plain-HTML site.

DRY-RUN by default (prints what it would write). Pass --write to create the files.
Writes sitemap.xml and robots.txt in the current folder. Review with git diff.
"""
import argparse, os, re, subprocess, sys
from datetime import date
from xml.sax.saxutils import escape

# ---------------- CONFIG ----------------
SITE_URL = "https://linkfinderai.com"   # no trailing slash
ROOT = "."
IGNORE_DIRS = {"node_modules", ".git", "dist", "build", "vendor"}

# Pages to keep OUT of the sitemap and DISALLOW in robots.txt.
# Matched against each page's clean path (no .html). Prefix match.
EXCLUDE = {
    "log-in", "log-in-beta", "sign-up", "sign-up-beta",
    "account", "account-beta", "reset-password", "update-password",
    "confirmation-login", "confirmation-signup", "confirmation-signup-beta",
    "upgrade-confirmation", "redeem-code", "beta-index",
    "end-of-bookmarks-bar", "say-goodbye",
    "app", "app-beta", "app-beta-2", "app_beta",
    "app-linkedin-leads",
}

# Pages kept out of the sitemap but NOT written into robots.txt.
#
# EXCLUDE above does two things at once: drops the page from the sitemap AND
# adds a public "Disallow: /page" line. For a private page that is the wrong
# trade, twice over:
#
#   1. robots.txt is world-readable, so a Disallow line ADVERTISES the path to
#      anyone curious enough to open it.
#   2. Disallow stops the crawler fetching the page at all, so it never sees the
#      <meta name="robots" content="noindex"> inside — and a URL that gets
#      linked from anywhere can still be indexed URL-only.
#
# For "keep this out of Google" the correct combination is: crawlable, carrying
# a noindex meta, absent from the sitemap, linked from nowhere. That is what
# this set does.
#
# NOTE: none of this is access control. A page listed here is still reachable by
# anyone who knows or guesses the URL. Put it behind Cloudflare Access if it
# needs to be genuinely private.
NOINDEX_ONLY = {
    "gtm-console",
    "autogtm-report",     # written by workers/explee-autogtm/report_page.py every run
    "relance",            # hot-lead follow-up cockpit, encrypted; workers/explee-autogtm/relance_page.py
    "100free",            # cold-email landing; bounces to /sign-up?gift=coldemail_1000
    "agency",             # outbound landing, sent by hand to agencies that replied yes
    "lifetime-deal",      # LTD campaign landing, email-only (docs/ltd-campaign.md)
    "free-list",          # US cold-email landing, English /liste-gratuite (docs/black-friday-ltd-2026.md)
    "best-recruitment-sofware-tools",  # typo URL, redirect stub -> /best-recruitment-software-tools
    "redeem",                          # -> /redeem-code (partner link, docs/partner-ltd-codes.md)
    # Redirect stubs. Each one used to compete with the page it now bounces to.
    "skrapp-competitors",              # -> /skrapp-alternative
    "company-url-finder-lp",           # -> /company-url-finder
    "linkedin-url-finder-lp",          # -> /linkedin-url-finder
    "instagram-profile-scraper",       # -> /instagram-profile-url-finder
    "instagram-scraper-api",           # -> /instagram-profile-url-finder
}

# Whole directories to keep out. EXCLUDE above matches on the last path
# segment, so it cannot retire a folder: "workflow" there would drop a page
# called /workflow but not /workflow/anything. The workflow templates are
# redirect stubs now, and a sitemap that still advertises them asks Google to
# keep crawling pages that only bounce.
# "workers" holds source for things that run elsewhere (Cloudflare, GitHub
# Actions). Any HTML in there is a master copy or a template, never a page
# on the site — workers/gtm/ui/index.html is the console's master, published
# to /gtm-console by workers/gtm/ui/build.py.
# The two Google Sheets folders hold the add-on's Apps Script HTML (sidebar,
# settings, help panels). They render inside Sheets, not on the site, and have
# no <title> -- Google was being asked to index bare UI fragments.
# Logged-in app screens that are not in EXCLUDE (they carry no noindex, so the
# automatic check below cannot catch them). Kept out of the sitemap only; Search
# Console showed all three as "Discovered - currently not indexed".
APP_ONLY = {"history", "history-beta", "api-access-beta"}

EXCLUDE_DIRS = {"workflow", "clusters/workflows", "workers", "lp",
                "integrations/google-sheets-addon", "integrations/google-sheets"}
# ----------------------------------------


def iter_html(root):
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if d not in IGNORE_DIRS]
        for f in fn:
            if f.lower().endswith((".html", ".htm")):
                yield os.path.join(dp, f)


def clean_path(rel):
    """File path -> clean URL path (no .html, index.html -> '')."""
    p = rel.replace(os.sep, "/").lstrip("./")
    # Only a file named exactly index.html maps to its folder. Matching on the
    # suffix turned beta-index.html into the URL "/beta-" in the sitemap.
    if p == "index.html" or p.endswith("/index.html"):
        p = p[: -len("index.html")]
    elif p.endswith(".html"):
        p = p[:-5]
    elif p.endswith(".htm"):
        p = p[:-4]
    return p.rstrip("/")


def is_safe(path_part):
    """Skip filenames with stray/invisible characters (bad URLs)."""
    return all(ord(c) < 128 and c not in '\u200b\u200c\u200d' for c in path_part)


def is_excluded(clean):
    """Keep this page out of the sitemap?"""
    if any(clean == d or clean.startswith(d + "/") for d in EXCLUDE_DIRS):
        return True
    base = clean.split("/")[-1] or clean
    if base in NOINDEX_ONLY or base in APP_ONLY:
        return True
    return any(base == e or base.startswith(e + "-") for e in EXCLUDE)


ROBOTS_NOINDEX = re.compile(
    r'<meta[^>]+name=["\']robots["\'][^>]*content=["\'][^"\']*noindex', re.I)
META_REFRESH = re.compile(r'<meta[^>]+http-equiv=["\']refresh["\']', re.I)


def self_excluded(path):
    """A page that says noindex, or is a meta-refresh redirect stub, does not
    belong in the sitemap. Reading the page itself means nobody has to remember
    to add it to NOINDEX_ONLY (/affiliate, /badge and /verify-email were all
    noindex and still submitted)."""
    with open(path, encoding="utf-8", errors="ignore") as fh:
        head = fh.read(20000)
    if ROBOTS_NOINDEX.search(head):
        return "noindex"
    if META_REFRESH.search(head):
        return "redirect"
    return None


def git_lastmod():
    """Last commit date per file, in one git call. File mtimes are useless here:
    on a fresh CI checkout every file has today's date, so every URL claimed to
    have changed every day and Google learns to ignore lastmod. Needs full
    history (fetch-depth: 0); returns {} when git is unavailable."""
    try:
        out = subprocess.run(
            ["git", "log", "--format=@%cs", "--name-only", "--", "*.html", "*.htm"],
            capture_output=True, text=True, check=True, cwd=ROOT).stdout
    except (OSError, subprocess.CalledProcessError):
        return {}
    dates, current = {}, None
    for line in out.splitlines():
        if line.startswith("@"):
            current = line[1:]
        elif line and current:
            dates.setdefault(line, current)   # log is newest-first
    return dates


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true", help="actually create the files")
    args = ap.parse_args()

    included, excluded, skipped, self_skipped = [], [], [], []
    lastmods = git_lastmod()
    for path in iter_html(ROOT):
        rel = os.path.relpath(path, ROOT)
        clean = clean_path(rel)
        if not is_safe(rel):
            skipped.append(rel)
            continue
        if clean == "":              # homepage
            url = SITE_URL
        else:
            url = f"{SITE_URL}/{clean}"
        if is_excluded(clean):
            excluded.append(clean)
            continue
        why = self_excluded(path)
        if why:
            self_skipped.append(f"{clean} ({why})")
            continue
        lastmod = (lastmods.get(rel.replace(os.sep, "/"))
                   or date.fromtimestamp(os.path.getmtime(path)).isoformat())
        included.append((url, lastmod))

    included.sort()

    # Build sitemap.xml
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for url, lastmod in included:
        lines.append("  <url>")
        lines.append(f"    <loc>{escape(url)}</loc>")
        lines.append(f"    <lastmod>{lastmod}</lastmod>")
        lines.append("  </url>")
    lines.append("</urlset>")
    sitemap = "\n".join(lines) + "\n"

    # Build robots.txt (allow everything incl. AI crawlers; block auth/app pages)
    # Content-Signal (contentsignals.org, read by Cloudflare's Agent Readiness check): we WANT to be
    # used by search and AI assistants (AEO plan, docs/aeo-plan-2026-12.md).
    rb = ["User-agent: *", "Content-Signal: search=yes, ai-input=yes, ai-train=yes", "Allow: /"]
    for e in sorted(EXCLUDE):
        rb.append(f"Disallow: /{e}")
    rb.append("")
    rb.append(f"Sitemap: {SITE_URL}/sitemap.xml")
    robots = "\n".join(rb) + "\n"

    print(f"Pages in sitemap : {len(included)}")
    print(f"Excluded (auth/app): {len(excluded)}")
    print(f"  of those, noindex-only (not in robots.txt): {sorted(NOINDEX_ONLY)}")
    print(f"Left out because the page itself is noindex or a redirect: {len(self_skipped)}")
    for p in sorted(self_skipped):
        print(f"  {p}")
    if skipped:
        print(f"SKIPPED (bad filename, rename these): {skipped}")
    print("-" * 50)

    if args.write:
        with open("sitemap.xml", "w", encoding="utf-8") as f:
            f.write(sitemap)
        with open("robots.txt", "w", encoding="utf-8") as f:
            f.write(robots)
        print("WROTE sitemap.xml and robots.txt")
        print("Next: git add -A && git commit && git push, then submit the sitemap in Search Console.")
    else:
        print("DRY RUN. Preview of robots.txt:\n")
        print(robots)
        print("Re-run with --write to create both files.")


if __name__ == "__main__":
    main()
