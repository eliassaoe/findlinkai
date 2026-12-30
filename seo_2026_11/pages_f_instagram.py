"""InstaFinder AI cluster, wave 2 (30 Dec 2026, owner: "massively increase traffic to
InstaFinder AI: many Instagram pages, listicles, and internal links to push the
existing pages up").

Picked from Search Console (Instagram queries we already get impressions on, 90 days
to 29 Dec 2026) and Semrush US (29 Dec): "find instagram from linkedin" / "linkedin to
instagram finder" (position 1-2, CTR 36-71%: give it its own page), "instagram account
details by url" and the Portuguese/Turkish "whose instagram is this url" queries,
"instagram number finder", "instagram email scraper" 70 / KD 11, follower/likes/comments/
hashtag exports, "best instagram email scraper", "apify instagram scraper alternative".

Facts, all checked 29-30 Dec 2026 in the live product (docs/insta-finder.md): profile
lookup 1 credit; email or phone from the contact button, bio, link-in-bio or website 7
credits per result found, nothing on a miss, every email checked for a mail server;
name -> Instagram 6 credits when found, checked against the real profile; exports:
followers/following 0.5 credit per account, likers 1 credit, commenters, hashtag and keyword rows 3 credits
each; public accounts and posts only, no Instagram login, no cookies. PhantomBuster
plans Start $69 / Grow $159 / Scale $439 a month, billed on execution time (their
pricing page, 29 Dec 2026). Never claim more than that, and never a competitor's
price we have not read on their own page.
"""
from pages_e_instagram import APP, S, WIDGET_JS, related, widget

EXPORTS = f"{S}/insta-exports"


def actions_card(checks, actions, note):
    return dict(checks=checks, actions=actions, card_note=note)


PAGES = [
    dict(
        slug="linkedin-to-instagram",
        title="LinkedIn to Instagram Finder: Find Someone's Instagram",
        description="Have a LinkedIn profile and need the person's Instagram? Search their name and company and get the Instagram account, checked against the real profile.",
        h1="LinkedIn to Instagram Finder",
        crumb="LinkedIn to Instagram",
        subtitle="Take the name and company from a LinkedIn profile and get the person's Instagram account. We check the account against the name before giving it to you.",
        **actions_card(
            ["Name and company from the LinkedIn profile is all you need",
             "The account is checked against the person's name before it is returned",
             "6 credits when an account is found, nothing when it is not",
             "Works for a whole list: paste names and companies, get one CSV"],
            [("Find an Instagram account", f"{S}/instagram-profile-url-finder"), ("Run a list in InstaFinder AI", f"{APP}?tool=name")],
            "Need their email too? LinkFinder AI finds work emails from the same LinkedIn profile, and InstaFinder AI finds the email on the Instagram account."),
        sections=[
            ("How to find someone's Instagram from LinkedIn", """
      <ol>
        <li>Open the LinkedIn profile and copy the first name, last name and current company.</li>
        <li>Paste them into the <a href="https://linkfinderai.com/instagram-profile-url-finder">Instagram profile finder</a>. The company is optional, but it is what separates two people with the same name.</li>
        <li>You get the Instagram profile URL, with the account's name, bio and followers so you can confirm it is the same person.</li>
      </ol>
      <p>For a list of LinkedIn contacts, upload the names and companies to <a href="https://linkfinderai.com/insta-finder">InstaFinder AI</a> and download one CSV with an Instagram column.</p>"""),
            ("Why we check the account before returning it", """
      <p>Search engines happily return a look-alike: a fan account, a namesake, a brand page. Before an account is returned (and before you are charged), InstaFinder AI reads the profile and checks that both names appear in its display name, username or bio, or that the company does. When it is not sure, it returns nothing. No account is better than the wrong person.</p>"""),
            ("The other way round: from Instagram to LinkedIn", """
      <p>If you start from an Instagram account and need the person's work details, look the account up with the <a href="https://linkfinderai.com/instagram-username-search">Instagram username search</a> to get the real name and website, then use <a href="https://linkfinderai.com/linkedin-url-finder">LinkFinder AI's LinkedIn profile finder</a> with that name and company.</p>"""),
        ],
        faq=[
            ("Can I find an Instagram account from a LinkedIn URL alone?", "Not directly: LinkedIn and Instagram are not connected. The name and company on the LinkedIn profile are what we search with."),
            ("What if the person has no Instagram?", "You get no result and are not charged."),
            ("Is it free?", "Your first searches on a free account are covered by the free credits. After that, 6 credits per account found."),
        ],
        related=related("linkedin-to-instagram"),
        cta=("Find the Instagram of your whole contact list", "Upload names and companies to InstaFinder AI and get one CSV. Free account, no card."),
    ),
    dict(
        slug="instagram-account-details-by-url",
        title="Instagram Account Details by URL: Who Is Behind a Link",
        description="Paste an Instagram profile link and see who is behind it: name, bio, followers, posts, website, Instagram ID, business or private. Free first lookup.",
        h1="Instagram Account Details by URL",
        crumb="Account Details by URL",
        subtitle="Someone sent you an Instagram link? Paste it to see the account behind it: name, bio, followers, posts, website, Instagram ID, and whether it is a business, verified or private.",
        tool_html=widget("details"),
        script=WIDGET_JS,
        sections=[
            ("What you can learn from a profile link", """
      <ul class="plain">
        <li>The display name and bio, and the website in the bio</li>
        <li>Followers, following and number of posts</li>
        <li>The numeric Instagram ID, which stays the same when the username changes</li>
        <li>Whether the account is verified, a business (and its category) or private</li>
        <li>For public accounts, the latest posts with their likes and comments</li>
      </ul>
      <p>It works with any form of the link: <code>instagram.com/name</code>, links with <code>?igsh=</code> share codes, or the bare username.</p>"""),
            ("Links to a post instead of a profile", """
      <p>A link to a post (<code>/p/</code> or <code>/reel/</code>) belongs to the account that posted it. Open it once to read the username, then paste that here. To get everyone who liked or commented on that post, use the <a href="https://linkfinderai.com/export-instagram-likes">likes export</a> or the <a href="https://linkfinderai.com/instagram-comment-exporter">comment exporter</a>.</p>"""),
            ("Checking an account before you reply", """
      <p>A new account with few posts, no bio and a follower count far above its likes is worth a second look before you answer a business offer. The <a href="https://linkfinderai.com/instagram-profile-analyzer">profile analyzer</a> adds the engagement rate over the latest posts.</p>"""),
        ],
        faq=[
            ("Does the account owner know I looked them up?", "No. Only public information is read and Instagram does not notify anyone."),
            ("Can I see who owns a private account?", "You see the public header: name, bio, counts and profile picture. Posts stay private."),
            ("Can I find the email behind the link?", "If the account shows one (contact button, bio, link in bio or website), the <a href=\"https://linkfinderai.com/instagram-email-finder\">Instagram email finder</a> returns it, at 7 credits per email found."),
        ],
        related=related("instagram-account-details-by-url"),
    ),
    dict(
        slug="instagram-phone-number-finder",
        title="Instagram Phone Number Finder: Get a Business Account's Number",
        description="Find the phone number a business Instagram account shows on its contact button, bio or website. 7 credits per number found, nothing when there is none.",
        h1="Instagram Phone Number Finder",
        crumb="Instagram Phone Number Finder",
        subtitle="Get the phone number a business or creator account publishes: from its contact button, bio, link-in-bio page or website. You pay only when a number is found.",
        **actions_card(
            ["Reads the Call button of business and creator accounts",
             "Then the bio, the link-in-bio page and the website",
             "Numbers are cleaned up; fake or too-short ones are refused",
             "7 credits per number found, nothing on a miss"],
            [("Find a phone number", f"{APP}?tool=phone"), ("Find an email instead", f"{S}/instagram-email-finder")],
            "Personal accounts rarely publish a number. The finder only returns numbers the account itself made public."),
        sections=[
            ("Which accounts have a phone number", """
      <p>Instagram lets business and creator accounts add contact options: email, phone and directions. When an account adds a phone, a <strong>Call</strong> button appears on the profile in the app. Shops, salons, restaurants, studios, real estate agents and local services often have one; personal accounts almost never do.</p>"""),
            ("How the finder works", """
      <ol>
        <li>Enter the username or profile URL in <a href="https://linkfinderai.com/insta-finder?tool=phone">InstaFinder AI</a>.</li>
        <li>It reads the contact options of the account, then its bio, link-in-bio page and website.</li>
        <li>You get the number in international format, with the account's name and category.</li>
      </ol>
      <p>For a list of local businesses, upload the usernames, or start from a <a href="https://linkfinderai.com/instagram-hashtag-scraper">hashtag</a> or a <a href="https://linkfinderai.com/insta-exports">keyword search</a> of accounts, and add phones to the whole list.</p>"""),
        ],
        faq=[
            ("Can I find the phone number of any Instagram user?", "Only numbers the account made public. Instagram never shows the phone number used to sign up, and we do not try to get it."),
            ("How much does it cost?", "7 credits per number found. When there is no public number, nothing is charged."),
            ("Do I need an Instagram account?", "No. Nothing is done with your Instagram account or cookies."),
        ],
        related=related("instagram-phone-number-finder"),
        cta=("Phones for a whole list of businesses", "Upload usernames to InstaFinder AI and get one CSV with phones and emails. Free account, no card."),
    ),
    dict(
        slug="instagram-email-scraper",
        title="Instagram Email Scraper: Emails for a List of Accounts",
        description="Get the public emails of a whole list of Instagram accounts: contact button, bio, link in bio and website. Pay only for emails found, every email checked.",
        h1="Instagram Email Scraper",
        crumb="Instagram Email Scraper",
        subtitle="Turn a list of Instagram accounts into a list of emails. Each account's contact button, bio, link-in-bio page and website are read; you pay only for the emails found.",
        **actions_card(
            ["Upload usernames, or start from followers, likers or a hashtag",
             "Reads the Email button, the bio, the link-in-bio page and the website",
             "Junk addresses dropped; every email's domain must accept mail",
             "7 credits per email found, nothing on a miss"],
            [("Scrape emails from a list", APP), ("Start from a follower export", EXPORTS)],
            "Public data only: we never guess an address or buy it from a database."),
        sections=[
            ("Where the emails come from", """
      <ul class="plain">
        <li><strong>The Email button</strong> of business and creator accounts: the most reliable source.</li>
        <li><strong>The bio</strong>, including written-out forms like "name [at] gmail [dot] com".</li>
        <li><strong>The link in bio</strong> (Linktree-style pages) and <strong>the website</strong>, including its contact page.</li>
      </ul>
      <p>Before an address is returned, its domain is checked for a mail server, so typos and dead domains are not billed.</p>"""),
            ("Three ways to build the list", """
      <ol>
        <li><strong>Your own list</strong>: paste or upload usernames in <a href="https://linkfinderai.com/insta-finder">InstaFinder AI</a>.</li>
        <li><strong>A competitor's audience</strong>: <a href="https://linkfinderai.com/export-instagram-followers">export the followers</a> of an account (0.5 credit per follower), then run the email scraper on the list in one click.</li>
        <li><strong>The people already engaging</strong>: export the <a href="https://linkfinderai.com/export-instagram-likes">likers</a> or <a href="https://linkfinderai.com/instagram-comment-exporter">commenters</a> of a post, or the accounts posting under a <a href="https://linkfinderai.com/instagram-hashtag-scraper">hashtag</a>.</li>
      </ol>"""),
            ("What hit rate to expect", """
      <p>It depends on the list. Brands, shops and creators who do partnerships usually publish an email; personal accounts usually do not. A list of followers of a consumer brand will have far fewer emails than a list of accounts posting under a niche business hashtag. Since misses cost nothing, the hit rate changes what you pay, not what you get per credit.</p>"""),
        ],
        faq=[
            ("Is scraping Instagram emails legal?", "InstaFinder AI only reads what accounts publish themselves. How you use the emails is up to you: follow the anti-spam and privacy rules of the countries you send to (for example CAN-SPAM, GDPR)."),
            ("Do I need to log in to Instagram or give cookies?", "No. Your Instagram account is never used, so it is never at risk."),
            ("How is this different from the Instagram email finder?", "Same lookup. The <a href=\"https://linkfinderai.com/instagram-email-finder\">email finder</a> page is for one account; this is the list version."),
        ],
        related=related("instagram-email-scraper"),
        cta=("Get the emails of your list", "Upload usernames to InstaFinder AI. You pay only for emails found. Free account, no card."),
    ),
    dict(
        slug="export-instagram-likes",
        title="Export Instagram Likes: Everyone Who Liked a Post, as CSV",
        description="Export the list of accounts that liked an Instagram post or reel: usernames and names in a CSV, then their emails in one click. 1 credit per account.",
        h1="Export Instagram Likes",
        crumb="Export Instagram Likes",
        subtitle="Paste a post or reel link and get the accounts that liked it, as a CSV. The warmest list on Instagram: people who already reacted to the topic.",
        **actions_card(
            ["Any public post or reel, yours or someone else's",
             "Username and name of each account that liked it",
             "Then their emails in one click (7 credits per email found)",
             "1 credit per account exported, you set the maximum"],
            [("Export the likes of a post", EXPORTS), ("Export comments instead", f"{S}/instagram-comment-exporter")],
            "Public posts only. Instagram shows about 100 likers per post without logging in, so each post gives up to 100 accounts: export several posts, or the commenters, for a bigger list."),
        sections=[
            ("Why likers are a good list", """
      <p>Someone who liked a competitor's launch post, a webinar announcement or a niche tutorial told you what they care about. That is a sharper list than followers, many of whom followed years ago and no longer engage.</p>"""),
            ("How to export the likes", """
      <ol>
        <li>Copy the link of the post or reel (<code>instagram.com/p/...</code> or <code>/reel/...</code>).</li>
        <li>In <a href="https://linkfinderai.com/insta-exports">Exports</a>, choose <strong>Post likers</strong>, paste the link and set how many accounts you want.</li>
        <li>Download the CSV, or click <strong>Find their emails</strong> to add emails to the same list.</li>
      </ol>
      <p>Credits for the maximum you asked for are held while the export runs; you are charged only for the accounts actually returned and the rest is given back.</p>"""),
        ],
        faq=[
            ("Can I export likes from any post?", "Any public post or reel. Posts from private accounts cannot be exported."),
            ("Do I need to log in?", "No. No Instagram account or cookies are used."),
            ("Can I see who liked a post if the likes are hidden?", "When the owner hides the like count, the list of likers may still be readable, but it can be partial."),
        ],
        related=related("export-instagram-likes"),
        cta=("Turn a post into a lead list", "Export likers, then add their emails. Free account, no card."),
    ),
    dict(
        slug="instagram-comment-exporter",
        title="Instagram Comment Exporter: Commenters of a Post to CSV",
        description="Export the comments of an Instagram post or reel to CSV: username, comment text and date, then the commenters' emails. 3 credits per commenter.",
        h1="Instagram Comment Exporter",
        crumb="Instagram Comment Exporter",
        subtitle="Export every comment on a post or reel: who wrote it, what they wrote and when. Use it to pick giveaway winners, read feedback, or build a list of engaged accounts.",
        **actions_card(
            ["Username, comment text and date for each comment, replies included",
             "Each commenter once, so the list is ready to use",
             "Add the commenters' emails in one click",
             "3 credits per commenter, you set the maximum"],
            [("Export comments", EXPORTS), ("Export likes instead", f"{S}/export-instagram-likes")],
            "Public posts only. Replies under comments may not all be included on very large threads."),
        sections=[
            ("What people use comment exports for", """
      <ul class="plain">
        <li><strong>Giveaways</strong>: pick a winner from the full list, not from what the app scrolls to.</li>
        <li><strong>Feedback</strong>: read what people say about a launch, yours or a competitor's, in one sheet.</li>
        <li><strong>Leads</strong>: commenters asking "price?" or "do you ship to...?" are buyers. Add their emails and reach them.</li>
      </ul>"""),
            ("How to export comments", """
      <ol>
        <li>Copy the post or reel link.</li>
        <li>In <a href="https://linkfinderai.com/insta-exports">Exports</a>, choose <strong>Post commenters</strong> and paste it.</li>
        <li>Download the CSV, or add emails to the list with one click.</li>
      </ol>"""),
        ],
        faq=[
            ("Does it include the comment text?", "Yes: the comment, its date, and who wrote it."),
            ("Can I export comments from a private account?", "No, only public posts."),
            ("Is my Instagram account used?", "No. Nothing is done with your account or cookies."),
        ],
        related=related("instagram-comment-exporter"),
    ),
    dict(
        slug="instagram-hashtag-scraper",
        title="Instagram Hashtag Scraper: Accounts Posting Under a Hashtag",
        description="Scrape the accounts posting under an Instagram hashtag: usernames, names, post links and likes in a CSV, then their emails and phones. 3 credits per account.",
        h1="Instagram Hashtag Scraper",
        crumb="Instagram Hashtag Scraper",
        subtitle="Enter a hashtag and get the accounts posting under it, with the post links and likes. The fastest way to find creators and businesses in a niche.",
        **actions_card(
            ["Accounts posting under the hashtag, each once",
             "Post link, likes and date of their post",
             "Add emails and phones to the list in one click",
             "3 credits per account, you set the maximum"],
            [("Scrape a hashtag", EXPORTS), ("Search accounts by keyword", EXPORTS)],
            "Pick niche hashtags (#veganbakerylondon, not #food): the accounts are more relevant and more of them are businesses with public contacts."),
        sections=[
            ("Finding the right hashtags", """
      <p>Big hashtags are full of personal accounts and noise. The best lists come from hashtags your buyers use about their own work: a trade (<code>#weddingphotographer</code>), a place and a trade (<code>#miamirealtor</code>), or a product category (<code>#handmadejewelry</code>). Run two or three and merge them.</p>"""),
            ("From hashtag to contact list", """
      <ol>
        <li>In <a href="https://linkfinderai.com/insta-exports">Exports</a>, choose <strong>Hashtag</strong>, type it without the #, and set the number of rows.</li>
        <li>Download the accounts, or click <strong>Find their emails</strong>.</li>
        <li>For businesses, add phones from the <a href="https://linkfinderai.com/instagram-phone-number-finder">phone number finder</a>.</li>
      </ol>"""),
        ],
        faq=[
            ("How many accounts can I get from a hashtag?", "Up to 1,000 rows per export. Run it again later for newer posts."),
            ("Does it return posts or accounts?", "One row per account, with the link and likes of its post under the hashtag."),
            ("Do I need an Instagram login?", "No."),
        ],
        related=related("instagram-hashtag-scraper"),
    ),
    dict(
        slug="export-instagram-following",
        title="Export Instagram Following List to CSV (Any Public Account)",
        description="Export the accounts a public Instagram account follows: usernames, names, verified and private flags in a CSV, then their emails. 0.5 credit per account.",
        h1="Export Instagram Following",
        crumb="Export Instagram Following",
        subtitle="See and download who an account follows. A creator's following list is often the best map of the brands, suppliers and peers in its niche.",
        **actions_card(
            ["Any public account",
             "Username, name, verified and private flags",
             "Add their emails in one click",
             "0.5 credit per account exported"],
            [("Export a following list", EXPORTS), ("Export followers instead", f"{S}/export-instagram-followers")],
            "Public accounts only. You set the maximum before it runs, so you know the cost up front."),
        sections=[
            ("Why the following list is useful", """
      <p>Followers tell you who is interested in an account. Following tells you who the account is interested in: the brands a creator works with, the suppliers a shop buys from, the peers an agency watches. For partnership and B2B prospecting, that list is often more targeted.</p>"""),
            ("How to export it", """
      <ol>
        <li>In <a href="https://linkfinderai.com/insta-exports">Exports</a>, choose <strong>Following</strong>, type the username and the number of accounts.</li>
        <li>Download the CSV, or add emails to the list.</li>
      </ol>"""),
        ],
        faq=[
            ("Can I export the following list of a private account?", "No, only public accounts."),
            ("How much does it cost?", "0.5 credit per account exported, so 1,000 accounts is 500 credits."),
        ],
        related=related("export-instagram-following"),
    ),
    dict(
        slug="best-instagram-email-finders",
        title="Best Instagram Email Finders in 2026 (Tested Criteria)",
        description="The Instagram email finders worth comparing, and what to check before you pay: where the emails come from, what a miss costs, login risk and list size.",
        h1="Best Instagram Email Finders",
        crumb="Best Instagram Email Finders",
        subtitle="What to compare before you pay for an Instagram email finder, and how the main options differ. We make one of them, so we say where it is the right pick and where it is not.",
        **actions_card(
            ["Where the emails come from (contact button, bio, website)",
             "Whether you pay for misses",
             "Whether it needs your Instagram login or cookies",
             "Whether it works on lists and exports"],
            [("Try InstaFinder AI", APP), ("Free single lookup", f"{S}/instagram-email-finder")],
            "Prices change often: check each tool's own pricing page before you decide."),
        sections=[
            ("What to check before you pay", """
      <ol>
        <li><strong>Sources.</strong> The Email button of business accounts is the most reliable source; bios and websites add more. A tool that only reads bios misses most business emails.</li>
        <li><strong>What a miss costs.</strong> Many accounts have no public email. Paying per lookup instead of per email found can double or triple the real price.</li>
        <li><strong>Login.</strong> Tools that log in with your Instagram account or cookies put that account at risk of being restricted.</li>
        <li><strong>Lists.</strong> Most of the value is in running followers, likers or a hashtag, not one account at a time.</li>
        <li><strong>Checks.</strong> Does the tool drop junk addresses and dead domains before charging?</li>
      </ol>"""),
            ("The options", """
      <h3>InstaFinder AI (by LinkFinder AI)</h3>
      <p>Reads the Email button, bio, link-in-bio page and website; 7 credits per email found and nothing on a miss; every domain checked for a mail server; no Instagram login. Follower, following, likers, commenters and hashtag exports in the same app, so you can go from an account to an email list in two steps. Best for: lead lists from Instagram audiences.</p>
      <h3>PhantomBuster</h3>
      <p>Automation platform with Instagram "phantoms" (profile scraper, follower collector, likers and commenters exports). Billed on execution time (plans from $69 a month on their pricing page, 29 Dec 2026) and most Instagram phantoms run with your Instagram session cookie. Best for: teams already automating LinkedIn and other platforms in PhantomBuster. See <a href="https://linkfinderai.com/phantombuster-instagram-alternative">PhantomBuster Instagram alternative</a>.</p>
      <h3>Apify Instagram actors</h3>
      <p>A marketplace of scrapers run by different developers, paid per result or per run. Very flexible and cheap at volume, but you pick, configure and combine actors yourself. Best for: developers who want raw data.</p>
      <h3>Influencer platforms (Modash, HypeAuditor and similar)</h3>
      <p>Databases of creators with audience analytics and, on paid plans, contact details. Best for: influencer marketing teams who search creators by audience; usually priced per seat per month.</p>
      <h3>Doing it by hand</h3>
      <p>Open the profile in the app, tap <strong>Email</strong>, read the bio and the website. Free and fine for five accounts; see <a href="https://linkfinderai.com/how-to-find-someones-email-on-instagram">how to find someone's email on Instagram</a>.</p>"""),
        ],
        faq=[
            ("Is there a free Instagram email finder?", "The first lookup on <a href=\"https://linkfinderai.com/instagram-email-finder\">our Instagram email finder</a> is free, and a free account comes with credits. Doing it by hand in the app is free too."),
            ("Can any tool find the email an Instagram account signed up with?", "No legitimate tool can: that address is private. Tools that claim to are guessing or using leaked data."),
        ],
        related=related("best-instagram-email-finders"),
        cta=("Compare on your own list", "Run 20 accounts through InstaFinder AI and count the emails found. Free account, no card."),
    ),
    dict(
        slug="best-instagram-follower-export-tools",
        title="Best Instagram Follower Export Tools (2026): What to Compare",
        description="How the tools that export Instagram followers differ: login and cookie risk, price per follower, list limits, and whether you can add emails after export.",
        h1="Best Instagram Follower Export Tools",
        crumb="Best Follower Export Tools",
        subtitle="Exporting followers is easy to promise and hard to do safely. Here is what separates the tools, and which one fits which job.",
        **actions_card(
            ["Does it use your Instagram login or cookies?",
             "Price per follower, and what happens on a partial run",
             "Maximum list size per run",
             "Can you add emails to the list afterwards?"],
            [("Export followers now", EXPORTS), ("How follower exports work", f"{S}/export-instagram-followers")],
            "Instagram has no official follower export for other people's accounts: every tool reads the public follower list."),
        sections=[
            ("What matters", """
      <ol>
        <li><strong>Your account's safety.</strong> Tools that scroll follower lists with your session cookie can get your account restricted. Cookie-free tools carry no such risk for you.</li>
        <li><strong>Real price.</strong> Compare the price per follower actually returned, not the plan price: a run that stops halfway should not cost the full amount.</li>
        <li><strong>What comes next.</strong> A list of usernames is a start. Being able to add emails and phones to the same list is what makes it a lead list.</li>
      </ol>"""),
            ("The options", """
      <h3>InstaFinder AI (by LinkFinder AI)</h3>
      <p>No Instagram login or cookies. 0.5 credit per follower exported, credits held for the maximum you set and the unused part given back. Up to 5,000 followers per run. Emails for the whole list in one click (7 credits per email found). Also exports following, likers, commenters and hashtags.</p>
      <h3>PhantomBuster Instagram Follower Collector</h3>
      <p>Part of PhantomBuster's automation suite, billed on execution time (plans from $69 a month on their pricing page, 29 Dec 2026). Runs with your Instagram session cookie, within daily limits meant to protect your account.</p>
      <h3>Apify follower scrapers</h3>
      <p>Several community actors, some cookie-free, priced per result. Good value for developers comfortable configuring runs and cleaning output.</p>
      <h3>Browser extensions</h3>
      <p>Export from your own logged-in browser. Cheap, but slow and tied to your account's limits and risk.</p>"""),
        ],
        faq=[
            ("Can I export the followers of a private account?", "No tool should: private follower lists are only visible to approved followers."),
            ("Can I export my own followers for free?", "Instagram's own data download (Settings, Your activity, Download your information) includes your followers, for your account only."),
        ],
        related=related("best-instagram-follower-export-tools"),
        cta=("Export a follower list now", "0.5 credit per follower, no login. Free account, no card."),
    ),
    dict(
        slug="phantombuster-instagram-alternative",
        title="PhantomBuster Instagram Alternative: No Cookies, Pay per Result",
        description="An alternative to PhantomBuster's Instagram phantoms: follower, likers, commenters and hashtag exports plus emails, without your Instagram cookie, billed per result.",
        h1="PhantomBuster Instagram Alternative",
        crumb="PhantomBuster Instagram Alternative",
        subtitle="The same Instagram jobs as PhantomBuster's phantoms, without your session cookie and billed per person returned instead of per hour of execution.",
        **actions_card(
            ["Follower and following collectors",
             "Post likers and commenters exports",
             "Hashtag and keyword account search, profile scraper",
             "Emails and phones of the list, in the same app"],
            [("Try InstaFinder AI", APP), ("See the exports", EXPORTS)],
            "PhantomBuster's Story Viewers export needs your login; we do not offer it."),
        sections=[
            ("How the two compare", """
      <table class="cmp">
        <tr><th></th><th>InstaFinder AI</th><th>PhantomBuster</th></tr>
        <tr><td>Billing</td><td>Credits per row returned; emails only when found</td><td>Plans by execution time (Start $69, Grow $159, Scale $439 a month, their pricing page, 29 Dec 2026)</td></tr>
        <tr><td>Instagram login</td><td>Never</td><td>Most Instagram phantoms use your session cookie</td></tr>
        <tr><td>Large lists</td><td>One run, up to 5,000 followers</td><td>Runs within daily limits set to protect your account</td></tr>
        <tr><td>Emails</td><td>Built in: contact button, bio, website</td><td>Separate enrichment step</td></tr>
        <tr><td>Other platforms</td><td>Instagram here; LinkedIn in LinkFinder AI (same account)</td><td>Many platforms in one tool</td></tr>
      </table>"""),
            ("When PhantomBuster is the better choice", """
      <p>If you already run LinkedIn, Sales Navigator and other automations in PhantomBuster and want one tool and one invoice, staying there is simpler. If Instagram is the job, the per-result billing and the absence of cookie risk usually make InstaFinder AI cheaper and safer.</p>"""),
            ("Moving a phantom over", """
      <ul class="plain">
        <li>Follower Collector → <a href="https://linkfinderai.com/export-instagram-followers">Export followers</a></li>
        <li>Following Collector → <a href="https://linkfinderai.com/export-instagram-following">Export following</a></li>
        <li>Photo Likers → <a href="https://linkfinderai.com/export-instagram-likes">Export likes</a></li>
        <li>Post Commenters Export → <a href="https://linkfinderai.com/instagram-comment-exporter">Comment exporter</a></li>
        <li>Profile Scraper → <a href="https://linkfinderai.com/instagram-username-search">Username search</a> or a list in InstaFinder AI</li>
        <li>Profile URL Finder → <a href="https://linkfinderai.com/instagram-profile-url-finder">Instagram profile finder</a></li>
      </ul>"""),
        ],
        faq=[
            ("Is InstaFinder AI cheaper than PhantomBuster?", "For Instagram jobs, usually: you pay per row returned (0.5 credit per follower) and nothing for empty or stopped runs. Compare on your own volume."),
            ("Do I need to give my Instagram cookie?", "No, never."),
        ],
        related=related("phantombuster-instagram-alternative"),
        extra_css='<style>table.cmp{width:100%;border-collapse:collapse;font-size:.92rem;margin:1rem 0}table.cmp th,table.cmp td{border:1px solid #e5e7eb;padding:.6rem .8rem;text-align:left;vertical-align:top}table.cmp th{background:#f9fafb}</style>\n',
        cta=("Run your first Instagram export", "No cookie, pay per result. Free account, no card."),
    ),
]

for _p in PAGES:
    _p.setdefault("signup_query", "?intent=insta")
