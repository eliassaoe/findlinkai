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
FullEnrich rank, but SEMrush gave KD 21: built later the same day), social media finder (we cover two networks).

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
    ("sales-navigator-export-tool", "Sales Navigator export tool", "Leads to Excel with emails"),
    ("sales-navigator-email-finder", "Sales Navigator email finder", "Emails for a whole search"),
    ("lead-finder", "Lead finder", "One sentence, real leads"),
    ("linkedin-lead-extractor", "LinkedIn lead extractor", "Profiles and emails, no cookies"),
    ("bulk-linkedin-email-finder", "Bulk LinkedIn email finder", "Emails for a list of profiles"),
    ("linkedin-phone-number-finder", "LinkedIn phone number finder", "Direct dials from a profile"),
    ("b2b-lead-lists", "B2B lead lists", "Build one for your market"),
    ("email-lists", "B2B email lists", "CFOs, CIOs, banks, hotels and more"),
]

PAGES = [
    dict(
        slug="instagram-finder",
        title="Instagram Finder: Account Search by Name, Keyword or Username",
        description="Find Instagram accounts from a person's name, a keyword or a username, then get their email, phone and profile data. Free to try, no Instagram login.",
        h1="Instagram Finder",
        crumb="Instagram Finder",
        subtitle="Find the Instagram account you are looking for, from what you have: a person's name, a keyword, a hashtag or a username. Then get the account's email, phone and profile data.",
        tool_html=widget("details"),
        script=WIDGET_JS,
        sections=[
            ("Five ways to find an Instagram account", """
      <div class="tbl-wrap"><table>
        <thead><tr><th>You have</th><th>Use</th><th>Cost</th></tr></thead>
        <tbody>
          <tr><td>A person's name (and their company or city)</td><td><a href="https://linkfinderai.com/instagram-profile-url-finder">Instagram profile finder</a>: returns their profile URL</td><td>6 credits per account found</td></tr>
          <tr><td>A topic or a niche (<em>yoga studio miami</em>)</td><td><a href="https://linkfinderai.com/instagram-keyword-search">Instagram keyword search</a>: the accounts matching it, as a list</td><td>3 credits per account</td></tr>
          <tr><td>A hashtag</td><td><a href="https://linkfinderai.com/instagram-hashtag-scraper">Instagram hashtag scraper</a>: accounts posting under it</td><td>3 credits per account</td></tr>
          <tr><td>A business phone number</td><td><a href="https://linkfinderai.com/find-instagram-by-phone-number">Find Instagram by phone number</a>: the business's checked account</td><td>10 credits per account found</td></tr>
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
        description="An AI lead finder and lead generator: describe the people you want in one sentence, get them from LinkedIn with their work emails. No cookies, no filters.",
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
            ("Is this an AI lead generator?", "Yes, for B2B leads on LinkedIn: you describe who you want and it generates the list, with names, titles, companies, LinkedIn profiles and work emails. It does not write or send your outreach; export the list to your sequencer or CRM for that."),
            ("How much does a lead cost?", "15 credits per lead with a work email, 10 per lead without one. The Starter plan is $49 a month for 5,000 credits, about 330 leads with emails."),
            ("How many leads have an email?", "In our recent searches, about 8 in 10 leads came back with a work email. It depends on the market: it is lower for very small companies and some countries."),
            ("Can I write the request in another language?", "Yes. Write it in your language; the AI translates it into the LinkedIn search."),
            ("Do I need Sales Navigator?", "No. If you have it, you can paste a Sales Navigator search link instead of a sentence and keep every filter."),
            ("Is my LinkedIn account used?", "No. The search never logs in to LinkedIn as you and never asks for a cookie."),
        ],
        related=LF_RELATED,
        cta=("Describe your next 100 leads", "Write one sentence, get the leads with their emails. Free account, no card."),
    ),
    dict(
        slug="email-enrichment",
        title="Email Enrichment: Turn an Email Into a Full LinkedIn Profile",
        description="Email enrichment from an email address: find the person's LinkedIn profile, then their name, job title, company and location. One email or a whole CSV.",
        h1="Email Enrichment",
        crumb="Email Enrichment",
        subtitle="Start from an email address and get the person behind it: their LinkedIn profile, then their name, job title, company, location and work history. One email at a time or a whole list.",
        checks=[
            "Email in, LinkedIn profile URL out (5 credits)",
            "Add the full profile: name, title, company, location, experience (10 credits)",
            "Paste one email or upload a CSV; export to CSV, Google Sheets or HubSpot",
            "Personal emails (Gmail, Outlook) and work emails both work",
        ],
        actions=[("Enrich an email free", f"{S}/sign-up"), ("Reverse email lookup", f"{S}/reverse-email-lookup")],
        card_note="Not every email belongs to someone with a LinkedIn profile. When none is found, you see it in the result.",
        sections=[
            ("What you get from one email", """
      <div class="tbl-wrap"><table>
        <thead><tr><th>Step</th><th>You get</th><th>Credits</th></tr></thead>
        <tbody>
          <tr><td>Email &rarr; LinkedIn</td><td>The LinkedIn profile URL of the person</td><td>5</td></tr>
          <tr><td>LinkedIn &rarr; profile</td><td>Full name, headline, current job title and company, location, past roles</td><td>10</td></tr>
          <tr><td>LinkedIn &rarr; phone (optional)</td><td>A direct phone number when one is found</td><td>50</td></tr>
        </tbody></table></div>
      <p>You choose the steps. Most teams stop after the profile: it is enough to know who signed up, route a lead to the right rep, or personalise a first message.</p>"""),
            ("Enrich a whole list of emails", """
      <ol>
        <li>Sign up and open <a href="https://linkfinderai.com/app">Enrich Data</a> in the app.</li>
        <li>Pick <em>Email</em> as what you have and <em>LinkedIn profile</em> as what you want, then upload your CSV.</li>
        <li>Download the enriched CSV, or send it to Google Sheets or HubSpot.</li>
      </ol>
      <p>For a signup form or a CRM, the same lookup runs from the <a href="https://linkfinderai.com/email-enrichment-api">email enrichment API</a>.</p>"""),
            ("Where email enrichment pays off", """
      <ul class="plain">
        <li><strong>Signups:</strong> see which company and role each new user comes from, and spot the ones worth a call.</li>
        <li><strong>Inbound leads:</strong> forms with only an email become a lead with a name, a title and a company.</li>
        <li><strong>Old CRM lists:</strong> find who still works where, before you email a list from two years ago.</li>
      </ul>"""),
        ],
        faq=[
            ("What is email enrichment?", "Adding information about the person behind an email address: who they are, where they work, their role and their LinkedIn profile."),
            ("How much does it cost?", "5 credits to find the LinkedIn profile from an email, 10 more for the full profile. The Starter plan is $49 a month for 5,000 credits."),
            ("Does it work with Gmail addresses?", "Yes. Personal and work emails both work, as long as the person has a LinkedIn profile."),
            ("Can I go the other way, from a name to an email?", "Yes. From a LinkedIn profile, LinkFinder AI finds the work email (10 credits); from a full name and company, 7 credits."),
        ],
        related=[
            ("reverse-email-lookup", "Reverse email lookup", "Who is behind an email address"),
            ("email-enrichment-api", "Email enrichment API", "The same lookup from your code"),
            ("company-enrichment", "Company enrichment", "Website, phone, size and LinkedIn of a company"),
            ("b2b-data-enrichment", "B2B data enrichment", "People and companies in one list"),
            ("bulk-linkedin-email-finder", "Bulk LinkedIn email finder", "The opposite: emails for a list of profiles"),
            ("ai-lead-finder", "AI lead finder", "New leads from one sentence"),
        ],
        cta=("Enrich your first list of emails", "Upload a CSV of emails and see who is behind them. Free account, no card."),
    ),
    dict(
        slug="company-enrichment",
        title="Company Enrichment: Website, Phone, Email, Size and LinkedIn",
        description="Company enrichment from a company name: website, main phone, contact email, employee count and LinkedIn page, from 1 credit each. One company or a CSV.",
        h1="Company Enrichment",
        crumb="Company Enrichment",
        subtitle="Start from a company name and fill in the rest: website, main phone line, contact email, employee count, LinkedIn page, and the people who work there.",
        checks=[
            "Company name in, website, phone, LinkedIn page or employee count out (1 credit each)",
            "Contact email of the company (5 credits)",
            "LinkedIn company page details (6 credits) and employees (2 credits each)",
            "One company or a whole CSV; export to CSV, Google Sheets or HubSpot",
        ],
        actions=[("Enrich a company free", f"{S}/sign-up"), ("Company enrichment API", f"{S}/company-enrichment-api")],
        card_note="Pick only the columns you need: each one is charged on its own.",
        sections=[
            ("What you can add to a company", """
      <div class="tbl-wrap"><table>
        <thead><tr><th>From</th><th>You get</th><th>Credits</th></tr></thead>
        <tbody>
          <tr><td>Company name</td><td>Website</td><td>1</td></tr>
          <tr><td>Company name</td><td>Main phone number</td><td>1</td></tr>
          <tr><td>Company name</td><td>LinkedIn company page</td><td>1</td></tr>
          <tr><td>Company name</td><td>Employee count</td><td>1</td></tr>
          <tr><td>Company name</td><td>Contact email</td><td>5</td></tr>
          <tr><td>LinkedIn company page</td><td>The page's details, such as industry, size and headquarters</td><td>6</td></tr>
          <tr><td>Company name or domain</td><td>Employees with their LinkedIn profiles</td><td>2 per employee</td></tr>
        </tbody></table></div>"""),
            ("Enrich a list of companies", """
      <ol>
        <li>Sign up and open <a href="https://linkfinderai.com/app">Enrich Data</a>.</li>
        <li>Pick <em>Company name</em> as what you have, choose the column you want, and upload your CSV.</li>
        <li>Run another column on the same file if you need more: website first, then employee count, then phone.</li>
      </ol>
      <p>To reach people rather than the company, find its employees with the <a href="https://linkfinderai.com/company-employee-finder">company employee finder</a>, then add their work emails.</p>"""),
            ("Why enrich companies first", """
      <p>A list of company names is hard to act on. With a website you can de-duplicate and match it to your CRM; with an employee count you can drop companies that are too small or too big; with a LinkedIn page you can find the decision makers. Each step costs 1 credit, so cleaning a list of 1,000 companies is cheap before you spend more on contacts.</p>"""),
        ],
        faq=[
            ("What is company enrichment?", "Adding firmographic data to a company record: website, phone, size, LinkedIn page, contact email and more."),
            ("How much does it cost?", "1 credit per company for the website, phone, LinkedIn page or employee count; 5 for a contact email; 6 for LinkedIn page details; 2 per employee returned."),
            ("Can I enrich companies in HubSpot?", "Yes. Run the list from HubSpot, or send the enriched CSV back to it."),
            ("Is there an API?", "Yes, every company lookup is in the <a href=\"https://linkfinderai.com/company-enrichment-api\">company enrichment API</a>."),
        ],
        related=[
            ("company-enrichment-api", "Company enrichment API", "The same lookups from your code"),
            ("company-email-finder", "Company email finder", "The contact email of a company"),
            ("company-employee-finder", "Company employee finder", "Who works there"),
            ("b2b-data-enrichment", "B2B data enrichment", "People and companies in one list"),
            ("email-enrichment", "Email enrichment", "The person behind an email"),
            ("ai-lead-finder", "AI lead finder", "New leads from one sentence"),
        ],
        cta=("Enrich your list of companies", "Upload company names, add the columns you need. Free account, no card."),
    ),
    dict(
        slug="find-instagram-by-phone-number",
        title="Find Instagram by Phone Number: Business Account Lookup",
        description="Find the Instagram account of a business from its phone number. We match the number to the business, then check the account links its site. 10 credits.",
        h1="Find an Instagram Account by Phone Number",
        crumb="Find Instagram by Phone Number",
        subtitle="Enter a business phone number and get the Instagram account of the business behind it. Every result is checked before you pay: the account must link the business's website or show the number.",
        checks=[
            "Business phone number in, Instagram profile out",
            "Checked: the account links the business's website, or shows the number",
            "10 credits when an account is found, nothing when not",
            "Works on a whole list of numbers (CSV)",
        ],
        actions=[("Look up a number free", f"{S}/insta-finder?tool=by_phone"), ("Find Instagram by name", f"{S}/instagram-profile-url-finder")],
        card_note="This finds businesses: shops, restaurants, studios, agencies. It does not find who owns a personal mobile number, and nothing does that legitimately.",
        sections=[
            ("How it works", """
      <ol>
        <li>We search the number the way businesses print it, for example <em>(212) 254-2246</em>, and find the business it belongs to: its website and its social pages.</li>
        <li>We look for the business's Instagram account: the link on its site, the profile in the search results, or the account with its name.</li>
        <li>We check the account before returning it: its website must be the business's site, or its bio or contact button must show the number. If nothing passes, you get no result and pay nothing.</li>
      </ol>
      <p>Example: <em>+1 212 254 2246</em> returns <strong>instagram.com/katzsdeli</strong>, the account of Katz's Delicatessen in New York, because it links katzsdelicatessen.com, the site that lists that number.</p>"""),
            ("Personal numbers", """
      <p>Instagram does not publish which account a personal number belongs to, and tools that claim to tell you rely on leaked data or on abusing the password-reset page. InstaFinder AI does neither. If a person shows their number in their own bio, the lookup can find it; otherwise it returns nothing.</p>
      <p>Know the person's name instead? The <a href="https://linkfinderai.com/instagram-profile-url-finder">Instagram profile finder</a> searches by name and company or city.</p>"""),
            ("Then get the contacts", """
      <p>Once you have the account, <a href="https://linkfinderai.com/insta-finder">InstaFinder AI</a> adds its public email (contact button, bio, link-in-bio page, website) for 7 credits per email found, or the full profile for 1 credit. For a list of numbers, upload a CSV: every row is checked the same way.</p>"""),
        ],
        faq=[
            ("Can I find someone's Instagram with their phone number?", "For a business, usually yes: the number leads to the business and its account. For a private person, only if they show the number on their own profile. Nothing legitimate reveals who owns a personal number."),
            ("How much does it cost?", "10 credits when an account is found and checked, nothing when not. A free account comes with credits to try it."),
            ("Which countries work?", "Any country, as long as you include the country code (for example +44 or +33). The search is run in that country's Google."),
            ("How do I know the result is right?", "Each account is checked before it is returned: it must link the website found for the number, or show the number in its bio or contact button."),
            ("Can I look up a list of numbers?", "Yes. Upload a CSV in InstaFinder AI and pick the phone column."),
        ],
        related=related("find-instagram-by-phone-number"),
        cta=("Turn a list of business numbers into Instagram accounts", "Upload your numbers, get the checked accounts. Free account, no card."),
    ),
]
