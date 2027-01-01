"""InstaFinder AI page cluster (29 Dec 2026, owner: "rework the Instagram pages,
make a cluster, link them all to an Instagram product inside linkfinderai.com").

Volumes are Semrush US, checked 29 Dec 2026 (volume / KD):
  instagram username search 2,400 / 9      instagram follower export 1,300 / 24
  instagram profile analyzer 390 / 6       instagram id lookup 260 / 23
  instagram id finder 260 / 33             instagram user id finder 170 / 19
  how to find someone's email on instagram 170 / 16
  instagram followers export 140 / 2       instagram lead generation 110 / 15

Every page carries a working widget (js/lf-ig-widget.js) backed by the same
instagram_profile_to_instagram_info branch the app and API use. Facts used here,
all checked 29 Dec 2026: a profile lookup costs 1 credit (charged server-side),
it returns name, bio, followers, following, posts, Instagram ID, website,
business/verified/private flags and the latest 12 posts with likes and comments.
Updated later on 29 Dec 2026: exports run in the app (/insta-exports, edge
function insta-finder): followers/following 0.5 credit per account exported,
likers 1 credit each, commenters, hashtag and keyword rows 3 credits each; email or phone from
the contact button, bio, link-in-bio or website 7 credits per result found.
Never claim more than that.
"""
S = "https://linkfinderai.com"
APP = f"{S}/insta-finder"

WIDGET_JS = '<script src="/js/lf-tools-key.js"></script>\n<script src="/js/lf-ig-widget.js"></script>'


def widget(mode):
    return f'  <div class="container">\n    <div data-lf-ig data-mode="{mode}"></div>\n  </div>\n'


IG_RELATED = [
    ("insta-finder-ai", "InstaFinder AI", "Every Instagram tool, single or bulk"),
    ("instagram-profile-url-finder", "Instagram profile finder", "Find an account from a name"),
    ("instagram-email-finder", "Instagram email finder", "The email behind an account"),
    ("instagram-username-search", "Instagram username search", "Look up any username"),
    ("instagram-id-finder", "Instagram ID finder", "The numeric ID of an account"),
    ("instagram-profile-analyzer", "Instagram profile analyzer", "Engagement rate and posting rhythm"),
    ("export-instagram-followers", "Export Instagram followers", "Followers of any public account, as CSV"),
    ("instagram-lead-generation", "Instagram lead generation", "From accounts to contacts"),
    # 30 Dec 2026 (pages_f_instagram.py)
    ("linkedin-to-instagram", "LinkedIn to Instagram", "Find the Instagram of a LinkedIn profile"),
    ("instagram-account-details-by-url", "Instagram account details by URL", "Who is behind a profile link"),
    ("instagram-phone-number-finder", "Instagram phone number finder", "The number on a business account"),
    ("instagram-email-scraper", "Instagram email scraper", "Emails for a whole list of accounts"),
    ("export-instagram-likes", "Export Instagram likes", "Everyone who liked a post"),
    ("instagram-comment-exporter", "Instagram comment exporter", "Every commenter on a post"),
    ("instagram-hashtag-scraper", "Instagram hashtag scraper", "Accounts posting under a hashtag"),
    ("export-instagram-following", "Export Instagram following", "Accounts an account follows"),
    ("best-instagram-email-finders", "Best Instagram email finders", "Tools compared"),
    ("best-instagram-follower-export-tools", "Best follower export tools", "Tools compared"),
    ("phantombuster-instagram-alternative", "PhantomBuster Instagram alternative", "Pay per result, no cookies"),
    # 30 Dec 2026 (pages_g_instagram.py): the LinkFinder families, Instagram side
    ("igleads-alternative", "IGLeads alternative", "Pay per email found"),
    ("inflact-alternative", "Inflact alternative", "Lead lists, not growth tools"),
    ("apify-instagram-scraper-alternative", "Apify Instagram scraper alternative", "No setup, emails included"),
    ("mailerfind-alternative", "MailerFind alternative", "Pay only when found"),
    ("bulk-instagram-email-finder", "Bulk Instagram email finder", "Emails for a CSV of usernames"),
    ("bulk-instagram-phone-number-finder", "Bulk Instagram phone finder", "Phones for a list of businesses"),
    ("bulk-instagram-profile-scraper", "Bulk Instagram profile scraper", "Data for a list of accounts"),
    # 31 Dec 2026 (pages_h_2026_12.py): GSC gap pages
    ("instagram-finder", "Instagram finder", "Find accounts by name, keyword or username"),
    ("instagram-scraper", "Instagram scraper", "Every Instagram export in one place"),
    ("instagram-keyword-search", "Instagram keyword search", "Accounts matching a keyword, as CSV"),
    ("find-instagram-by-phone-number", "Find Instagram by phone number", "The account behind a business number"),
    # 1 Jan 2027 (pages_j_2027_01.py): tool pages that open their own export after signup
    ("instagram-follower-export-tool", "Instagram follower export tool", "Followers of any account to CSV"),
    ("instagram-following-export-tool", "Instagram following export tool", "Who an account follows"),
    ("instagram-post-scraper", "Instagram post scraper", "Likers and commenters of a post"),
    ("scrape-instagram-profiles-by-niche", "Scrape 1,000 profiles in a niche", "From hashtags to a list"),
    ("instagram-profile-scraper", "Instagram profile scraper", "Bio, followers, website"),
    ("instagram-account-scraper", "Instagram account scraper", "One account or a list"),
    ("instagram-data-scraper", "Instagram data scraper", "Every export and its price"),
]


def related(*skip):
    """The home and the main traffic page on every page, then 6 others that rotate
    with the page, so every page of the cluster gets links from several others."""
    fixed = [r for r in IG_RELATED[:2] if r[0] not in skip]
    rest = [r for r in IG_RELATED[2:] if r[0] not in skip]
    k = sum(map(ord, "".join(skip))) % max(1, len(rest))
    return fixed + (rest[k:] + rest[:k])[:6]


PAGES = [
    dict(
        slug="instagram-username-search",
        title="Instagram Username Search: Look Up Any Account (Free)",
        description="Search an Instagram username and see the account behind it: name, bio, followers, posts, website, Instagram ID and whether it is a business. Free, no login.",
        h1="Instagram Username Search",
        crumb="Instagram Username Search",
        subtitle="Type a username and see the public account behind it: name, bio, followers, posts, website, Instagram ID, and whether it is verified or a business. No Instagram login needed.",
        tool_html=widget("details"),
        script=WIDGET_JS,
        sections=[
            ("What a username search shows", """
      <p>Every Instagram account has a unique username, the part after <code>instagram.com/</code>. Searching it returns what the account shows publicly:</p>
      <ul class="plain">
        <li>Display name, bio and the link in the bio</li>
        <li>Followers, following and number of posts</li>
        <li>The numeric Instagram ID, which never changes even when the username does</li>
        <li>Verified, business and private flags, and the business category when there is one</li>
      </ul>
      <p>Private accounts show their header (name, counts, bio) but not their posts.</p>"""),
            ("Searching for a person instead of a username", """
      <p>If you know someone's name but not their username, the <a href="https://linkfinderai.com/instagram-profile-url-finder">Instagram profile finder</a> searches by first name, last name and optionally company or city, and returns their profile URL.</p>
      <p>For a list of usernames, <a href="https://linkfinderai.com/insta-finder">InstaFinder AI</a> runs the whole list and gives you one CSV, at 1 credit per account.</p>"""),
            ("Why the search box in the Instagram app is not enough", """
      <p>The app's search mixes usernames, display names and suggestions, needs a login, and shows one account at a time. A username search here returns the exact account, works without an account, and gives the data in a form you can copy or export.</p>"""),
        ],
        faq=[
            ("Is the Instagram username search free?", "Your first lookup is free with no account. After that, a free InstaFinder AI account comes with credits, and each lookup costs 1 credit."),
            ("Can I get the email of the account too?", "Yes. InstaFinder AI reads the email from the account's contact button, bio, link-in-bio page and website, at 7 credits per email found and nothing when there is none."),
            ("Does the account owner know I searched them?", "No. The lookup reads the public profile; Instagram does not notify anyone."),
            ("Can I search a private account?", "You get its public header: name, bio, follower and post counts. Posts of private accounts stay private."),
            ("Can I check if a username is taken?", "Yes. If no account comes back, the username is not in use by a public account right now."),
        ],
        related=related("instagram-username-search"),
        cta=("Look up a whole list of usernames", "Upload your usernames to InstaFinder AI and download one CSV, with emails if you want them. Free account, no card."),
    ),
    dict(
        slug="instagram-id-finder",
        title="Instagram ID Finder: Get the User ID of Any Account",
        description="Find the numeric Instagram user ID of any account from its username or profile URL. Free lookup, no login, with followers, bio and website.",
        h1="Instagram ID Finder",
        crumb="Instagram ID Finder",
        subtitle="Paste a username or profile URL to get the account's numeric Instagram user ID, with its name, followers and bio.",
        tool_html=widget("id"),
        script=WIDGET_JS,
        sections=[
            ("What the Instagram ID is", """
      <p>Behind every username, Instagram stores a numeric user ID. The username can change; the ID does not. That makes the ID the reliable key when you:</p>
      <ul class="plain">
        <li>Track an account over time, even after it renames itself</li>
        <li>Connect to the Instagram Graph API or an automation tool that asks for a user ID</li>
        <li>De-duplicate a list of creators collected from different places</li>
      </ul>"""),
            ("How to find it", """
      <ol>
        <li>Copy the username, or the full profile URL, of the account.</li>
        <li>Paste it in the box above and click <strong>Find Instagram ID</strong>.</li>
        <li>The ID shows with the account's name and counts, so you can check it is the right one.</li>
      </ol>
      <p>For many accounts at once, paste the list into <a href="https://linkfinderai.com/insta-finder">InstaFinder AI</a>; the CSV has an ID column.</p>"""),
        ],
        faq=[
            ("Does an Instagram ID change when the username changes?", "No. The numeric ID stays the same for the life of the account."),
            ("Can I find a username from an ID?", "Not with this tool yet. It goes from username or URL to ID."),
            ("Is it free?", "The first lookup is free without an account; after that it costs 1 credit per account on a free InstaFinder AI account."),
        ],
        related=related("instagram-id-finder"),
    ),
    dict(
        slug="instagram-profile-analyzer",
        title="Instagram Profile Analyzer: Engagement Rate & Stats (Free)",
        description="Analyze any public Instagram account: engagement rate over its latest posts, average likes and comments, posting rhythm, followers and bio. Free first check.",
        h1="Instagram Profile Analyzer",
        crumb="Instagram Profile Analyzer",
        subtitle="Check whether an account's audience is real before you pay it: engagement rate over its latest posts, average likes and comments, and how often it posts.",
        tool_html=widget("analyzer"),
        script=WIDGET_JS,
        sections=[
            ("How the engagement rate is calculated", """
      <p>We take the account's latest posts (usually the last 12), add the likes and comments on each, average them, and divide by the follower count:</p>
      <p><code>engagement rate = (average likes + average comments) / followers × 100</code></p>
      <p>Accounts that hide like counts are averaged on what Instagram shows, so their rate reads lower.</p>"""),
            ("What a good engagement rate looks like", """
      <p>As a rough guide, small accounts (under 10,000 followers) often sit between 2% and 6%, and very large accounts under 1%. What matters more is comparison: check a creator against others of the same size in the same niche. A large account with a rate far below its peers, or a sudden follower jump with flat likes, is worth a closer look before a paid partnership.</p>"""),
            ("Checking a shortlist of creators", """
      <p>Vetting influencers one by one is slow. In <a href="https://linkfinderai.com/insta-finder">InstaFinder AI</a>, upload the usernames of your shortlist, run them together and download one CSV with followers, bio and website for each, at 1 credit per account. Add their emails in the same run, at 7 credits per email found.</p>"""),
        ],
        faq=[
            ("Is this Instagram analyzer free?", "The first analysis is free with no account. After that, each account costs 1 credit on a free InstaFinder AI account."),
            ("Do I need to log in to Instagram?", "No. It reads the public profile only."),
            ("Can it analyze a private account?", "Only the header (followers, bio). Posts of private accounts are not visible, so there is no engagement rate."),
        ],
        related=related("instagram-profile-analyzer"),
    ),
    dict(
        slug="how-to-find-someones-email-on-instagram",
        title="How to Find Someone's Email on Instagram (3 Ways)",
        description="Where Instagram accounts publish an email (bio, contact button, linked website), how to check each one, and a free tool that reads them for you.",
        h1="How to Find Someone's Email on Instagram",
        crumb="Find an Email on Instagram",
        subtitle="Instagram has no public email directory, but many accounts publish one. Here are the three places to look, and a tool that checks all of them for you.",
        tool_html=widget("email"),
        script=WIDGET_JS,
        sections=[
            ("1. The bio", """
      <p>Creators and small brands often write their email straight into the bio, sometimes spelled out ("name at gmail dot com") to avoid spam bots. The tool above reads the bio and pulls out any address written in it.</p>"""),
            ("2. The Email button (business and creator accounts)", """
      <p>Business and creator accounts can add a contact button under the bio. On the Instagram mobile app, open the profile and tap <strong>Email</strong> or <strong>Contact</strong>. This button is only shown inside the app, but the address behind it is public: <a href="https://linkfinderai.com/insta-finder?tool=email">InstaFinder AI</a> reads it for you, along with the bio and website, at 7 credits per email found.</p>"""),
            ("3. The website in the bio", """
      <p>When the bio links to the account's own website (not a link-in-bio page), the contact page usually lists an email. The tool above opens that website and returns the contact email it publishes.</p>
      <div class="note">Every email shown comes from what the account publishes: contact button, bio, link-in-bio page or website. Nothing is guessed or bought from a database.</div>"""),
            ("When there is no email", """
      <p>Personal accounts rarely publish one. If the person works at a company, their work email is usually easier to find from their name: the <a href="https://linkfinderai.com/find-email-by-name">email finder by name</a> works from a name and the company's domain, and the <a href="https://linkfinderai.com/instagram-profile-url-finder">Instagram profile finder</a> works the other way, from a name to their Instagram.</p>"""),
        ],
        faq=[
            ("Can you see the email of any Instagram account?", "No. You can only see an email the account chose to publish, in its bio, on its contact button or on its website."),
            ("Is it legal to email someone I found on Instagram?", "Reading a published email is fine. Sending to it is governed by anti-spam and privacy laws where the person lives (CAN-SPAM, GDPR), so keep it relevant and easy to opt out of."),
            ("How do I find the emails of many accounts?", "Upload the usernames to InstaFinder AI; it checks the contact button, bio and website of each and returns one CSV, at 7 credits per email found and nothing for accounts without one."),
            ("Can I get the emails of an account's followers?", "Yes. Export the followers in InstaFinder AI (0.5 credit per follower), then run the email finder on the list with one click."),
        ],
        related=related("instagram-email-finder"),
    ),
    dict(
        slug="export-instagram-followers",
        title="Export Instagram Followers to CSV (Any Public Account)",
        description="How to export Instagram followers: your own with Instagram's download tool, any public account's with InstaFinder AI, as a CSV with bio, follower counts and emails.",
        h1="Export Instagram Followers to CSV",
        crumb="Export Instagram Followers",
        subtitle="Download your own followers from Instagram, or get the follower list of any public account as a CSV, with each follower's name, bio, follower count and public email when there is one.",
        checks=[
            "Your own followers: Instagram's free data download, step by step",
            "Any public account's followers: exported for you as a CSV",
            "Then the email of each follower, in one click",
        ],
        actions=[("Export followers now", f"{S}/insta-exports"), ("Look up one account first", f"{S}/instagram-username-search")],
        card_note="0.5 credit per follower exported. You set the maximum number of followers before it runs, so you know the cost up front.",
        sections=[
            ("Export your own followers (free, from Instagram)", """
      <ol>
        <li>In the Instagram app, open <strong>Settings &gt; Accounts Center &gt; Your information and permissions &gt; Download your information</strong>.</li>
        <li>Choose <strong>Some of your information</strong>, then <strong>Followers and following</strong>.</li>
        <li>Pick the format (HTML or JSON) and submit. Instagram emails you a download link, usually within a few hours.</li>
      </ol>
      <p>The file lists usernames and the date each person followed you. It does not include their bio, follower counts or contact details; <a href="https://linkfinderai.com/insta-finder">InstaFinder AI</a> can add those for the whole list.</p>"""),
            ("Export another account's followers", """
      <p>Instagram does not offer this, so it is done by reading the public follower list of the account. That is what the follower export in InstaFinder AI does, for public accounts only:</p>
      <ul class="plain">
        <li>Open <a href="https://linkfinderai.com/insta-exports">Exports</a>, type the account and the maximum number of followers you want.</li>
        <li>It costs 0.5 credit per follower exported, so 1,000 followers is 500 credits.</li>
        <li>You get a CSV with each follower's username and name, and can run the email finder on the whole list in one click (7 credits per email found).</li>
      </ul>
      <p>Typical uses: finding micro-influencers who already follow a competitor, building an audience list for a launch, or checking who follows a brand before a partnership.</p>"""),
            ("Do not use your own account for scraping", """
      <p>Browser extensions that scroll a follower list while logged in to your Instagram account get that account rate-limited or blocked. Our export does not use your Instagram account at all.</p>"""),
        ],
        faq=[
            ("Can I export the followers of any Instagram account?", "Of any public account, yes, through an export request. Private accounts' follower lists are not visible, so they cannot be exported."),
            ("How much does a follower export cost?", "0.5 credit per follower exported. Emails for those followers are optional, at 7 credits per email found."),
            ("Does Instagram let me download my own followers?", "Yes, from Download your information in Accounts Center. It gives usernames and follow dates."),
        ],
        related=related("export-instagram-followers"),
        cta=("Get a follower list you can use", "Export followers in InstaFinder AI. Free account, no card."),
    ),
    dict(
        slug="instagram-lead-generation",
        title="Instagram Lead Generation: From Accounts to Contacts",
        description="A practical Instagram lead generation workflow: find the accounts, check they are worth it, get their public emails, and export the list to your CRM.",
        h1="Instagram Lead Generation",
        crumb="Instagram Lead Generation",
        subtitle="Instagram is full of shops, creators and local businesses that never show up in B2B databases. Here is how to turn the right accounts into a contact list.",
        checks=[
            "Find accounts: competitors' followers, hashtags, a list of names",
            "Qualify them: followers, engagement rate, business category",
            "Get the email and website for each, as one CSV",
        ],
        actions=[("Open InstaFinder AI", APP), ("Try a free lookup", f"{S}/instagram-username-search")],
        sections=[
            ("Step 1: build the list of accounts", """
      <ul class="plain">
        <li><strong>Followers of a competitor or a niche leader.</strong> The people who follow them are already interested. <a href="https://linkfinderai.com/export-instagram-followers">Export the followers</a> of a public account.</li>
        <li><strong>A list of names you already have.</strong> Turn names into accounts with the <a href="https://linkfinderai.com/instagram-profile-url-finder">Instagram profile finder</a>.</li>
        <li><strong>Hashtags and posts.</strong> <a href="https://linkfinderai.com/insta-exports">Export</a> the accounts posting under the hashtags your buyers use, or the people who liked and commented on a post.</li>
      </ul>"""),
            ("Step 2: keep only the accounts worth contacting", """
      <p>Run the usernames through <a href="https://linkfinderai.com/insta-finder">InstaFinder AI</a>. For each account you get followers, business flag and category, bio and website, so you can filter in a spreadsheet: business accounts only, a follower range, a category. For creators, the <a href="https://linkfinderai.com/instagram-profile-analyzer">profile analyzer</a> shows engagement rate.</p>"""),
            ("Step 3: get a way to reach them", """
      <p>The email finder reads each account's contact button, bio and website for a published email, at 7 credits per email found. For brands with a team behind them, find the right person on LinkedIn with <a href="https://linkfinderai.com/linkedin-url-finder">LinkFinder AI</a> and get their work email; both products share one credit balance.</p>
      <div class="note">Contact people about something relevant to them, say who you are, and make it easy to opt out. That keeps you within anti-spam rules and gets more replies.</div>"""),
        ],
        faq=[
            ("Is Instagram good for B2B lead generation?", "For businesses that sell to shops, creators, restaurants, salons, coaches or DTC brands, yes: many of them are easier to find on Instagram than in B2B databases."),
            ("How much does it cost?", "1 credit per profile looked up, 7 credits per email found, 0.5 credit per follower exported. A free account comes with credits to try it."),
        ],
        related=related("instagram-lead-generation"),
    ),
    dict(
        slug="instagram-follower-scraper",
        overwrite=True,
        title="Instagram Follower Scraper: Export Followers Safely",
        description="How Instagram follower scrapers work, the risk to your account, and a safer way to get the followers of a public account as a CSV with profiles and emails.",
        h1="Instagram Follower Scraper",
        crumb="Instagram Follower Scraper",
        subtitle="What follower scrapers do, why the logged-in kind gets accounts blocked, and how to get a public account's follower list as a CSV without using your own Instagram account.",
        checks=[
            "How follower scrapers work, and what Instagram blocks",
            "Follower lists of public accounts, exported without your login",
            "Then each follower's email, in one click",
        ],
        actions=[("Export followers now", f"{S}/insta-exports"), ("How to export followers", f"{S}/export-instagram-followers")],
        card_note="0.5 credit per follower (500 for 1,000), no Instagram login. First 5 followers free before you pay.",
        sections=[
            ("How follower scrapers work", """
      <p>A follower list is visible on any public account. Scrapers read it page by page and save each follower. The difference between tools is how they read it:</p>
      <ul class="plain">
        <li><strong>Browser extensions and desktop bots</strong> scroll the list while logged in to your Instagram account. Instagram limits how fast an account can do this, and accounts that push past it get blocked.</li>
        <li><strong>Hosted exports</strong> read the public list without your account, so the risk does not land on you.</li>
      </ul>"""),
            ("What you get from our export", """
      <p>For a public account you name, a CSV with each follower's username and name. From there, <a href="https://linkfinderai.com/insta-finder">InstaFinder AI</a> adds each follower's email (7 credits per email found) or full profile (1 credit each), so you can filter for business accounts or a follower range.</p>
      <div class="note">Private accounts' follower lists are not visible, so they cannot be exported by anyone.</div>"""),
            ("Price per 1,000 followers, and the free preview", """
      <p>0.5 credit per follower returned: <strong>500 credits for 1,000 followers</strong>, which is about $2.48 on the Professional plan ($99 a month for 20,000 credits) or part of a one-time pack (from $29 for 1,000 credits). Without enough credits, the export shows the <strong>first 5 followers free</strong>, then offers a one-time pack sized to the list you asked for. Unused credits set aside for an export come straight back.</p>
      <p>Compared with Apify there is no actor to pick or configure, and compared with PhantomBuster nothing runs with your Instagram session cookie. The same export runs from the <a href="https://linkfinderai.com/best-instagram-api-for-automations">API</a>.</p>"""),
            ("After the export: reaching the followers", """
      <p>A follower list is only useful once you contact people. Add the emails of the accounts that publish one with <a href="https://linkfinderai.com/instagram-email-scraper">the email scraper</a>, and for the rest, reach them where they already are: in their Instagram DMs. <a href="https://instantdm.com/">InstantDM</a> automates Instagram DM replies and follow-ups, so a list of followers can turn into conversations without sending every message by hand.</p>"""),
            ("Your own followers", """
      <p>For your own account, Instagram's free data download includes your followers. The steps are on <a href="https://linkfinderai.com/export-instagram-followers">how to export Instagram followers</a>.</p>"""),
        ],
        faq=[
            ("Is scraping Instagram followers allowed?", "Reading public data is generally lawful, but Instagram's terms restrict automated access, and logged-in scraping puts your account at risk. Whatever you collect, contacting people is governed by privacy and anti-spam rules."),
            ("Can I scrape followers without logging in?", "Yes, for public accounts, through a hosted export like ours."),
            ("Where do I find my exports?", "Every export is kept in History in InstaFinder AI, so you can download it again later."),
        ],
        related=related("export-instagram-followers"),
        cta=("Get the followers of a public account", "Export them in InstaFinder AI. Free account, no card."),
    ),
]


# Owner, 30 Dec 2026: signups from every Instagram page land in InstaFinder AI.
for _p in PAGES:
    _p.setdefault("signup_query", "?intent=insta")
