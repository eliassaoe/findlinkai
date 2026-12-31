"""Wave of 31 Dec 2026 (owner: "find the keywords we get impressions for but have no page
for, research them, build the pages, InstaFinder AI and LinkFinder AI").

Picked from Search Console (90 days to 30 Dec 2026, linkfinderai.com) and checked with
ChatGPT and a look at today's Google results (SEMrush was not reachable from this session):
- instagram finder 572 impr pos 21, insta finder 229 pos 15, ig finder 91 pos 24,
  instagram account finder 92 pos 30, instagram profile search 163 pos 25: all landing on
  /instagram-profile-url-finder, a page about one job (name -> URL). Google's first page for
  "instagram finder" is small Apify actors, GitHub and Product Hunt projects: winnable.
- instagram scraper 540 impr pos 43, on the /best-instagram-scrapers listicle. A tool hub
  that sends each job to the right page and app export.
- instagram keyword search: no impressions yet; first page is Apify actors and Product Hunt.
  Our app's keyword export does it (3 credits per account, 5-250 accounts).
- ai lead finder: our new Export Leads > Lead Finder AI. Strong SERP (Cognism, Reply,
  Findymail, lemlist), kept because the feature is new and the intent is buying.
Not built, on purpose: linkedin email extractor and linkedin data extractor (existing pages
already rank 10-17; a synonym page would split them), email enrichment (ZoomInfo, Apollo,
FullEnrich own it; /email-enrichment-api exists), social media finder (we cover two networks).

Facts (docs/insta-finder.md, docs/lead-search.md, 31 Dec 2026): name -> Instagram 6 credits
per account found; profile lookup 1 credit; email or phone 7 per result found; followers and
following 0.5 per account, likers 1, commenters, hashtag and keyword 3 per account; Lead
Finder AI 15 credits per lead with an email, 10 without; Sales Navigator link 20 / 17.
"""
from pages_e_instagram import APP, S, related, widget, WIDGET_JS

EXPORTS = f"{S}/insta-exports"
LEADS = f"{S}/lead-search"

LF_RELATED = [
    ("lead-search", "Export Leads", "Leads with emails from a sentence or a link"),
    ("export-sales-navigator-leads", "Export Sales Navigator leads", "Every filter kept, emails included"),
    ("linkedin-lead-extractor", "LinkedIn lead extractor", "Profiles and emails, no cookies"),
    ("bulk-linkedin-email-finder", "Bulk LinkedIn email finder", "Emails for a list of profiles"),
    ("linkedin-phone-number-finder", "LinkedIn phone number finder", "Direct dials from a profile"),
    ("b2b-lead-lists", "B2B lead lists", "Build one for your market"),
]

PAGES = [
    dict(
        slug="instagram-finder",
        title="Instagram Finder: Find Accounts by Name, Keyword or Username",
        description="Find Instagram accounts from a person's name, a keyword or a username, then get their email, phone and profile data. Free to try, no Instagram login.",
        h1="Instagram Finder",
        crumb="Instagram Finder",
        subtitle="Find the Instagram account you are looking for, from what you have: a person's name, a keyword, a hashtag or a username. Then get the account's email, phone and profile data.",
        tool_html=widget("details"),
        script=WIDGET_JS,
        sections=[
            ("Four ways to find an Instagram account", """
      <div class="tbl-wrap"><table>
        <thead><tr><th>You have</th><th>Use</th><th>Cost</th></tr></thead>
        <tbody>
          <tr><td>A person's name (and their company or city)</td><td><a href="https://linkfinderai.com/instagram-profile-url-finder">Instagram profile finder</a>: returns their profile URL</td><td>6 credits per account found</td></tr>
          <tr><td>A topic or a niche (<em>yoga studio miami</em>)</td><td><a href="https://linkfinderai.com/instagram-keyword-search">Instagram keyword search</a>: the accounts matching it, as a list</td><td>3 credits per account</td></tr>
          <tr><td>A hashtag</td><td><a href="https://linkfinderai.com/instagram-hashtag-scraper">Instagram hashtag scraper</a>: accounts posting under it</td><td>3 credits per account</td></tr>
          <tr><td>A username or a profile link</td><td>The box above, or <a href="https://linkfinderai.com/instagram-username-search">Instagram username search</a></td><td>1 credit (first one free)</td></tr>
        </tbody></table></div>"""),
            ("From an account to a contact", """
      <p>Finding the account is usually step one. Once you have it, <a href="https://linkfinderai.com/insta-finder">InstaFinder AI</a> reads the email and phone number the account shows publicly: the contact button of business accounts, the bio, the link-in-bio page and the website. You pay 7 credits per email or phone found, and nothing when there is none.</p>
      <p>Have a LinkedIn profile instead? <a href="https://linkfinderai.com/linkedin-to-instagram">LinkedIn to Instagram</a> finds the same person's Instagram.</p>"""),
            ("Why search engines and the app fall short", """
      <p>The Instagram app's search needs a login, mixes accounts with suggestions and shows one result at a time. Google finds only accounts it has indexed, often old ones. An Instagram finder searches Instagram itself, works without your account, and gives you a list you can export.</p>"""),
        ],
        faq=[
            ("Can I find someone's Instagram with just their name?", "Usually, yes. Add the company or city if the name is common. The profile finder returns the most likely account and charges 6 credits only when it finds one."),
            ("Can I find Instagram accounts by keyword?", "Yes. The keyword search returns the accounts matching a word or phrase, 5 to 250 per run, at 3 credits per account. Instagram returns a limited number per keyword, so run a few related keywords for a bigger list."),
            ("Do I need an Instagram account?", "No. InstaFinder AI never uses your account or cookies, and the account you look up is not notified."),
            ("Can I get the email of the account I found?", "Yes, when the account shows one publicly: contact button, bio, link-in-bio page or website. 7 credits per email found."),
            ("Does it work on private accounts?", "You get a private account's public header (name, bio, counts), not its posts or followers."),
        ],
        related=related("instagram-finder"),
        cta=("Find a whole list of accounts", "Upload names or usernames to InstaFinder AI and get one CSV, with emails if you want them. Free account, no card."),
    ),
    dict(
        slug="instagram-keyword-search",
        title="Instagram Keyword Search: Find Accounts by Keyword, Export CSV",
        description="Search Instagram by keyword and export the matching accounts to CSV: username, name, followers, bio, then their emails and phones. No Instagram login.",
        h1="Instagram Keyword Search",
        crumb="Instagram Keyword Search",
        subtitle="Type a keyword or a niche, like <em>vegan bakery london</em>, and get the Instagram accounts that match it as a list you can export, with their contacts if you want them.",
        checks=[
            "Keyword or phrase in, matching accounts out",
            "5 to 250 accounts per run, 3 credits per account",
            "Add emails and phones in one click (7 credits per result found)",
            "No Instagram login or cookies",
        ],
        actions=[("Run a keyword search free", EXPORTS), ("Look up one account", f"{S}/instagram-username-search")],
        card_note="Instagram's own search returns a limited number of accounts per keyword. For a big list, run several related keywords.",
        sections=[
            ("What you get for each account", """
      <ul class="plain">
        <li>Username and profile link</li>
        <li>Display name, bio and the link in the bio</li>
        <li>Followers, following and number of posts</li>
        <li>Verified, business and private flags</li>
      </ul>
      <p>Then click to add each account's email and phone, read from its contact button, bio, link-in-bio page and website. You pay only for those found.</p>"""),
            ("How to run it", """
      <ol>
        <li>Open the <a href="https://linkfinderai.com/insta-exports">Export Leads</a> tab of InstaFinder AI and pick <em>Find accounts</em>, then <em>Keyword</em>.</li>
        <li>Type the keyword, for example <em>wedding photographer austin</em>, and choose how many accounts.</li>
        <li>Download the CSV, or add emails and phones first.</li>
      </ol>"""),
            ("Keywords that work", """
      <p>Instagram matches keywords against usernames, names and bios. Specific phrases work best: a job plus a place (<em>personal trainer dubai</em>), a product plus a style (<em>handmade ceramics</em>), or a business type (<em>coffee roaster</em>). For accounts that post about a topic rather than describe themselves with it, the <a href="https://linkfinderai.com/instagram-hashtag-scraper">hashtag scraper</a> is the better tool.</p>"""),
        ],
        faq=[
            ("Is there a limit per keyword?", "You can ask for up to 250 accounts, but Instagram returns a limited number per keyword, often a few dozen. Running several close keywords gives a bigger, cleaner list."),
            ("How much does it cost?", "3 credits per account returned. Emails and phones are 7 credits per result found, nothing when there is none."),
            ("Keyword search or hashtag scraper?", "Keyword search finds accounts that describe themselves with the words. The hashtag scraper finds accounts that post under a hashtag. Use both for a niche."),
            ("Do I need to log in to Instagram?", "No. Nothing uses your Instagram account."),
        ],
        related=related("instagram-keyword-search"),
        cta=("Turn a niche into a contact list", "Run a keyword search, add the emails, download the CSV. Free account, no card."),
    ),
    dict(
        slug="instagram-scraper",
        title="Instagram Scraper: Profiles, Followers, Emails, No Login",
        description="An Instagram scraper for marketing and sales: profiles, followers, following, likers, commenters, hashtags and keywords to CSV, plus emails and phones. No login.",
        h1="Instagram Scraper",
        crumb="Instagram Scraper",
        subtitle="Scrape public Instagram data without code or your account: one profile, a list of profiles, the followers of an account, the people engaging with a post, or the accounts behind a hashtag or keyword. Then add their emails and phones.",
        tool_html=widget("details"),
        script=WIDGET_JS,
        sections=[
            ("What you can scrape, and what it costs", """
      <div class="tbl-wrap"><table>
        <thead><tr><th>Job</th><th>Page</th><th>Credits</th></tr></thead>
        <tbody>
          <tr><td>One profile: name, bio, counts, website, ID, latest posts</td><td><a href="https://linkfinderai.com/instagram-profile-scraper">Instagram profile scraper</a></td><td>1 per profile</td></tr>
          <tr><td>A list of profiles from a CSV</td><td><a href="https://linkfinderai.com/bulk-instagram-profile-scraper">Bulk profile scraper</a></td><td>1 per profile</td></tr>
          <tr><td>Followers of an account</td><td><a href="https://linkfinderai.com/export-instagram-followers">Export Instagram followers</a></td><td>0.5 per follower</td></tr>
          <tr><td>Accounts an account follows</td><td><a href="https://linkfinderai.com/export-instagram-following">Export Instagram following</a></td><td>0.5 per account</td></tr>
          <tr><td>Everyone who liked a post</td><td><a href="https://linkfinderai.com/export-instagram-likes">Export Instagram likes</a></td><td>1 per liker</td></tr>
          <tr><td>Everyone who commented</td><td><a href="https://linkfinderai.com/instagram-comment-exporter">Instagram comment exporter</a></td><td>3 per commenter</td></tr>
          <tr><td>Accounts posting under a hashtag</td><td><a href="https://linkfinderai.com/instagram-hashtag-scraper">Instagram hashtag scraper</a></td><td>3 per account</td></tr>
          <tr><td>Accounts matching a keyword</td><td><a href="https://linkfinderai.com/instagram-keyword-search">Instagram keyword search</a></td><td>3 per account</td></tr>
          <tr><td>Emails and phones of any of the above</td><td><a href="https://linkfinderai.com/instagram-email-scraper">Instagram email scraper</a></td><td>7 per result found</td></tr>
        </tbody></table></div>"""),
            ("No code, no account, no cookies", """
      <p>Most Instagram scrapers are scripts or cloud actors: you configure an input, run it, and clean an output that changes from one tool to the next. Some ask for your session cookie, which puts your account at risk. InstaFinder AI runs each job from a box, never touches your Instagram account, and gives the same clean columns every time. Developers can call the same jobs from the <a href="https://linkfinderai.com/insta-api">InstaFinder API</a>.</p>"""),
            ("Public data only", """
      <p>InstaFinder AI reads what accounts show publicly. Private accounts give their header (name, bio, counts), not their posts or followers. Use the data the way the people in it would expect: to reach out once, with something relevant to them.</p>"""),
        ],
        faq=[
            ("Is it free to scrape Instagram here?", "Your first profile lookup is free with no account, and a free account comes with credits. After that you pay per result, with the costs in the table above."),
            ("Will my Instagram account get banned?", "No. Nothing runs on your account: no login and no cookie are ever asked for."),
            ("Can I scrape emails from Instagram?", "Yes, the ones accounts show publicly: the contact button of business accounts, the bio, the link-in-bio page and the website. 7 credits per email found."),
            ("How is this different from Apify or PhantomBuster?", "Those are general platforms where you choose and configure scrapers. Here each Instagram job is one box, contacts are built in, and you pay per result. See the <a href=\"https://linkfinderai.com/apify-instagram-scraper-alternative\">Apify</a> and <a href=\"https://linkfinderai.com/phantombuster-instagram-alternative\">PhantomBuster</a> comparisons."),
            ("Is there an API?", "Yes, every job above is in the <a href=\"https://linkfinderai.com/insta-api\">InstaFinder API</a>, with the same credits."),
        ],
        related=related("instagram-scraper"),
        cta=("Scrape your first list", "Pick a job, run it, download the CSV. Free account, no card."),
    ),
    dict(
        slug="ai-lead-finder",
        title="AI Lead Finder: Describe Your Leads, Get Them With Emails",
        description="Describe the people you want in one sentence. LinkFinder AI's lead finder builds the LinkedIn search and returns the leads with their work emails. No cookies.",
        h1="AI Lead Finder",
        crumb="AI Lead Finder",
        subtitle="Write who you want to reach, like <em>Heads of Sales at SaaS companies in London</em>. The AI turns it into a LinkedIn search and you get the people back with their work emails.",
        checks=[
            "One sentence in, no filters to set",
            "The AI picks job titles, location, seniority and company size",
            "25, 100 or 500 leads, each with its work email in the same run",
            "No LinkedIn account, Sales Navigator seat or cookie",
        ],
        actions=[("Find leads free", f"{S}/sign-up"), ("Have a Sales Navigator search?", f"{S}/export-sales-navigator-leads")],
        card_note="15 credits per lead with an email, 10 per lead without one. Credits you don't use come back when the export ends.",
        sections=[
            ("How it works", """
      <ol>
        <li>Open <a href="https://linkfinderai.com/lead-search">Export Leads</a> in the app and pick <em>Lead Finder AI</em>.</li>
        <li>Describe the people: role, place, company type or size. For example <em>CTOs of fintech startups in New York, 11 to 50 employees</em>.</li>
        <li>The AI shows the search it built (job titles, location, filters) while it runs.</li>
        <li>You get each lead's name, title, company, location, LinkedIn profile and work email, as a list and a CSV.</li>
      </ol>"""),
            ("Then enrich the list", """
      <p>Click <em>Enrich this list</em> to add phone numbers or full LinkedIn profiles to the same leads in <a href="https://linkfinderai.com/app">Enrich Data</a>. Already have a list of LinkedIn URLs? Skip the search and upload it to the <a href="https://linkfinderai.com/bulk-linkedin-email-finder">bulk LinkedIn email finder</a>.</p>"""),
            ("What the AI does, and what it does not", """
      <p>The AI only writes the search: it reads your sentence and fills in the LinkedIn filters. The people come from LinkedIn, and the emails are looked up for each person, so nothing is made up. Light searches find more people: if a sentence asks for many filters at once, the list gets shorter. Lists from a Sales Navigator search keep every Sales Navigator filter: paste the link instead of a sentence.</p>"""),
        ],
        faq=[
            ("How much does a lead cost?", "15 credits per lead with a work email, 10 per lead without one. The Starter plan is $49 a month for 5,000 credits, about 330 leads with emails."),
            ("How many leads have an email?", "In our recent searches, about 8 in 10 leads came back with a work email. It depends on the market: it is lower for very small companies and some countries."),
            ("Can I write the request in another language?", "Yes. Write it in your language; the AI translates it into the LinkedIn search."),
            ("Do I need Sales Navigator?", "No. If you have it, you can paste a Sales Navigator search link instead of a sentence and keep every filter."),
            ("Is my LinkedIn account used?", "No. The search never logs in to LinkedIn as you and never asks for a cookie."),
        ],
        related=LF_RELATED,
        cta=("Describe your next 100 leads", "Write one sentence, get the leads with their emails. Free account, no card."),
    ),
]
