"""InstaFinder AI cluster, wave 3 (30 Dec 2026, owner: "all the pages we have for
LinkFinder AI, build them for InstaFinder AI with the Instagram aspect": the
alternative pages and the bulk pages).

Competitor facts, checked 30 Dec 2026 and attributed on the page (never stated as
our own reading of their pricing page unless it is):
- IGLeads: Instagram (and other networks) email scraper, no Instagram login, flat
  monthly plans: Starter $59, Business $149, Unlimited $299 a month (Prospeo's 2026
  review, quoting IGLeads' pricing page); emails per month 10k / 50k / unlimited.
- Inflact: Instagram marketing toolkit (influencer search, profile analyzer, hashtag
  generator, DM tools, automation); paid plans from about $49 a month (Tekpon,
  AffMaven 2026 reviews).
- Apify apify/instagram-scraper: pay per result, $1.50-$2.70 per 1,000 results
  depending on the Apify plan (Apify Store, Dec 2026); many community actors.
- MailerFind: Instagram audience extraction + email finding + sending in one
  subscription; Starter $97, Enterprise $297, Unlimited $997 a month (GetApp); credits
  are spent per profile analysed (Tomba's review).
Our facts: docs/insta-finder.md (3 credits per email or phone found, nothing on a
miss; 0.5 credit per follower exported; 1 credit per profile; no login, no cookies).
Bulk = the app's CSV upload, which runs every InstaFinder lookup on a list.
"""
from pages_e_instagram import APP, S, related

EXPORTS = f"{S}/insta-exports"
CMP_CSS = ('<style>table.cmp{width:100%;border-collapse:collapse;font-size:.92rem;margin:1rem 0}'
           'table.cmp th,table.cmp td{border:1px solid #e5e7eb;padding:.6rem .8rem;text-align:left;vertical-align:top}'
           'table.cmp th{background:#f9fafb}</style>\n')


def card(checks, actions, note):
    return dict(checks=checks, actions=actions, card_note=note)


def cmp_table(name, rows):
    body = "".join(f"<tr><td>{a}</td><td>{b}</td><td>{c}</td></tr>" for a, b, c in rows)
    return (f'<table class="cmp"><tr><th></th><th>InstaFinder AI</th><th>{name}</th></tr>{body}</table>')


OURS_BILLING = "Credits per result: 3 per email or phone found, 0.5 per follower exported, 1 per profile. Nothing on a miss."


def alternative(slug, name, title, desc, subtitle, them, rows, when_them, faq):
    return dict(
        slug=slug, title=title, description=desc, h1=f"{name} Alternative", crumb=f"{name} Alternative",
        subtitle=subtitle,
        **card(["Emails and phones from the contact button, bio, link in bio and website",
                "Follower, following, likers, commenters and hashtag exports",
                "No Instagram login or cookies, ever",
                "Pay per result; misses cost nothing"],
               [("Try InstaFinder AI free", APP), ("See the exports", EXPORTS)],
               "Prices of other tools change often: check their own pricing page before you decide."),
        sections=[
            (f"What {name} is", f"\n      <p>{them}</p>"),
            (f"InstaFinder AI vs {name}", "\n      " + cmp_table(name, rows)),
            (f"When {name} is the better choice", f"\n      <p>{when_them}</p>"),
            ("Switching in five minutes", """
      <ol>
        <li>Create a free InstaFinder AI account (it comes with credits, no card).</li>
        <li>Run the same job you run today: <a href="https://linkfinderai.com/export-instagram-followers">a follower export</a>, <a href="https://linkfinderai.com/instagram-hashtag-scraper">a hashtag</a>, or your own list of usernames.</li>
        <li>Add emails and phones to the list in one click, and compare what you get per dollar.</li>
      </ol>"""),
        ],
        faq=faq, related=related(slug), extra_css=CMP_CSS,
        cta=(f"Compare with {name} on your own list", "Free credits, no card. Run a real job and count the results."),
    )


PAGES = [
    alternative(
        "igleads-alternative", "IGLeads",
        "IGLeads Alternative: Instagram Emails Without a Monthly Plan",
        "An IGLeads alternative for Instagram emails and phones: pay per result instead of a flat monthly plan, with follower, likers and hashtag exports. No login.",
        "IGLeads sells Instagram email scraping as a flat monthly plan. InstaFinder AI charges per email found, so a small list costs a small amount.",
        "IGLeads is a cloud email scraper for Instagram and other networks (TikTok, LinkedIn, Facebook, Google Maps). You enter a keyword, hashtag or account, it collects public emails, and you download a CSV. It does not need your Instagram login. According to Prospeo's 2026 review, quoting IGLeads' pricing page, plans are $59 (10,000 emails a month), $149 (50,000) and $299 (unlimited) a month.",
        [("Billing", OURS_BILLING, "Flat monthly plan (from about $59 a month, per Prospeo's 2026 review)"),
         ("Instagram login", "Never", "Not required"),
         ("Email sources", "Contact button, bio, link in bio, website (contact page too)", "Public profile data"),
         ("Email checks", "Junk dropped; domain must accept mail before you are charged", "See their documentation"),
         ("Exports", "Followers, following, likers, commenters, hashtag, keyword search", "Followers, hashtags, keywords and more"),
         ("Other networks", "Instagram here; LinkedIn in LinkFinder AI, same account", "Several networks in one plan")],
        "If you scrape tens of thousands of emails every month across several networks, a flat plan like IGLeads' can cost less per email. If your volume varies, or you mostly work on Instagram, paying per email found usually costs less.",
        [("Is InstaFinder AI cheaper than IGLeads?", "For small and irregular volumes, usually: 1,000 emails found cost 3,000 credits, and months with no work cost nothing. At very high, steady volume, a flat plan can win."),
         ("Does either tool need my Instagram account?", "Neither does, according to IGLeads' own listings. InstaFinder AI never uses your account or cookies.")],
    ),
    alternative(
        "inflact-alternative", "Inflact",
        "Inflact Alternative for Instagram Lead Lists and Emails",
        "An Inflact alternative focused on leads: export followers, likers and hashtag accounts, then get their emails and phones. Pay per result, no Instagram login.",
        "Inflact is an Instagram growth and marketing toolkit. If what you need is a list of accounts with their emails, InstaFinder AI does that one job, per result.",
        "Inflact is an Instagram marketing suite: influencer search, profile analyzer, hashtag generator, direct-message tools and growth automation, sold as monthly plans (from about $49 a month according to Tekpon's and AffMaven's 2026 reviews).",
        [("Main job", "Lead lists: accounts, emails and phones", "Growing and managing Instagram accounts"),
         ("Billing", OURS_BILLING, "Monthly plans (from about $49, per 2026 reviews)"),
         ("Instagram login", "Never", "Some tools work on your connected account"),
         ("Emails", "Contact button, bio, link in bio, website", "See their plans"),
         ("Exports", "Followers, following, likers, commenters, hashtag, keyword", "See their plans")],
        "If you want to schedule posts, automate engagement and analyze your own growth in one place, Inflact covers more ground. If you want contacts to reach outside Instagram, InstaFinder AI is the narrower, cheaper tool.",
        [("Can I use both?", "Yes. Many teams find creators in a growth tool, then put the shortlist through InstaFinder AI to get emails."),
         ("Does InstaFinder AI post or automate my account?", "No. It never touches your Instagram account.")],
    ),
    alternative(
        "apify-instagram-scraper-alternative", "Apify Instagram Scraper",
        "Apify Instagram Scraper Alternative: No Setup, Emails Included",
        "An alternative to Apify's Instagram scrapers: the same exports without configuring actors, plus emails and phones of the accounts. Pay per result.",
        "Apify's Instagram actors are powerful and cheap at volume, but you pick, configure and chain them yourself. InstaFinder AI runs the common jobs in one app and adds the contacts.",
        "Apify is a platform of scrapers (\"actors\"). The official apify/instagram-scraper is paid per result, from $1.50 to $2.70 per 1,000 results depending on your Apify plan (Apify Store, December 2026), and hundreds of community actors cover followers, likers, comments or hashtags, each with its own input format and output fields.",
        [("Setup", "None: pick an export, paste a username, post or hashtag", "Choose an actor, set its input, run, clean the output"),
         ("Billing", OURS_BILLING, "Per result or per run, per actor"),
         ("Emails and phones", "Built in, from the contact button, bio and website", "Separate actors, combined by you"),
         ("Output", "One clean CSV per job, the same columns every time", "Different fields per actor"),
         ("Best for", "Marketing and sales teams", "Developers and data teams")],
        "If you write code, need raw post-level data at large scale, or want to schedule runs into your own pipeline, Apify is the more flexible choice. If you want a list of people with their contacts without writing anything, InstaFinder AI is quicker.",
        [("Is the data the same?", "Both read public Instagram data. InstaFinder AI focuses on accounts and their contacts rather than every field of every post."),
         ("Is there an API?", "Yes, for profile lookups: see <a href=\"https://linkfinderai.com/insta-api\">InstaFinder AI API &amp; MCP</a>.")],
    ),
    alternative(
        "mailerfind-alternative", "MailerFind",
        "MailerFind Alternative: Instagram Emails, Pay Only When Found",
        "A MailerFind alternative for Instagram email lists: you pay per email found, not per profile analysed, and there is no monthly plan to keep.",
        "MailerFind bundles Instagram audience extraction, email finding and sending in one subscription. InstaFinder AI does the finding, and you pay per email found.",
        "MailerFind extracts Instagram audiences, finds the public emails and lets you send campaigns from the same tool. GetApp lists Starter at $97, Enterprise at $297 and Unlimited at $997 a month, and Tomba's review notes that credits are spent per profile analysed, whether or not it has an email.",
        [("Billing", OURS_BILLING, "Monthly plans ($97 / $297 / $997 per GetApp), credits per profile analysed"),
         ("What a miss costs", "Nothing", "A credit (per Tomba's review)"),
         ("Sending", "Not included: export to your email tool", "Built in"),
         ("Instagram login", "Never", "See their documentation"),
         ("Exports", "Followers, following, likers, commenters, hashtag, keyword", "Audience extraction")],
        "If you want extraction and sending in one tool and run campaigns every month, MailerFind's bundle can be convenient. If you already have an email tool (Instantly, lemlist, Smartlead...) and only need the list, paying per email found is usually cheaper.",
        [("How many Instagram profiles have an email?", "It depends on the audience: brands and creators often publish one, personal accounts rarely. That is why paying per email found matters."),
         ("Can I send emails from InstaFinder AI?", "No. Download the CSV and import it into your sending tool.")],
    ),
    dict(
        slug="bulk-instagram-email-finder",
        title="Bulk Instagram Email Finder: Emails for a CSV of Usernames",
        description="Upload a CSV of Instagram usernames or profile URLs and get each account's public email back in the same file. 3 credits per email found, nothing on a miss.",
        h1="Bulk Instagram Email Finder",
        crumb="Bulk Instagram Email Finder",
        subtitle="Upload a CSV of Instagram usernames or profile links. Each account's contact button, bio, link in bio and website are read, and the emails come back in your file.",
        **card(["CSV or pasted list of usernames or profile URLs",
                "Your columns are kept; an email column is added",
                "Every email's domain is checked for a mail server",
                "3 credits per email found, nothing on a miss"],
               [("Upload a list", APP), ("One account first", f"{S}/instagram-email-finder")],
               "Keep the tab open while the list runs: you see each row fill in as it is found."),
        sections=[
            ("What the CSV needs", """
      <p>One column with the Instagram username (<code>nike</code>, <code>@nike</code>) or the profile URL (<code>https://www.instagram.com/nike/</code>). Other columns (name, notes, deal stage) are kept as they are.</p>"""),
            ("What comes back", """
      <ul class="plain">
        <li>The email, and where it was found (contact button, bio, website)</li>
        <li>The account's display name, followers and category, so you can sort the list</li>
        <li>An empty cell when the account publishes no email; that row costs nothing</li>
      </ul>"""),
            ("No list yet?", """
      <p>Build one first: <a href="https://linkfinderai.com/export-instagram-followers">export the followers</a> of an account, the <a href="https://linkfinderai.com/export-instagram-likes">likers</a> of a post or the accounts under a <a href="https://linkfinderai.com/instagram-hashtag-scraper">hashtag</a>, then click <strong>Find their emails</strong>.</p>"""),
        ],
        faq=[("How many usernames can I upload?", "As many as your credits cover. Credits are only used for emails found."),
             ("Can I get phones in the same run?", "Yes, choose the phone lookup on the same list: 3 credits per number found.")],
        related=related("bulk-instagram-email-finder"),
        cta=("Upload your list", "Free credits, no card."),
    ),
    dict(
        slug="bulk-instagram-phone-number-finder",
        title="Bulk Instagram Phone Number Finder: Phones for a List",
        description="Upload a list of Instagram business accounts and get the phone number each one publishes. 3 credits per number found, nothing when there is none.",
        h1="Bulk Instagram Phone Number Finder",
        crumb="Bulk Instagram Phone Finder",
        subtitle="For lists of shops, salons, restaurants and local businesses on Instagram: upload the usernames and get the phone number each account publishes.",
        **card(["Reads the Call button, bio, link in bio and website",
                "International format, fake numbers refused",
                "Your columns kept, a phone column added",
                "3 credits per number found"],
               [("Upload a list", f"{APP}?tool=phone"), ("One account first", f"{S}/instagram-phone-number-finder")],
               "Personal accounts rarely publish a phone; business accounts often do."),
        sections=[
            ("Building a list of local businesses", """
      <p>Start from a niche hashtag (<code>#miamibarber</code>) with the <a href="https://linkfinderai.com/instagram-hashtag-scraper">hashtag scraper</a>, or a keyword search of accounts, then run the phone lookup on the whole list. Add <a href="https://linkfinderai.com/bulk-instagram-email-finder">emails</a> in the same go.</p>"""),
            ("What the file needs", """
      <p>One column with the username or profile URL. Everything else is kept.</p>"""),
        ],
        faq=[("Do you return the phone number used to sign up?", "No. Only numbers the account made public. Instagram never shows the sign-up number."),
             ("Is my Instagram account used?", "No, never.")],
        related=related("bulk-instagram-phone-number-finder"),
    ),
    dict(
        slug="bulk-instagram-profile-scraper",
        title="Bulk Instagram Profile Scraper: Data for a List of Accounts",
        description="Scrape a list of Instagram profiles at once: name, bio, followers, following, posts, website, Instagram ID, business and verified flags. 1 credit per profile.",
        h1="Bulk Instagram Profile Scraper",
        crumb="Bulk Instagram Profile Scraper",
        subtitle="Upload usernames or profile URLs and get each account's public data in one CSV: name, bio, followers, following, posts, website, ID, verified and business flags.",
        **card(["Name, bio, website and category",
                "Followers, following and posts",
                "Instagram ID, verified, business and private flags",
                "1 credit per profile"],
               [("Upload a list", APP), ("One profile first", f"{S}/instagram-username-search")],
               "Use it to vet a creator shortlist or clean a list of accounts before outreach."),
        sections=[
            ("Typical uses", """
      <ul class="plain">
        <li><strong>Influencer shortlists</strong>: followers, posts and website for every candidate, then the <a href="https://linkfinderai.com/instagram-profile-analyzer">engagement rate</a> for the finalists.</li>
        <li><strong>Lead lists</strong>: keep business accounts in your category, drop private and inactive ones.</li>
        <li><strong>Tracking</strong>: the Instagram ID stays the same when a username changes.</li>
      </ul>"""),
            ("Then add contacts", """
      <p>Run the <a href="https://linkfinderai.com/bulk-instagram-email-finder">bulk email finder</a> or <a href="https://linkfinderai.com/bulk-instagram-phone-number-finder">phone finder</a> on the same list.</p>"""),
        ],
        faq=[("Can it scrape private accounts?", "Only their public header (name, counts, bio)."),
             ("Is there an API for this?", "Yes: <a href=\"https://linkfinderai.com/insta-api\">InstaFinder AI API &amp; MCP</a> runs the same profile lookup.")],
        related=related("bulk-instagram-profile-scraper"),
    ),
]

for _p in PAGES:
    _p.setdefault("signup_query", "?intent=insta")
