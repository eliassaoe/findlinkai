"""SEO plan 2027 pages (owner, 1 Jan 2027: "crée ces pages, avec les fonctionnalités qu'on a").
Plan: Claude Doc "Plan SEO 2027" (docs/seo/built-2027-01-01.md). Volumes: SEMrush US, 31 Dec 2026.

Families:
- Influencer search by niche (Instagram): hashtag / keyword export, then profile data and emails.
- Influencer emails and Instagram competitors, follower / following lists.
- LinkedIn and Export Leads: lead scrapers, lead generation tool, Apollo and Sales Navigator alternatives,
  LinkedIn connections export, LinkedIn phone numbers.
- Instagram export API pages.
- Small free tools that run in the page (email separator, email / phone / domain extractors) and two lookups.
Nothing here describes an action InstaFinder does not do (no liking, following or commenting), no invented names,
numbers or reviews. Competitor facts are limited to what the products are, with no prices.
"""
from pages_j_2027_01 import CSS, G, IG_JS, LEADS_JS, ig_box, leads_box, rel, S, IGX, IGF

HASHTAG_PRICE = """
      <div class="tbl-wrap"><table>
        <thead><tr><th>Step</th><th>Credits</th><th>For 100 influencers</th></tr></thead>
        <tbody>
          <tr><td><b>Influencer search</b>: niche or hashtag, follower range, engagement rate, language, public email included (5 to 500 per search)</td><td>15 per influencer returned</td><td>1,500</td></tr>
          <tr><td>Accounts posting a hashtag (10 to 1,000 per export), without filters</td><td>3 per account</td><td>300</td></tr>
          <tr><td>Public email of one account you already have</td><td>7 if one is found</td><td>7 per email found</td></tr>
        </tbody></table></div>
      <p style="margin-top:1rem;">The first 3 influencers of any search are shown free, before you pay. Then you unlock the full list with a one-time pack sized to it (from $29 for 1,000 credits) or a plan (Starter $49 a month for 5,000 credits). You pay only for influencers actually returned. One credit wallet for LinkFinder AI and InstaFinder AI.</p>"""

JUDGE = """
      <ul>
        <li><b>Follower range.</b> Nano (1K to 10K), micro (10K to 100K), mid-tier (100K to 500K), macro (500K+). Smaller accounts usually answer more often and charge less.</li>
        <li><b>Engagement rate.</b> Likes and comments against followers. It says whether the audience is real and listening; the profile data gives it for every account.</li>
        <li><b>Category and bio.</b> A business or creator account with a clear niche in the bio is easier to brief than a personal one.</li>
        <li><b>Contact.</b> Accounts with a public email in their profile expect brand emails. The email step finds it.</li>
      </ul>"""

INF_HOW = """
      <ol>
        <li><b>Type the niche</b> ("fitness coach miami") or a hashtag creators really use (#homeworkout).</li>
        <li><b>Pick the follower range</b> (nano, micro, mid-tier, macro), a minimum engagement rate and the language. "Public email required" is on by default.</li>
        <li><b>See the first 3 influencers free</b>: name, followers, engagement rate, quality, email, website.</li>
        <li><b>Unlock the full list</b> (up to 500 per search) and download the CSV, ready for outreach.</li>
      </ol>"""

INF_REL = [("find-instagram-influencers", "Find Instagram influencers", "Every niche, one method"),
           ("instagram-influencer-search", "Instagram influencer search", "Filter by follower count"),
           ("find-fitness-influencers", "Fitness influencers", "Gyms, coaches, athletes"),
           ("find-fashion-influencers", "Fashion influencers", "Style and streetwear creators"),
           ("find-beauty-influencers", "Beauty influencers", "Makeup and skincare creators"),
           ("find-travel-influencers", "Travel influencers", "Travel and hotel creators"),
           ("find-food-influencers", "Food influencers", "Recipe and restaurant creators"),
           ("find-micro-influencers", "Micro influencers", "10K to 100K followers"),
           ("influencer-email-list", "Influencer email list", "Creators with their emails"),
           ("influencer-outreach-email-template", "Influencer outreach email", "Templates that get replies"),
           ("instagram-email-finder", "Instagram email finder", "The email of any account"),
           ("instagram-hashtag-scraper", "Instagram hashtag scraper", "Accounts behind a hashtag")]


def inf_page(slug, niche, title, desc, h1, subtitle, tags, who, extra_faq, ex_kw):
    tag_list = ", ".join("#" + t for t in tags)
    return dict(
        slug=slug, title=title, description=desc, h1=h1, crumb=h1, subtitle=subtitle,
        tool_html=ig_box(slug, "influencers", IGX + "influencers", f"Which {niche} niche or hashtag?", f"e.g. {ex_kw}", [ex_kw] + ["#" + t for t in tags[:2]], "Find influencers with Google"),
        script=IG_JS,
        sections=[
            (f"How to find {niche} influencers on Instagram", INF_HOW),
            (f"Hashtags to start from", f"<p>Start with the tags {niche} creators put on their own posts, then add a place or a sub-niche: {tag_list}. A keyword search (\"{ex_kw}\") finds accounts whose name and bio match.</p>"),
            ("How to judge an influencer before you write", JUDGE),
            ("Who uses this list", f"<p>{who}</p>"),
            ("What it costs", HASHTAG_PRICE),
        ],
        faq=[
            (f"Is this a ready-made list of top {niche} influencers?", "No. You build it from the hashtags and keywords of your niche, so it holds the creators posting now, including the small ones no ranking article lists."),
            ("Can I filter by follower count and engagement?", "Yes, in the search itself: pick a follower range (for example 10K to 100K) and a minimum engagement rate, and only the creators that pass are returned and charged."),
            ("Do I get their emails?", "By default only creators with a public email (contact button, bio or the site their bio links to) are returned, so every row can be contacted. Turn it off to see every creator."),
            ("Does it use my Instagram account?", "No. Nothing logs in to Instagram and nothing is posted, liked or followed."),
        ] + extra_faq,
        related=rel(INF_REL, slug),
        cta=(f"Build your {niche} influencer list", "See the first 3 influencers free. Your search is kept and opens directly."),
        signup_query="?google=1&source=tool_page&intent=insta",
    )


PAGES = [
    inf_page("find-fitness-influencers", "fitness",
             "Find Fitness Influencers on Instagram: Build Your Own List",
             "Find fitness influencers on Instagram by hashtag or keyword, filter by follower count and engagement, and get their emails. Up-and-coming creators included.",
             "Find Fitness Influencers", "Get the fitness creators posting in your niche right now, with follower counts, engagement rate and email, instead of the same ten names every top list repeats.",
             ["fitnesscoach", "gymmotivation", "homeworkout", "personaltrainer", "fitnessgirl", "calisthenics", "crossfit", "pilates"],
             "Supplement, apparel and equipment brands, gyms and studios, fitness apps, and agencies running creator campaigns.",
             [("Can I find female fitness influencers only?", "Use tags women creators use (#fitnessgirl, #girlswholift) and check the bios in the export.")], "fitness coach miami"),
    inf_page("find-fashion-influencers", "fashion",
             "Find Fashion Influencers on Instagram, With Emails",
             "Find fashion influencers on Instagram by hashtag or keyword: streetwear, luxury, modest fashion, local stylists. Follower counts, engagement rate, emails.",
             "Find Fashion Influencers", "Build a list of fashion creators in your style and market, with follower counts and emails, from the hashtags they post under.",
             ["ootd", "streetstyle", "fashionblogger", "styleinspo", "modestfashion", "streetwear", "vintagefashion", "menswear"],
             "Clothing and accessories brands, boutiques, fashion marketplaces, PR agencies and stylists looking for collaborations.",
             [("Can I find fashion influencers in one country?", "Add a city or country tag (#nycfashion, #londonstyle) or a keyword like \"stylist paris\".")], "stylist new york"),
    inf_page("find-beauty-influencers", "beauty",
             "Find Beauty Influencers on Instagram: Makeup and Skincare Creators",
             "Find beauty influencers on Instagram: makeup artists, skincare and hair creators, by hashtag or keyword, with follower counts and emails.",
             "Find Beauty Influencers", "Build your own list of makeup, skincare and hair creators, sorted by followers and engagement, with their contact emails.",
             ["makeupartist", "skincareroutine", "beautyblogger", "mua", "skincarecommunity", "hairstylist", "nailart", "cleanbeauty"],
             "Cosmetics and skincare brands, salons and spas, beauty retailers, and PR teams seeding products.",
             [], "makeup artist london"),
    inf_page("find-travel-influencers", "travel",
             "Find Travel Influencers on Instagram, With Emails",
             "Find travel influencers on Instagram by destination hashtag or keyword, with follower counts, engagement rate and emails. For hotels, tours and tourism boards.",
             "Find Travel Influencers", "Get the travel creators who post about your destination or type of trip, with their numbers and emails.",
             ["travelblogger", "travelgram", "wanderlust", "vanlife", "luxurytravel", "backpacking", "travelcouple", "digitalnomad"],
             "Hotels and resorts, tour operators, tourism boards, travel gear brands and booking apps.",
             [("Can I find creators who posted about one place?", "Yes: export a destination tag such as #visitportugal or #balitravel.")], "travel blogger bali"),
    inf_page("find-food-influencers", "food",
             "Find Food Influencers on Instagram: Recipe and Restaurant Creators",
             "Find food influencers on Instagram: recipe creators, restaurant reviewers and local foodies, by hashtag or city, with follower counts and emails.",
             "Find Food Influencers", "Build a list of food creators, from recipe accounts to local restaurant reviewers, with their numbers and emails.",
             ["foodblogger", "foodie", "recipeoftheday", "veganrecipes", "healthyrecipes", "foodstagram", "nycfood", "homecooking"],
             "Restaurants and cafes, food and drink brands, kitchen equipment, delivery apps and food festivals.",
             [("Local foodies for a restaurant?", "Export a city food tag (#nycfood, #londonfoodie) and keep accounts with 2K to 50K followers: they post about local places.")], "food blogger chicago"),
    inf_page("find-pet-influencers", "pet",
             "Find Pet Influencers on Instagram: Dog and Cat Accounts",
             "Find pet influencers on Instagram: dog, cat and pet-care accounts by hashtag, with follower counts, engagement rate and emails.",
             "Find Pet Influencers", "Get the dog, cat and pet-care accounts posting in your niche, with their numbers and emails.",
             ["dogsofinstagram", "catsofinstagram", "goldenretriever", "frenchbulldog", "doglover", "petstagram", "rescuedog", "dogtraining"],
             "Pet food and accessories brands, vets and groomers, pet insurance, and shelters running campaigns.",
             [], "dog trainer"),
    inf_page("find-mom-influencers", "mom",
             "Find Mom Influencers on Instagram, With Emails",
             "Find mom influencers and parenting creators on Instagram by hashtag or keyword, with follower counts, engagement rate and emails.",
             "Find Mom Influencers", "Build a list of parenting creators, from new moms to family accounts, with their numbers and emails.",
             ["momlife", "momblogger", "motherhood", "newmom", "toddlermom", "boymom", "momsofinstagram", "parenting"],
             "Baby and kids brands, family apps, toys and education products, and local family businesses.",
             [], "mom blogger texas"),
    inf_page("find-local-influencers", "local",
             "How to Find Local Influencers on Instagram (By City)",
             "Find local influencers in your city on Instagram: export the accounts posting your city's hashtags, keep the right follower range, get their emails.",
             "Find Local Influencers", "Local creators sell to the people who can walk into your shop. Find the ones posting about your city, with their emails.",
             ["austinfoodie", "nycinfluencer", "miamiblogger", "londonlife", "chicagoeats", "laeats", "torontoblogger", "parisjetaime"],
             "Restaurants, gyms, salons, real estate agents, event venues and any business with a local audience.",
             [("What follower count for a local creator?", "Often 2K to 30K: enough reach in one city, still answers messages.")], "influencer austin"),
    inf_page("find-micro-influencers", "micro",
             "Find Micro Influencers on Instagram (10K to 100K Followers)",
             "Find micro influencers on Instagram: export accounts from your niche's hashtags and keep the 10K to 100K follower range, with engagement rate and emails.",
             "Find Micro Influencers", "Micro influencers answer, cost less and often engage better. Find them in your niche and filter by follower range.",
             ["smallbusinessowner", "ugccreator", "microinfluencer", "plantmom", "bookstagram", "runner", "yogateacher", "coffeelover"],
             "Brands with a small budget, agencies running many small collaborations, and local businesses.",
             [("What counts as a micro influencer?", "Usually 10K to 100K followers. Under 10K is often called nano."), ("Can I export by follower range directly?", "You export by hashtag or keyword, then keep the range you want from the follower counts in the profile data.")], "ugc creator"),
]

PAGES.append(dict(
    slug="instagram-influencer-search",
    title="Instagram Influencer Search: Filter by Niche, Followers and Engagement",
    description="Search Instagram influencers by niche or hashtag, filtered by follower range, engagement rate and language, with public emails. First 3 free, no subscription.",
    h1="Instagram Influencer Search", crumb="Instagram Influencer Search",
    subtitle="Type a niche or a hashtag, pick the follower range and engagement, get creators with their emails. Pay per influencer, no yearly platform fee.",
    tool_html=ig_box("instagram-influencer-search", "influencers", IGX + "influencers", "Search influencers by niche or hashtag", "e.g. yoga teacher london", ["yoga teacher london", "#veganrecipes", "streetwear"], "Search with Google"),
    script=IG_JS,
    sections=[
        ("How the search works", """
      <ol>
        <li><b>A niche keyword</b> ("yoga teacher london") finds creators whose name or bio matches; <b>a hashtag</b> finds the creators behind its top posts.</li>
        <li><b>Filters run during the search</b>: follower range, minimum engagement rate, language, public email required. Creators that fail them are not returned and not charged.</li>
        <li><b>Every row</b> has the follower count, median engagement rate, a quality grade, average likes, posts per month, category, website, and the email with where it was found.</li>
        <li><b>The first 3 are free</b>, then you unlock up to 500 per search and download the CSV.</li>
      </ol>"""),
        ("How to judge the accounts", JUDGE),
        ("What it costs", HASHTAG_PRICE),
        ("Search tool or influencer platform?", "<p>Influencer platforms keep a database and charge a yearly subscription to search it. This search runs on Instagram when you ask and charges per account found, so it suits brands that run a few campaigns a year or want creators no database lists yet.</p>"),
    ],
    faq=[
        ("Is there a free Instagram influencer search?", "Every search shows its first 3 influencers free. The full list costs 15 credits per influencer returned, with a public email by default."),
        ("Can I filter by follower count before searching?", "Yes: pick nano (1K to 10K), micro (10K to 100K), mid-tier (100K to 1M) or macro (1M+), and a minimum engagement rate. Only creators in the range are returned."),
        ("Which niches work?", "Any niche people tag or describe in their bio: fitness, beauty, food, travel, fashion, pets, parenting, local businesses."),
    ],
    related=rel(INF_REL, "instagram-influencer-search"),
    cta=("Search influencers now", "First 3 influencers free, no card."),
    signup_query="?google=1&source=tool_page&intent=insta",
))

hub_rows = "".join(f'<tr><td><a href="{S}/{p["slug"]}">{p["h1"]}</a></td><td>{p["description"].split(":")[0] if ":" in p["description"] else p["description"][:80]}</td></tr>' for p in PAGES if p["slug"].startswith("find-"))
PAGES.append(dict(
    slug="find-instagram-influencers",
    title="How to Find Instagram Influencers in Any Niche (With Emails)",
    description="How to find influencers on Instagram in any niche: export accounts by hashtag or keyword, filter by follower count and engagement, get their emails.",
    h1="Find Instagram Influencers", crumb="Find Instagram Influencers",
    subtitle="One search for every niche: type the niche or a hashtag, pick the follower range and engagement, get creators with their emails.",
    tool_html=ig_box("find-instagram-influencers", "influencers", IGX + "influencers", "Your niche, or its main hashtag", "e.g. vegan recipes", ["vegan recipes", "#fitnesscoach", "skincare creator"], "Find influencers with Google"),
    script=IG_JS,
    sections=[
        ("The method", INF_HOW),
        ("By niche", '<div class="tbl-wrap"><table><thead><tr><th>Niche</th><th>What the page covers</th></tr></thead><tbody>' + hub_rows + "</tbody></table></div>"),
        ("How to judge an influencer", JUDGE),
        ("What it costs", HASHTAG_PRICE),
    ],
    faq=[
        ("Can I find influencers without a platform subscription?", "Yes: the search charges 15 credits per influencer returned, with no yearly plan, and shows the first 3 free."),
        ("Does it work for TikTok or YouTube?", "Not yet: InstaFinder covers Instagram."),
    ],
    related=rel(INF_REL, "find-instagram-influencers", 8),
    cta=("Find your first influencers", "Free credits, no card."),
    signup_query="?google=1&source=tool_page&intent=insta",
))

PAGES.append(dict(
    slug="influencer-email-list",
    title="Influencer Email List: Build One for Your Niche",
    description="Build an influencer email list for your niche: accounts from Instagram hashtags and keywords, follower counts, engagement rate and public emails. Pay per account.",
    h1="Influencer Email List", crumb="Influencer Email List",
    subtitle="Bought influencer databases are old the day you get them. Build the list from the creators posting in your niche this week, with their public emails.",
    tool_html=ig_box("influencer-email-list", "influencers", IGX + "influencers", "Which niche or hashtag?", "e.g. skincare creator", ["skincare creator", "#homeworkout", "travel blogger"], "Build the list with Google"),
    script=IG_JS,
    sections=[("How the list is built", INF_HOW), ("What it costs", HASHTAG_PRICE),
              ("Why build it instead of buying a database", "<p>Cheap influencer databases are scraped once and resold: accounts change niche, go private or stop posting. A list built from a hashtag you chose holds the accounts active in it now, and only the emails creators show publicly.</p>")],
    faq=[("Where do the emails come from?", "From the public contact details of the account. Accounts without a public email are not guessed."),
         ("How many emails will I get?", "With \"public email required\" on (the default), every influencer returned has one; you pay only for those. Niches with many business and creator accounts fill a list faster.")],
    related=rel(INF_REL, "influencer-email-list"),
    cta=("Build your influencer list", "Free credits, no card."),
    signup_query="?google=1&source=tool_page&intent=insta",
))

PAGES.append(dict(
    slug="influencer-outreach-email-template",
    title="Influencer Outreach Email Templates (That Get Replies)",
    description="Influencer outreach email templates for collaborations, gifting and paid posts, with subject lines, follow-ups and the rules that make creators reply.",
    h1="Influencer Outreach Email Templates", crumb="Influencer Outreach Email Templates",
    subtitle="Four templates to copy, with the subject line, the follow-up, and what to change for each creator. Then find the creators and their emails.",
    tool_html=ig_box("influencer-outreach-email-template", "hashtag", IGX + "hashtag", "Need the creators first? Their niche hashtag:", "e.g. veganrecipes", ["veganrecipes", "ootd"], "Find creators with Google"),
    script=IG_JS,
    sections=[
        ("What makes a creator reply", "<ul><li>Their name and one specific post, so they see you looked.</li><li>What you offer in the first two lines: product, fee, or both.</li><li>One clear ask and one next step.</li><li>Short: under 120 words.</li></ul>"),
        ("Template 1: gifting", "<p><b>Subject:</b> A [product] for you, no strings</p><p>Hi [first name], your post on [topic] was the best take I have seen on it. We make [product] and I would love to send you one, free, no post required. If you like it and want to share it, great. Shall I send it to you? Just reply with an address.</p><p>[Your name], [brand]</p>"),
        ("Template 2: paid collaboration", "<p><b>Subject:</b> Paid collab with [brand]?</p><p>Hi [first name], we are planning a [month] campaign for [product] and your audience fits it. We are thinking of [1 reel + 3 stories], paid [fee or \"your rate\"]. Would you send your rates and a recent insights screenshot? Happy to adapt the format.</p><p>[Your name], [brand]</p>"),
        ("Template 3: affiliate", "<p><b>Subject:</b> [X]% on every sale from your code</p><p>Hi [first name], we would like to give your followers [discount] with your own code, and pay you [X]% of every sale. No minimum, paid monthly. Want the code?</p><p>[Your name], [brand]</p>"),
        ("Template 4: local visit", "<p><b>Subject:</b> Dinner on us at [place]?</p><p>Hi [first name], we opened [place] in [area] and love your [city] posts. Would you come for [meal / session] with a guest, on us, this month? No obligation to post.</p><p>[Your name], [place]</p>"),
        ("The follow-up", "<p>One follow-up after 4 or 5 days, in the same thread: \"Hi [first name], just checking this reached you. Happy to send the product or details whenever suits.\" Stop after that.</p>"),
    ],
    faq=[("Email or DM?", "Email for business offers when the account shows one: it is read as business and it is easy to follow up. DMs for small creators who show no email."),
         ("Where do I get their emails?", "From the public contact of the account: export the creators of your niche, then run the email step.")],
    related=rel(INF_REL, "influencer-outreach-email-template"),
    cta=("Find the creators to write to", "Free credits, no card."),
    signup_query="?google=1&source=tool_page&intent=insta",
))

ALT_COMPARE = lambda name, what: f"""
      <div class="tbl-wrap"><table>
        <thead><tr><th></th><th>{name}</th><th>InstaFinder AI</th></tr></thead>
        <tbody>
          <tr><td>What it is</td><td>{what}</td><td>Influencer search on demand (niche or hashtag, follower range, engagement rate, language, public email), plus followers, likers, commenters, reels and profile exports</td></tr>
          <tr><td>How you pay</td><td>A subscription (see their site for current plans)</td><td>15 credits per influencer returned, first 3 of every search free; one-time packs sized to your list from $29, plans from $49 a month</td></tr>
          <tr><td>Data freshness</td><td>A database kept up to date by the vendor</td><td>Read from Instagram when you run the export</td></tr>
          <tr><td>Best for</td><td>Teams running influencer programs all year</td><td>Brands and agencies with a few campaigns, or who want creators no database lists yet</td></tr>
        </tbody></table></div>"""

for slug, name, what, kw in [
    ("modash-alternative", "Modash", "An influencer discovery and campaign platform with a searchable creator database", "modash alternative"),
    ("influencers-club-alternative", "Influencers Club", "A creator database and email finder sold by subscription", "influencers club alternative"),
]:
    PAGES.append(dict(
        slug=slug,
        title=f"{name} Alternative: Influencers and Emails, Pay per Result",
        description=f"A {name} alternative: search Instagram influencers by niche, follower range and engagement rate, with their emails, without a yearly plan. First 3 free.",
        h1=f"{name} Alternative", crumb=f"{name} Alternative",
        subtitle=f"{name} is a subscription platform. If you need creators and their emails for a few campaigns, InstaFinder AI finds them on demand and charges per result.",
        tool_html=ig_box(slug, "influencers", IGX + "influencers", "Try it: your niche or a hashtag", "e.g. skincare creator", ["skincare creator", "#fitnesscoach"], "Find influencers with Google"),
        script=IG_JS,
        sections=[(f"{name} and InstaFinder AI side by side", ALT_COMPARE(name, what)),
                  ("How to find influencers with InstaFinder", INF_HOW), ("What it costs", HASHTAG_PRICE),
                  (f"When to keep {name}", f"<p>If you run influencer campaigns every month and use campaign tracking, reporting or payments inside {name}, a platform is worth its fee. If you mostly need a list and the emails, pay per result instead.</p>")],
        faq=[(f"Is InstaFinder an influencer platform like {name}?", "No: it finds and exports accounts and their public contact data. Campaign management stays in your email tool or spreadsheet."),
             ("Does it find emails?", "Yes: by default the search returns only creators with a public email (contact button, bio, or the site their bio links to), and the price includes it."),
             ("What does it not do?", "It has no audience demographics (where followers live, their age) and no fake-follower audit; it gives the engagement rate and a quality grade from recent posts.")],
        related=rel(INF_REL, slug),
        cta=("Try it on your niche", "Free credits, no card."),
        signup_query="?google=1&source=tool_page&intent=insta",
    ))

LIST_SEC = [("What you get", "<p>The username and name of each account with its profile link, in a CSV. Add profile data (followers, bio, category) or emails to the same list afterwards.</p>"),
            ("What it costs", "<p>0.5 credit per account, 25 to 5,000 per export. 1,000 accounts cost 500 credits. Instagram only shows part of the list for very large accounts; the export says so when it happens.</p>")]
PAGES.append(dict(
    slug="instagram-following-list",
    title="Instagram Following List: See and Export Who Any Account Follows",
    description="See the full following list of any public Instagram account and export it to CSV, with names and profile links. 0.5 credit per account, no login.",
    h1="Instagram Following List", crumb="Instagram Following List",
    subtitle="Instagram shows a following list one scroll at a time. Type any public account and get the whole list in a file.",
    tool_html=ig_box("instagram-following-list", "following", IGX + "following", "Whose following list?", "username or instagram.com/username", ["garyvee", "nike"], "Export the list with Google"),
    script=IG_JS, sections=LIST_SEC,
    faq=[("Can I see the following list of a private account?", "No, only public accounts."), ("Does the account know?", "No: nothing is done with your Instagram account.")],
    related=[("instagram-following-export-tool", "Following export tool", "The same export, step by step"), ("instagram-followers-list", "Instagram followers list", "Who follows an account")] + rel(INF_REL, "x", 4),
    cta=("Export a following list", "Free credits, no card."), signup_query="?google=1&source=tool_page&intent=insta"))
PAGES.append(dict(
    slug="instagram-followers-list",
    title="Instagram Followers List: Get the Followers of Any Account in a File",
    description="Get the list of followers of any public Instagram account in a CSV: names and profile links, 25 to 5,000 per export, 0.5 credit each, no login.",
    h1="Instagram Followers List", crumb="Instagram Followers List",
    subtitle="Type a public account and get its followers as a list you can sort, filter and enrich.",
    tool_html=ig_box("instagram-followers-list", "followers", IGX + "followers", "Whose followers?", "username or instagram.com/username", ["hubspot", "glossier"], "Get the list with Google"),
    script=IG_JS, sections=LIST_SEC,
    faq=[("Can I get my own followers list?", "Yes, your account works like any public one. Instagram's own data download also has it, as a file you wait for."),
         ("What can I do with the list?", "Find the followers of a competitor or a niche account, add their profile data, and keep the creators or businesses worth contacting.")],
    related=[("instagram-follower-export-tool", "Follower export tool", "The same export, step by step"), ("instagram-following-list", "Instagram following list", "Who an account follows")] + rel(INF_REL, "x", 4),
    cta=("Get a followers list", "Free credits, no card."), signup_query="?google=1&source=tool_page&intent=insta"))

# ---- LinkedIn and Export Leads ----
LEADS_REL = [("lead-search", "Export Leads", "Sentence, LinkedIn link or Sales Navigator link"),
             ("lead-finder", "Lead finder", "One sentence, real leads"),
             ("sales-navigator-export-tool", "Sales Navigator export tool", "Leads to Excel with emails"),
             ("b2b-lead-generation-tool", "B2B lead generation tool", "Lists with emails on demand"),
             ("best-b2b-lead-scraper", "Best B2B lead scrapers", "Tools compared"),
             ("apollo-alternatives", "Apollo alternatives", "Pay per lead, no seat"),
             ("email-lists", "B2B email lists", "Lists by role and industry"),
             ("linkedin-sales-navigator-alternatives", "Sales Navigator alternatives", "Leads without a seat")]
LI_PRICE = """
      <div class="tbl-wrap"><table>
        <thead><tr><th>Source</th><th>Credits per lead with an email</th><th>Without an email</th><th>Per run</th></tr></thead>
        <tbody>
          <tr><td>A sentence (Lead Finder AI) or a LinkedIn search link</td><td>15</td><td>10</td><td>25, 100 or 500</td></tr>
          <tr><td>A Sales Navigator link</td><td>20</td><td>17</td><td>25 to 1,000</td></tr>
        </tbody></table></div>
      <p style="margin-top:1rem;">Packs: $50 for 2,000 credits, $100 for 5,000, $250 for 15,000. Plans: Starter $49 a month (5,000), Professional $99 (20,000), annual 40% off. Unused reserved credits come back when the run ends.</p>"""
AI_EX = [("a sentence", "Heads of Sales at SaaS companies in the United States"), ("a Sales Navigator link", "https://www.linkedin.com/sales/search/people?query=(filters%3AList((type%3ACURRENT_TITLE%2Cvalues%3AList((text%3AHead%2520of%2520Sales%2CselectionType%3AINCLUDED)))))")]
EL_HOW = """
      <ol>
        <li><b>Describe the people</b> in one sentence, or paste a LinkedIn or Sales Navigator search link.</li>
        <li><b>See 5 real matches free</b>, before any signup.</li>
        <li><b>Pick the size</b> and run it: each person comes back with name, title, company, location, LinkedIn profile and work email.</li>
        <li><b>Download the CSV</b> or send it to your CRM.</li>
      </ol>"""


def leads_page(slug, title, desc, h1, subtitle, sections, faq, cta):
    return dict(slug=slug, title=title, description=desc, h1=h1, crumb=h1, subtitle=subtitle,
                tool_html=leads_box(slug, "ai", "Who are you looking for?", "e.g. Founders of marketing agencies in Texas", AI_EX, "Show 5 real leads, free"),
                script=LEADS_JS, sections=sections, faq=faq, related=rel(LEADS_REL, slug), cta=cta,
                signup_query="?google=1&source=tool_page&intent=leads")


TOOLS_TABLE = """
      <div class="tbl-wrap"><table>
        <thead><tr><th>Tool</th><th>How it gets leads</th><th>Emails</th><th>Pricing model</th></tr></thead>
        <tbody>
          <tr><td>LinkFinder AI (Export Leads)</td><td>A sentence, a LinkedIn search link or a Sales Navigator link; no LinkedIn login</td><td>Yes, in the same run</td><td>Per lead found, packs or monthly plans</td></tr>
          <tr><td>Apollo</td><td>Searches its own contact database</td><td>Yes</td><td>Free tier and per-seat plans</td></tr>
          <tr><td>PhantomBuster</td><td>Automations that run with your LinkedIn session cookie</td><td>With an extra step</td><td>Monthly plans by execution time</td></tr>
          <tr><td>Evaboot</td><td>Chrome extension that exports Sales Navigator lists</td><td>Yes</td><td>Credits per lead</td></tr>
          <tr><td>Apify</td><td>Marketplace of scrapers (actors) you configure and run</td><td>Depends on the actor</td><td>Pay per usage</td></tr>
        </tbody></table></div>
      <p style="margin-top:1rem;">Plans change often: check each vendor's pricing page for current numbers.</p>"""

PAGES += [
    leads_page("best-b2b-lead-scraper", "Best B2B Lead Scrapers: 5 Tools Compared",
               "The best B2B lead scrapers compared: how each one finds leads, whether it gets emails, and what it risks for your LinkedIn account. Try one free.",
               "Best B2B Lead Scrapers", "A B2B lead scraper turns a target market into a list of people with their emails. They differ on where the leads come from and on what they ask of your LinkedIn account.",
               [("The tools compared", TOOLS_TABLE),
                ("What to check before you pick", "<ul><li><b>Does it use your LinkedIn session?</b> Cookie-based tools act as you; LinkedIn restricts accounts that view hundreds of profiles an hour.</li><li><b>Database or live search?</b> A database is fast but ages; a live search shows current job titles.</li><li><b>Do you pay for misses?</b> Per-lead pricing with a lower price when no email is found keeps the cost tied to what you can use.</li></ul>"),
                ("How Export Leads works", EL_HOW), ("What it costs", LI_PRICE)],
               [("What is a B2B lead scraper?", "A tool that collects people who match your target (job, company type, place) with their contact data, so you can build a prospecting list without copying profiles by hand."),
                ("Is scraping LinkedIn legal?", "Collecting public professional data is widely done; what matters is how you use it. Follow privacy law (GDPR in Europe, CAN-SPAM in the US) when you contact people.")],
               ("Try a lead scraper on your market", "See 5 real leads before you sign up.")),
    leads_page("b2b-lead-generation-tool", "B2B Lead Generation Tool: Lists With Emails From One Sentence",
               "B2B lead generation tool: describe your buyers or paste a LinkedIn or Sales Navigator search, get the people with work emails. See 5 leads free.",
               "B2B Lead Generation Tool", "Describe who buys from you. Get the people, their company, their LinkedIn profile and their work email, in one file.",
               [("How it works", EL_HOW), ("What it costs", LI_PRICE),
                ("After the list", f'<p>Send the CSV to your email tool, or push it to HubSpot. Need phone numbers too? Run the LinkedIn profiles through <a href="{S}/linkedin-phone-number-extractor">the phone step</a>.</p>')],
               [("Is there a free B2B lead generation tool?", "The preview is free and new accounts get free credits for a first list. After that it is 15 credits per lead with an email."),
                ("Which countries?", "Anywhere people have LinkedIn profiles.")],
               ("Generate your first leads", "See 5 real leads before you sign up.")),
    leads_page("apollo-alternatives", "Apollo Alternatives: Lead Lists With Emails, No Seat",
               "Apollo.io alternatives for building lead lists with emails: live LinkedIn search instead of a database, pay per lead, no per-seat plan. See 5 leads free.",
               "Apollo Alternatives", "Apollo sells seats on a contact database. If you need lists with current job titles and pay only for the leads you get, build them on demand.",
               [("Apollo and LinkFinder AI side by side", """
      <div class="tbl-wrap"><table><thead><tr><th></th><th>Apollo</th><th>LinkFinder AI (Export Leads)</th></tr></thead><tbody>
        <tr><td>Where leads come from</td><td>Its own contact database</td><td>A live LinkedIn search built from your sentence or link</td></tr>
        <tr><td>Job titles</td><td>As last updated in the database</td><td>As on the profile today</td></tr>
        <tr><td>Pricing model</td><td>Free tier and per-seat plans (see their site)</td><td>Per lead found: 15 credits with an email, 10 without</td></tr>
        <tr><td>Sales Navigator links</td><td>No</td><td>Yes, 25 to 1,000 leads per run</td></tr>
        <tr><td>Sequences and dialer</td><td>Yes</td><td>No: export to your email tool or CRM</td></tr>
      </tbody></table></div>"""),
                ("The other alternatives", TOOLS_TABLE), ("What it costs", LI_PRICE)],
               [("When is Apollo the better choice?", "If your team lives in Apollo's sequences and dialer all day, the seat pays for itself. If you mostly need lists, pay per lead instead."),
                ("Can I import the leads into my sequencer?", "Yes, the CSV works with any email tool, and HubSpot sync is built in.")],
               ("Try it on your market", "See 5 real leads before you sign up.")),
    leads_page("linkedin-sales-navigator-alternatives", "LinkedIn Sales Navigator Alternatives: Find Leads Without a Seat",
               "Sales Navigator alternatives: find B2B leads with their emails from a sentence or a LinkedIn search, without a Sales Navigator seat. See 5 leads free.",
               "Sales Navigator Alternatives", "Sales Navigator finds people but has no export and no emails. Describe the people you want and get them with their work emails instead, no seat needed.",
               [("What you keep and what you lose", """
      <div class="tbl-wrap"><table><thead><tr><th></th><th>Sales Navigator</th><th>Export Leads</th></tr></thead><tbody>
        <tr><td>Search filters</td><td>The most complete (seniority, changed jobs, posted recently...)</td><td>Job titles, location, seniority, company size, keywords</td></tr>
        <tr><td>Export to CSV</td><td>No</td><td>Yes</td></tr>
        <tr><td>Emails</td><td>No</td><td>Yes, in the same run</td></tr>
        <tr><td>InMail and lead alerts</td><td>Yes</td><td>No</td></tr>
        <tr><td>Pricing</td><td>Monthly seat (see LinkedIn)</td><td>Per lead found</td></tr>
      </tbody></table></div>"""),
                ("Already have Sales Navigator?", f'<p>Keep it for searching and paste the search link in <a href="{S}/sales-navigator-export-tool">the Sales Navigator export tool</a>: the same people come back with emails.</p>'),
                ("How it works", EL_HOW), ("What it costs", LI_PRICE)],
               [("Is there a free Sales Navigator alternative?", "The preview here is free, and new accounts get free credits for a first list."),
                ("Do I need a LinkedIn account?", "No. Nothing logs in to LinkedIn.")],
               ("Find leads without a seat", "See 5 real leads before you sign up.")),
]


# ---- Lookups that open the app on the right pair (lf_pending, app.html resumes it after signup) ----
APP_JS = """<script>
(function () {
  var box = document.getElementById('apBox'); if (!box) return;
  var pair = box.getAttribute('data-pair'), page = box.getAttribute('data-page'), bulk = box.getAttribute('data-bulk') === '1';
  var $q = document.getElementById('apQ');
  function go(method) {
    var q = ($q && $q.value || '').trim();
    try {
      if (bulk) localStorage.setItem('lf_dest', JSON.stringify({ url: '/app?action=bulk&pair=' + pair, ts: Date.now(), from: page }));
      else if (q) localStorage.setItem('lf_pending', JSON.stringify({ pair: pair, input: q.slice(0, 300), ts: Date.now() }));
      if (bulk) localStorage.setItem('lf_intent', 'dest');
    } catch (e) {}
    try { posthog.capture('tool_page_signup_clicked', { page: page, pair: pair, method: method, filled: !!q }); } catch (e) {}
    var signed = false; try { signed = !!localStorage.getItem('linkFinderToken'); } catch (e) {}
    if (signed) { location.href = bulk ? '/app?action=bulk&pair=' + pair : '/app'; return; }
    location.href = method === 'google' ? '/sign-up?google=1&source=tool_page' : '/sign-up';
  }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-ap]'); if (!a) return; e.preventDefault(); go(a.getAttribute('data-ap')); });
})();
</script>"""


def app_box(slug, pair, label, ph, button, bulk=False):
    inp = "" if bulk else f'<input id="apQ" maxlength="300" placeholder="{ph}">'
    return (CSS + f'\n  <div class="container"><div class="tb" id="apBox" data-page="{slug}" data-pair="{pair}" data-bulk="{1 if bulk else 0}">'
            f'<label{"" if bulk else " for=\"apQ\""}>{label}</label>{inp}'
            f'<div class="tb__row"><a href="{S}/sign-up?google=1&source=tool_page" class="tb__btn tb__go" data-ap="google"><span class="tb__g">{G}</span>{button}</a></div>'
            f'<a href="{S}/sign-up" class="tb__email" data-ap="email">or sign up with email</a>'
            '<p class="tb__fine">Free credits to start, no card.</p></div></div>\n')


PAGES += [
    dict(slug="export-linkedin-connections", title="How to Export LinkedIn Connections (With Their Emails)",
         description="Export your LinkedIn connections to CSV with LinkedIn's own data download, then add the emails LinkedIn leaves out. Step by step.",
         h1="Export LinkedIn Connections", crumb="Export LinkedIn Connections",
         subtitle="LinkedIn lets you download your connections, but most rows come without an email. Here is the export, and how to fill the email column.",
         tool_html=app_box("export-linkedin-connections", "linkedin_profile__email", "Got your Connections.csv? Add the emails:", "", "Add emails to my connections, with Google", bulk=True),
         script=APP_JS,
         sections=[("Step 1: download your connections from LinkedIn", """
      <ol>
        <li>On LinkedIn, open <b>Settings</b>, then <b>Data privacy</b>, then <b>Get a copy of your data</b>.</li>
        <li>Pick <b>Connections</b> (the smaller download, ready faster than the full archive) and request it.</li>
        <li>LinkedIn emails you when the file is ready. Download it and open <code>Connections.csv</code>.</li>
      </ol>
      <p>The file has first name, last name, profile URL, company, position and the date you connected. The email column is filled only for connections who allow it, usually a small share.</p>"""),
                   ("Step 2: add the missing emails", "<p>Upload the CSV to LinkFinder AI, pick <b>LinkedIn profile → email</b>, and the profile URL column is used to find each person's work email. Your file comes back with every original column and the email added on the right.</p>"),
                   ("What it costs", "<p>10 credits per email found; a profile with no email found costs 2.5. 500 connections cost at most 5,000 credits, the Starter plan's month.</p>")],
         faq=[("Can I export connections of someone else?", "No: LinkedIn's export is your own network only. To build a list of other people, describe them in a sentence with Export Leads."),
              ("Why do most rows have no email?", "People choose whether their connections can see their email. Most do not allow it, so the export leaves it blank.")],
         related=rel(LEADS_REL, "x", 6), cta=("Add emails to your connections", "Free credits, no card."), signup_query="?google=1&source=tool_page"),
    dict(slug="linkedin-phone-number-extractor", title="LinkedIn Phone Number Extractor: Mobile Numbers From Profiles",
         description="Get the phone number behind a LinkedIn profile, one at a time or for a whole CSV of profile URLs. No LinkedIn login.",
         h1="LinkedIn Phone Number Extractor", crumb="LinkedIn Phone Number Extractor",
         subtitle="Paste a LinkedIn profile URL and get the person's phone number when one exists. Or upload a list and get the numbers for all of them.",
         tool_html=app_box("linkedin-phone-number-extractor", "linkedin_profile__phone", "LinkedIn profile URL", "https://www.linkedin.com/in/…", "Find the phone number with Google"),
         script=APP_JS,
         sections=[("How it works", "<ol><li>Paste the profile URL, or upload a CSV with a LinkedIn URL column.</li><li>Each profile is checked against phone data providers.</li><li>The number comes back next to the profile, in the same file for a list.</li></ol>"),
                   ("What it costs", "<p>50 credits per lookup. Phone data is the most expensive contact data to source, so run a small batch first to see the find rate in your market.</p>"),
                   ("Need the email too?", f'<p>Email is 10 credits per profile: <a href="{S}/linkedin-email-finder">LinkedIn email finder</a>.</p>')],
         faq=[("Does it read the phone from the LinkedIn page?", "No, few people show a phone on LinkedIn. The number comes from phone data providers matched to the profile.")],
         related=rel(LEADS_REL, "x", 6), cta=("Find a phone number", "Free credits, no card."), signup_query="?google=1&source=tool_page"),
    dict(slug="business-email-addresses", title="Find Business Email Addresses From a Company Name",
         description="Find the business email address of a company from its name: contact and sales emails, one company or a whole list. Free credits to start.",
         h1="Business Email Addresses", crumb="Business Email Addresses",
         subtitle="Type a company name, get its business email. Or upload a list of companies and get the emails for all of them.",
         tool_html=app_box("business-email-addresses", "company_name__email", "Company name", "e.g. Tesla", "Find the email with Google"),
         script=APP_JS,
         sections=[("What you get", "<p>The company's contact email (for example sales@ or contact@ addresses), found from its website and public listings. For a specific person's email, use the LinkedIn or name email finder.</p>"),
                   ("What it costs", "<p>5 credits per company. A list of 1,000 companies costs up to 5,000 credits.</p>")],
         faq=[("Company email or a person's email?", f'This finds the company\'s own address. For a person, use <a href="{S}/find-business-email">find a business email</a> with their name and company.'),
              ("Are there free business email addresses?", "New accounts get free credits for the first lookups.")],
         related=rel(LEADS_REL, "x", 6), cta=("Find business emails", "Free credits, no card."), signup_query="?google=1&source=tool_page"),
    dict(slug="email-lookup", title="Email Lookup: Find the Person Behind an Email Address",
         description="Free email lookup: find the LinkedIn profile, name, job and company behind an email address. One address or a whole list.",
         h1="Email Lookup", crumb="Email Lookup",
         subtitle="Paste an email address and see who owns it: their LinkedIn profile, then their name, job and company.",
         tool_html=app_box("email-lookup", "email__linkedin_url", "Email address", "e.g. jane@company.com", "Look it up with Google"),
         script=APP_JS,
         sections=[("What the lookup returns", "<p>The LinkedIn profile of the person who uses the address. From the profile you get name, job title, company and location.</p>"),
                   ("What it costs", "<p>5 credits per address. Upload a CSV of emails to run a whole list.</p>"),
                   ("Good uses", "<p>Knowing who signed up to your product, qualifying inbound leads, cleaning a CRM full of bare addresses.</p>")],
         faq=[("Does it work with Gmail addresses?", "Sometimes: a personal address is only linked to a profile when the person used it publicly. Work addresses match far more often."),
              ("Is it free?", "New accounts get free credits for the first lookups.")],
         related=rel(LEADS_REL, "x", 6), cta=("Look up an email", "Free credits, no card."), signup_query="?google=1&source=tool_page"),
]


# ---- Small free tools that run in the page ----
def mini_tool(slug, title, desc, h1, subtitle, js_fn, button, placeholder, sections, faq):
    box = (CSS + f'\n  <div class="container"><div class="tb">'
           f'<label for="mtIn">Paste your text</label><textarea id="mtIn" placeholder="{placeholder}" style="min-height:140px"></textarea>'
           '<div class="tb__row"><a href="#" class="tb__btn tb__try" id="mtGo">' + button + '</a><a href="#" class="tb__btn tb__go" id="mtCopy">Copy the result</a></div>'
           '<textarea id="mtOut" readonly style="min-height:120px;margin-top:.8rem" placeholder="The result appears here"></textarea>'
           '<p class="tb__fine" id="mtInfo">Runs in your browser: nothing is sent anywhere.</p></div></div>\n')
    script = """<script>
(function () {
  var I = document.getElementById('mtIn'), O = document.getElementById('mtOut'), N = document.getElementById('mtInfo');
  function run(t) {""" + js_fn + """}
  document.getElementById('mtGo').onclick = function (e) { e.preventDefault(); var r = run(I.value); O.value = r.out; N.textContent = r.info; try { posthog.capture('mini_tool_used', { page: '""" + slug + """', n: r.n }); } catch (x) {} };
  document.getElementById('mtCopy').onclick = function (e) { e.preventDefault(); O.select(); try { document.execCommand('copy'); } catch (x) {} };
})();
</script>"""
    return dict(slug=slug, title=title, description=desc, h1=h1, crumb=h1, subtitle=subtitle, tool_html=box, script=script,
                sections=sections, faq=faq, related=rel(LEADS_REL, "x", 6),
                cta=("Need emails for a whole list of people?", "LinkFinder AI finds them from names, LinkedIn profiles or a sentence. Free credits, no card."),
                signup_query="?google=1&source=mini_tool")


UNIQ = "var seen={},out=[];for(var i=0;i<m.length;i++){var k=m[i].toLowerCase();if(!seen[k]){seen[k]=1;out.push(m[i]);}}"
PAGES += [
    mini_tool("extract-email-from-text", "Extract Email Addresses From Text (Free Online Tool)",
              "Extract every email address from any text, page or document: paste it, get a clean list without duplicates. Free, runs in your browser.",
              "Extract Emails From Text", "Paste text from a page, a PDF, a spreadsheet or an email thread. Every address is pulled out, duplicates removed.",
              "var m=t.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}/gi)||[];" + UNIQ + "return {out:out.join('\\n'),n:out.length,info:out.length+' unique email addresses found.'};",
              "Extract emails", "Paste any text with email addresses in it",
              [("How it works", "<p>The tool reads the text for anything shaped like an email address, keeps one copy of each, and lists them one per line, ready to paste into a spreadsheet.</p>")],
              [("Is my text uploaded?", "No, it is processed in your browser."), ("Can it find emails that are not in the text?", f'No. To find the email of a person you know by name or LinkedIn profile, use <a href="{S}/linkedin-email-finder">the email finder</a>.')]),
    mini_tool("phone-number-extractor", "Phone Number Extractor: Pull Phone Numbers From Text",
              "Extract phone numbers from any text: paste it and get a clean list, duplicates removed. International formats supported. Free, in your browser.",
              "Phone Number Extractor", "Paste text from a page, a directory or a document. Every phone number is pulled out, one per line.",
              "var m=(t.match(/(\\+?\\d[\\d\\s().-]{7,}\\d)/g)||[]).map(function(x){return x.trim();}).filter(function(x){return x.replace(/\\D/g,'').length>=8&&x.replace(/\\D/g,'').length<=15;});" + UNIQ + "return {out:out.join('\\n'),n:out.length,info:out.length+' unique phone numbers found.'};",
              "Extract phone numbers", "Paste any text with phone numbers in it",
              [("How it works", "<p>The tool looks for digit groups of 8 to 15 digits, with or without +, spaces, dots, dashes or brackets, and lists each number once.</p>")],
              [("Is my text uploaded?", "No, it is processed in your browser."), ("Can it find the phone of a LinkedIn profile?", f'Yes, with a different tool: <a href="{S}/linkedin-phone-number-extractor">LinkedIn phone number extractor</a>.')]),
    mini_tool("email-separator", "Email Separator: Split and Format a List of Emails",
              "Separate a list of email addresses with commas, semicolons or new lines, remove duplicates and invalid lines. Free online email separator.",
              "Email Separator", "Paste emails in any format. Get them cleaned and separated the way your email tool or CRM wants.",
              "var sep=(document.getElementById('mtSep')||{}).value||',';var m=t.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}/gi)||[];" + UNIQ + "var s=sep==='nl'?'\\n':sep==='sc'?'; ':', ';return {out:out.join(s),n:out.length,info:out.length+' unique emails.'};",
              "Separate emails", "Paste emails separated by anything",
              [("How it works", '<p>Pick the separator below the box (comma by default), then click the button. <select id="mtSep"><option value=",">Comma</option><option value="sc">Semicolon</option><option value="nl">New line</option></select></p>')],
              [("Which separator does Outlook or Gmail want?", "Both accept commas. Outlook also accepts semicolons.")]),
    mini_tool("domain-from-email-extractor", "Extract Domains From Email Addresses (Free Tool)",
              "Extract the domain from a list of email addresses: paste the emails, get the company domains without duplicates. Free, in your browser.",
              "Domain From Email Extractor", "Turn a list of email addresses into a list of company domains, one per line, duplicates removed.",
              "var m=(t.match(/[A-Z0-9._%+-]+@([A-Z0-9.-]+\\.[A-Z]{2,})/gi)||[]).map(function(x){return x.split('@')[1].toLowerCase();});" + UNIQ + "return {out:out.join('\\n'),n:out.length,info:out.length+' unique domains.'};",
              "Extract domains", "Paste email addresses",
              [("What to do with the domains", f'<p>Find the employees of each company with <a href="{S}/company-employee-finder">the employee finder</a>, or the company data with <a href="{S}/company-data-api">the company lookup</a>.</p>')],
              [("Does it remove free email domains?", "No, gmail.com and others stay in the list; delete them if you only want companies.")]),
]

# ---- Instagram export API pages ----
API_REL = [("insta-api", "InstaFinder API", "Every Instagram type"), ("instagram-scraper-api", "Instagram scraper API", "All exports"), ("api-documentation", "API documentation", "Full reference")]


def api_page(slug, title, desc, h1, typ, inp, maxr, price, what):
    code = ('<pre style="white-space:pre-wrap;background:#0f172a;color:#e2e8f0;padding:1rem;border-radius:10px;font-size:.85rem">curl -X POST https://api.linkfinderai.com \\\n'
            '  -H "Authorization: Bearer YOUR_API_KEY" -H "Content-Type: application/json" \\\n'
            f'  -d \'{{"type": "{typ}", "input_data": "{inp}", "max_results": {maxr}}}\'</pre>')
    return dict(slug=slug, title=title, description=desc, h1=h1, crumb=h1, subtitle=what,
                tool_html="", script="",
                sections=[("The request", code + "<p>The answer comes at once with a <code>job_id</code>. Poll <code>instagram_export_status</code> with that id every 15 to 30 seconds until the rows are there. Credits for <code>max_results</code> are reserved and the unused part comes back.</p>"),
                          ("Price", f"<p>{price}</p>"),
                          ("Get a key", f'<p>Create a free account: the API page of the app shows your key and runs a test call in one click. <a href="{S}/api-documentation#instagram">Full Instagram API reference</a>.</p>')],
                faq=[("Is there an SDK?", "No SDK is needed: it is one HTTPS POST. The MCP server lets Claude and other AI tools call it directly."),
                     ("Same credits as the app?", "Yes, one wallet for the app, the API and the Google Sheets add-on.")],
                related=API_REL + rel(INF_REL, "x", 3), cta=("Get your API key", "Free credits, no card."),
                signup_query="?google=1&source=api_page")


PAGES += [
    api_page("instagram-followers-api", "Instagram Followers API: Export Followers as JSON",
             "Instagram followers API: export the followers or following of any public account as JSON, up to 5,000 per call, 0.5 credit per account.",
             "Instagram Followers API", "instagram_profile_to_followers", "nike", 500, "0.5 credit per account returned, up to 5,000 per call. <code>instagram_profile_to_following</code> works the same for the accounts it follows.",
             "One POST returns the followers of any public Instagram account. Same call for the following list."),
    api_page("instagram-hashtag-api", "Instagram Hashtag API: Accounts Posting a Hashtag, as JSON",
             "Instagram hashtag API: get the accounts posting under any hashtag, or matching a keyword, as JSON. 3 credits per account.",
             "Instagram Hashtag API", "instagram_hashtag_to_accounts", "veganrecipes", 200, "3 credits per account, 10 to 1,000 per call. <code>instagram_keyword_to_accounts</code> finds accounts matching a keyword (5 to 250).",
             "Turn a hashtag into a list of accounts from your code, Zapier, Make or n8n."),
    api_page("instagram-comments-api", "Instagram Comments API: Commenters and Likers of a Post",
             "Instagram comments API: export the commenters (with their comment) or likers of any public post or reel as JSON.",
             "Instagram Comments API", "instagram_post_to_commenters", "https://www.instagram.com/p/ABC123/", 200, "3 credits per commenter (10 to 2,000 per call), 1 per liker with <code>instagram_post_to_likers</code> (10 to 100).",
             "One POST returns the people who commented on a post, with what they wrote."),
]
