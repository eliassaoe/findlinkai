"""Instagram buyer pages, 1 Jan 2027 (docs/instagram-monetization-plan-2027-01.md).

The Reel scraper is new in InstaFinder AI (edge function insta-finder, kind "reels", apify~instagram-reel-scraper,
2 credits per reel). Only what the export really does: public reels of a public account, no login, no posting.
"""
from pages_j_2027_01 import IG_JS, ig_box, rel, IGX
from pages_k_2027_01 import INF_REL

REEL_REL = [("instagram-post-scraper", "Instagram post scraper", "Likers and commenters of a post"),
            ("instagram-comment-exporter", "Instagram comment exporter", "Every comment of a post"),
            ("instagram-influencer-search", "Instagram influencer search", "Creators by niche with emails"),
            ("instagram-profile-scraper", "Instagram profile scraper", "Bio, followers, email, website"),
            ("best-instagram-scrapers", "Best Instagram scrapers", "Tools compared"),
            ("apify-instagram-scraper-alternative", "Apify Instagram scraper alternative", "No setup, pay per row")]

PAGES = [dict(
    slug="instagram-reel-scraper",
    title="Instagram Reel Scraper: Export Reels with Views, Likes and Captions",
    description="Scrape the reels of any public Instagram account into a CSV: views, likes, comments, caption, date and link. No login, first 5 reels free, 2 credits per reel.",
    h1="Instagram Reel Scraper", crumb="Instagram Reel Scraper",
    subtitle="Type a public account and get its reels in a file, with the views, likes and comments of each one. Study what works for a competitor or a creator before you brief them.",
    tool_html=ig_box("instagram-reel-scraper", "reels", IGX + "reels", "Whose reels?", "username or instagram.com/username", ["nike", "garyvee"], "Export the reels with Google"),
    script=IG_JS,
    sections=[
        ("What you get for each reel", """
      <ul>
        <li>The <b>link</b> to the reel and the date it was posted.</li>
        <li><b>Views</b> (plays), <b>likes</b> and <b>comments</b>.</li>
        <li>The <b>caption</b> and the length of the video.</li>
      </ul>
      <p>10 to 1,000 reels per export, newest first, in a CSV you can sort by views.</p>"""),
        ("What people use it for", """
      <ul>
        <li><b>Competitor research</b>: which formats and hooks get a brand's best views.</li>
        <li><b>Vetting a creator</b> before a paid collaboration: real views per reel, not only followers.</li>
        <li><b>Content planning</b>: the captions and lengths of the reels that performed in your niche.</li>
      </ul>"""),
        ("What it costs", """
      <div class="tbl-wrap"><table>
        <thead><tr><th>Reels</th><th>Credits</th><th>On the Professional plan</th></tr></thead>
        <tbody>
          <tr><td>100</td><td>200</td><td>about $0.99</td></tr>
          <tr><td>1,000</td><td>2,000</td><td>about $9.90</td></tr>
        </tbody></table></div>
      <p style="margin-top:1rem;">2 credits per reel returned. The first 5 reels are shown free; then unlock the full export with a one-time pack sized to it (from $29 for 1,000 credits) or a plan (Starter $49 a month for 5,000 credits). Credits set aside and not used come straight back.</p>"""),
        ("How it compares", "<p>On Apify you pick a reel actor, set its input and pay for the platform plan and the results. Here the export is one box and you pay per reel returned. Nothing uses your Instagram account or session cookie, and nothing is posted, liked or followed.</p>"),
    ],
    faq=[
        ("Can I scrape the reels of a private account?", "No. Only public accounts show their reels, and only public data is read."),
        ("Does it download the video files?", "No: it exports the link, caption and numbers of each reel. Open the link to watch it."),
        ("Is there an API?", "Yes: type instagram_profile_to_reels on api.linkfinderai.com with your key, same price. See the API documentation."),
    ],
    related=rel(REEL_REL, "instagram-reel-scraper") + rel(INF_REL, "instagram-reel-scraper", 2),
    cta=("Export the reels of an account", "First 5 reels free, no card."),
    signup_query="?google=1&source=tool_page&intent=insta",
)]
