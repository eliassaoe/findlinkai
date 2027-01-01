"""New-feature tool pages (owner, 1 Jan 2027: "Sales Navigator, LinkedIn search, Lead Finder AI and the Instagram
exports each need their own tool pages, and each page must land the visitor on the right part of the app").
Keywords: SEMrush (RankerFox), US database, 1 Jan 2027 - docs/seo/built-2027-01-01.md.

Two kinds of box:
- Export Leads pages (Sales Navigator link, LinkedIn search link, a sentence): the box shows a few REAL profiles
  before signup (lead-search preview_auto: 10 from a Sales Navigator link, 5 otherwise, no emails, free, capped
  per IP and per day), then hands the search to Export Leads (lf_lead_prefill {q, src}) after a Google signup.
- Instagram export pages: the box takes the account, post or hashtag and opens that exact export after signup
  (lf_ig_prefill {tool, q}; js/lf-attribution.js maps every slug to its tool, app.html follows it).

Facts (1 Jan 2027): Export Leads 15 credits per lead with an email, 10 without; Sales Navigator 20 / 17, 25 to 1,000
per run, no LinkedIn account or cookies. InstaFinder: followers / following 0.5 credit per person (25 to 5,000),
post likers 1 (10 to 100), commenters 3 (10 to 2,000), hashtag or keyword accounts 3 (hashtag 10 to 1,000, keyword 5
to 250), profile data 1 credit per account. One credit wallet for LinkFinder AI and InstaFinder AI.
"""

S = "https://linkfinderai.com"
LS_API = "https://snxhsboboatjywgwdeds.supabase.co/functions/v1/lead-search"

G = ('<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/>'
     '<path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/>'
     '<path fill="#FBBC05" d="M10.6 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/>'
     '<path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>')

CSS = """<style>
  .tb{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:1.2rem;box-shadow:0 4px 18px rgba(0,0,0,.05);max-width:780px;margin:1.25rem auto 0}
  .tb label{display:block;font-weight:600;color:#111827;margin-bottom:.45rem}
  .tb textarea,.tb input{width:100%;border:1px solid #d1d5db;border-radius:10px;padding:.8rem .95rem;font:400 1rem Inter,sans-serif;box-sizing:border-box}
  .tb textarea{min-height:70px;resize:vertical}
  .tb__row{display:flex;gap:.6rem;flex-wrap:wrap;margin-top:.8rem}
  .tb__btn{flex:1 1 220px;display:flex;align-items:center;justify-content:center;gap:.55rem;border-radius:8px;padding:.9rem;font-weight:600;font-size:1rem;cursor:pointer;text-decoration:none;border:0}
  .tb__try{background:#111827;color:#fff!important}
  .tb__go{background:#2563eb;color:#fff!important}
  .tb__go.ig{background:linear-gradient(135deg,#8b5cf6,#d946ef)}
  .tb__g{display:inline-flex;background:#fff;border-radius:4px;padding:3px}
  .tb__email{display:block;text-align:center;color:#2563eb;font-weight:500;font-size:.9rem;text-decoration:none;margin-top:.55rem}
  .tb__fine{font-size:.8rem;color:#6b7280;text-align:center;margin:.6rem 0 0}
  .tb__out{margin-top:1rem;font-size:.92rem}
  .tb__out table{width:100%;border-collapse:collapse}
  .tb__out th,.tb__out td{border-bottom:1px solid #f3f4f6;padding:.45rem .4rem;text-align:left;vertical-align:top}
  .tb__out .blur{filter:blur(4px);user-select:none}
  .tb__msg{padding:.7rem .9rem;border-radius:8px;background:#f9fafb;color:#374151}
  .tb__err{background:#fef2f2;color:#991b1b}
  .tb__ex{font-size:.82rem;color:#6b7280;margin-top:.45rem}
  .tb__ex a{color:#2563eb;cursor:pointer}
</style>"""

# ---- Export Leads box: preview a few real profiles, then continue in Export Leads ----
LEADS_JS = """<script>
(function () {
  var API = '""" + LS_API + """';
  var box = document.getElementById('tbBox'); if (!box) return;
  var page = box.getAttribute('data-page'), src = box.getAttribute('data-src');
  var $q = document.getElementById('tbQ'), $out = document.getElementById('tbOut');
  function T(e, p) { try { posthog.capture(e, Object.assign({ page: page, src: src }, p || {})); } catch (x) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function kind(v) { return /linkedin\\.com\\/sales\\/search\\/people/i.test(v) ? 'sn' : /linkedin\\.com\\/search\\/results\\/people/i.test(v) ? 'li' : (/^https?:/i.test(v) ? 'bad' : 'ai'); }
  function keep() {
    var v = $q.value.trim(), k = kind(v);
    try { localStorage.setItem('lf_lead_prefill', JSON.stringify({ q: v, src: k === 'bad' ? src : k, from: page, ts: Date.now() }));
          localStorage.setItem('lf_intent', 'leads'); localStorage.removeItem('lf_dest'); } catch (e) {}
    return k === 'bad' ? src : k;
  }
  function signed() { try { return !!localStorage.getItem('linkFinderToken'); } catch (e) { return false; } }
  function go(method) {
    var k = keep(); T('tool_page_signup_clicked', { method: method, filled: !!$q.value.trim() });
    if (signed()) { location.href = '/lead-search?src=' + k + '&from=' + page; return; }
    location.href = method === 'google' ? '/sign-up?google=1&source=tool_page&intent=leads' : '/sign-up?intent=leads';
  }
  function msg(h, err) { $out.innerHTML = '<div class="tb__msg' + (err ? ' tb__err' : '') + '">' + h + '</div>'; }
  async function call(b) { var r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); var d = {}; try { d = await r.json(); } catch (e) {} return { s: r.status, d: d }; }
  function show(leads, total) {
    var rows = leads.slice(0, 10).map(function (l) {
      var dom = (l.company_website || '').replace(/^https?:\\/\\/(www\\.)?/, '').split('/')[0] || 'company.com';
      return '<tr><td><b>' + esc(l.full_name || ((l.first_name || '') + ' ' + (l.last_name || ''))) + '</b></td><td>' + esc(l.job_title || l.headline || '') + '</td><td>' + esc(l.company || '') +
        '</td><td>' + esc(l.location || '') + '</td><td><span class="blur">' + esc((l.first_name || 'name').toLowerCase()) + '@' + esc(dom) + '</span></td></tr>';
    }).join('');
    $out.innerHTML = '<table><thead><tr><th>Name</th><th>Job title</th><th>Company</th><th>Location</th><th>Email</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="tb__fine" style="text-align:left">These are the first real results of your search. Create your account to get the emails and the full list (25 to ' + (src === 'sn' ? '1,000' : '500') + ' people per run).</p>';
    T('tool_page_preview_shown', { n: leads.length });
  }
  async function tryIt() {
    var v = $q.value.trim(); if (!v) { $q.focus(); return; }
    var k = kind(v);
    if (k === 'bad') { msg('Paste a Sales Navigator lead search link (linkedin.com/sales/search/people…), a LinkedIn people search link (linkedin.com/search/results/people…) or describe the people in words.', true); return; }
    keep(); T('tool_page_preview_started', { kind: k });
    msg('Searching LinkedIn for you… this takes 20 to 60 seconds.');
    var st = await call({ action: 'preview_auto', input: v, page: page }).catch(function () { return { s: 0, d: {} }; });
    if (st.s === 429) { msg('You have used the free previews for today. <b>Create your free account</b> to run the full search now.', true); T('tool_page_preview_limited'); return; }
    if (!st.d || !st.d.id) { msg(esc((st.d && st.d.error) || 'The preview could not start. Create your account to run the search directly.'), true); return; }
    for (var i = 0; i < 45; i++) {
      await new Promise(function (r) { setTimeout(r, 4000); });
      var p = await call({ action: 'preview_status', id: st.d.id }).catch(function () { return { s: 0, d: {} }; });
      var d = p.d || {};
      if (d.status === 'done') { if ((d.leads || []).length) show(d.leads); else msg('No one matched that search. Try fewer words or a wider place.', true); return; }
      if (d.status === 'failed') { msg('The preview did not finish. Create your account and run it in Export Leads: nothing is charged if nobody is found.', true); return; }
    }
    msg('Still running. Create your account to see the full list in Export Leads.');
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-tb]'); if (!a) return; e.preventDefault();
    var w = a.getAttribute('data-tb');
    if (w === 'try') tryIt(); else if (w === 'ex') { $q.value = a.getAttribute('data-v'); $q.focus(); } else go(w);
  });
})();
</script>"""


def leads_box(slug, src, label, placeholder, examples, try_label):
    ex = "".join(f' <a data-tb="ex" data-v="{v}">{t}</a>' for t, v in examples)
    return (CSS + f'\n  <div class="container"><div class="tb" id="tbBox" data-page="{slug}" data-src="{src}">'
            f'<label for="tbQ">{label}</label>'
            f'<textarea id="tbQ" maxlength="1000" placeholder="{placeholder}"></textarea>'
            f'<div class="tb__ex">Try:{ex}</div>'
            f'<div class="tb__row"><a href="#" class="tb__btn tb__try" data-tb="try">{try_label}</a>'
            f'<a href="{S}/sign-up?google=1&source=tool_page&intent=leads" class="tb__btn tb__go" data-tb="google"><span class="tb__g">{G}</span>Get the full list with emails</a></div>'
            f'<a href="{S}/sign-up?intent=leads" class="tb__email" data-tb="email">or sign up with email</a>'
            '<p class="tb__fine">The preview is free and needs no account. Free credits to start, no card.</p>'
            '<div class="tb__out" id="tbOut"></div></div></div>\n')


# ---- Instagram box: keep the account / post / hashtag, open that export after signup ----
IG_JS = """<script>
(function () {
  var box = document.getElementById('tbBox'); if (!box) return;
  var page = box.getAttribute('data-page'), tool = box.getAttribute('data-tool'), dest = box.getAttribute('data-dest');
  var $q = document.getElementById('tbQ');
  function go(method) {
    var q = $q.value.trim();
    try { localStorage.setItem('lf_ig_prefill', JSON.stringify({ tool: tool, q: q, ts: Date.now() }));
          localStorage.setItem('lf_dest', JSON.stringify({ url: dest + (q ? '&q=' + encodeURIComponent(q).slice(0, 200) : ''), ts: Date.now(), from: page }));
          localStorage.setItem('lf_intent', 'insta'); } catch (e) {}
    try { posthog.capture('tool_page_signup_clicked', { page: page, tool: tool, method: method, filled: !!q }); } catch (e) {}
    var signed = false; try { signed = !!localStorage.getItem('linkFinderToken'); } catch (e) {}
    if (signed) { location.href = dest + (q ? '&q=' + encodeURIComponent(q) : ''); return; }
    location.href = method === 'google' ? '/sign-up?google=1&source=tool_page&intent=insta' : '/sign-up?intent=insta';
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-tb]'); if (!a) return; e.preventDefault();
    if (a.getAttribute('data-tb') === 'ex') { $q.value = a.getAttribute('data-v'); $q.focus(); } else go(a.getAttribute('data-tb'));
  });
  $q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go('google'); } });
})();
</script>"""


def ig_box(slug, tool, dest, label, placeholder, examples, button):
    ex = "".join(f' <a data-tb="ex" data-v="{v}">{v}</a>' for v in examples)
    return (CSS + f'\n  <div class="container"><div class="tb" id="tbBox" data-page="{slug}" data-tool="{tool}" data-dest="{dest}">'
            f'<label for="tbQ">{label}</label>'
            f'<input id="tbQ" maxlength="300" placeholder="{placeholder}">'
            f'<div class="tb__ex">Try:{ex}</div>'
            f'<div class="tb__row"><a href="{S}/sign-up?google=1&source=tool_page&intent=insta" class="tb__btn tb__go ig" data-tb="google"><span class="tb__g">{G}</span>{button}</a></div>'
            f'<a href="{S}/sign-up?intent=insta" class="tb__email" data-tb="email">or sign up with email</a>'
            '<p class="tb__fine">Free credits to start, no card. Your search is kept and opens the export directly.</p>'
            '</div></div>\n')


LEADS_REL = [("lead-search", "Export Leads", "Sentence, LinkedIn link or Sales Navigator link"),
             ("export-sales-navigator-leads", "Export Sales Navigator leads", "The full guide"),
             ("sales-navigator-export-tool", "Sales Navigator export tool", "Leads to Excel with emails"),
             ("sales-navigator-email-finder", "Sales Navigator email finder", "Emails for a whole search"),
             ("export-linkedin-search-results", "Export LinkedIn search results", "People search to CSV"),
             ("lead-finder", "Lead finder", "Describe the leads, get the list"),
             ("ai-lead-finder", "AI lead finder", "A sentence becomes a search"),
             ("email-lists", "B2B email lists", "Lists by role and industry")]

IG_REL = [("insta-finder-ai", "InstaFinder AI", "Every Instagram tool in one place"),
          ("instagram-follower-export-tool", "Instagram follower export tool", "Followers of any public account"),
          ("instagram-following-export-tool", "Instagram following export tool", "Who an account follows"),
          ("instagram-post-scraper", "Instagram post scraper", "Likers and commenters of a post"),
          ("scrape-instagram-profiles-by-niche", "Scrape profiles by niche", "1,000 accounts from hashtags"),
          ("instagram-profile-scraper", "Instagram profile scraper", "Bio, followers, email, website"),
          ("instagram-email-finder", "Instagram email finder", "Emails of Instagram accounts"),
          ("instagram-scraper", "Instagram scraper", "Every job and its price")]


def rel(items, slug, n=6):
    return [r for r in items if r[0] != slug][:n]


SN_HOW = """
      <ol>
        <li><b>Run your search in Sales Navigator.</b> Use every filter you need: title, seniority, geography, company headcount, industry, "changed jobs", "posted recently".</li>
        <li><b>Copy the link.</b> The address bar link of the results page (it starts with <code>linkedin.com/sales/search/people</code>) carries all the filters.</li>
        <li><b>Paste it here.</b> The preview shows the first real people of that search, free. In Export Leads you pick how many you want, from 25 to 1,000.</li>
        <li><b>Download the file.</b> Name, job title, company, location, LinkedIn profile and work email for each person, in a CSV you open in Excel or Google Sheets.</li>
      </ol>
      <p>No LinkedIn login, no cookies and no browser extension: your LinkedIn account is never used, so it cannot be restricted for scraping.</p>"""

SN_PRICE = """
      <div class="tbl-wrap"><table>
        <thead><tr><th>Leads</th><th>Credits (20 per lead with an email, 17 without)</th><th>Cheapest way to pay</th></tr></thead>
        <tbody>
          <tr><td>25</td><td>up to 500</td><td>New-account free credits cover part of it</td></tr>
          <tr><td>100</td><td>up to 2,000</td><td>Essential pack, $50 (2,000 credits)</td></tr>
          <tr><td>500</td><td>up to 10,000</td><td>Volume pack, $250 (15,000), or Professional, $99 a month (20,000)</td></tr>
          <tr><td>1,000</td><td>up to 20,000</td><td>Professional, $99 a month (20,000 credits)</td></tr>
        </tbody></table></div>
      <p style="margin-top:1rem;">Credits are reserved when the run starts and the unused part comes back when it ends. Annual plans are 40% off.</p>"""

LI_PRICE = """
      <div class="tbl-wrap"><table>
        <thead><tr><th>Leads</th><th>Credits (15 per lead with an email, 10 without)</th><th>Cheapest way to pay</th></tr></thead>
        <tbody>
          <tr><td>25</td><td>up to 375</td><td>New-account free credits cover part of it</td></tr>
          <tr><td>100</td><td>up to 1,500</td><td>Essential pack, $50 (2,000 credits)</td></tr>
          <tr><td>500</td><td>up to 7,500</td><td>Volume pack, $250 (15,000), or Professional, $99 a month (20,000)</td></tr>
        </tbody></table></div>
      <p style="margin-top:1rem;">Credits are reserved when the run starts and the unused part comes back when it ends. Annual plans are 40% off.</p>"""

SN_EX = [("a Sales Navigator link", "https://www.linkedin.com/sales/search/people?query=(filters%3AList((type%3ACURRENT_TITLE%2Cvalues%3AList((text%3AHead%2520of%2520Sales%2CselectionType%3AINCLUDED)))))"),
         ("a sentence", "Heads of Sales at SaaS companies in the United States")]

PAGES = []

PAGES.append(dict(
    slug="sales-navigator-export-tool",
    title="Sales Navigator Export Tool: Leads to Excel With Emails",
    description="Export a Sales Navigator search to Excel or CSV with work emails. Paste the search link, see real leads free, no LinkedIn login or cookies.",
    h1="Sales Navigator Export Tool", crumb="Sales Navigator Export Tool",
    subtitle="Sales Navigator has no export button. Paste your lead search link and get the people in an Excel or CSV file, with their work emails, without using your LinkedIn account.",
    tool_html=leads_box("sales-navigator-export-tool", "sn", "Paste your Sales Navigator lead search link", "https://www.linkedin.com/sales/search/people?query=…", SN_EX, "Show the first leads, free"),
    script=LEADS_JS,
    sections=[
        ("How to export a Sales Navigator list to Excel", SN_HOW),
        ("What is in the file", "<p>One row per person: first name, last name, job title, company, company industry and location, the person's location, LinkedIn profile URL, time in role, and the work email when one is found. It opens in Excel, Google Sheets, or imports into HubSpot, Lemlist, Instantly or any CRM.</p>"),
        ("What it costs", SN_PRICE),
        ("Why not copy the leads by hand, or use an extension", "<p>Sales Navigator shows 25 people a page and saving leads to a list does not give you a file. Browser extensions that scrape the page run on your own LinkedIn session, and LinkedIn restricts accounts it sees doing that. Here the search runs from the link alone, on our side, so your account stays out of it.</p>"),
    ],
    faq=[
        ("Can you export leads from Sales Navigator?", "Not with LinkedIn's own tools: Sales Navigator lets you save leads to lists and sync some CRMs, but it has no CSV or Excel export. A search link pasted here is turned into a file with the same people."),
        ("Do I need a Sales Navigator seat?", "You need one to build the search and copy its link. The export itself does not log in to your account."),
        ("How many leads per export?", "From 25 to 1,000 per run. Run it again with a narrower search, or a second page of filters, for more."),
        ("Is the export an account list or a lead list?", "A lead list: people. For companies, export the people and keep the company columns, or use LinkFinder AI's company lookups."),
    ],
    related=rel(LEADS_REL, "sales-navigator-export-tool"),
    cta=("Export your Sales Navigator search", "Free credits, no card. See the first leads before you pay anything."),
    signup_query="?google=1&source=tool_page&intent=leads",
))

PAGES.append(dict(
    slug="sales-navigator-email-finder",
    title="Sales Navigator Email Finder: Emails From a Search Link",
    description="Get the work emails of every lead in a Sales Navigator search. Paste the link, see the first leads free, download the list with emails.",
    h1="Sales Navigator Email Finder", crumb="Sales Navigator Email Finder",
    subtitle="Sales Navigator shows who to contact, not their email. Paste a lead search link: LinkFinder AI finds each person and their work email in the same run.",
    tool_html=leads_box("sales-navigator-email-finder", "sn", "Paste your Sales Navigator lead search link", "https://www.linkedin.com/sales/search/people?query=…", SN_EX, "Show the first leads, free"),
    script=LEADS_JS,
    sections=[
        ("Does Sales Navigator give email addresses?", "<p>No. Sales Navigator shows names, titles, companies and InMail, and some people add an email to their contact info, but there is no email column and no export. To email the people of a search, you have to find each address elsewhere.</p>"),
        ("How the emails are found", SN_HOW),
        ("What it costs", SN_PRICE),
        ("Already have a Sales Navigator export?", f'<p>If you already have the people in a CSV with their LinkedIn URLs, <a href="{S}/enrich-sales-navigator-export">enrich the export</a> instead: LinkedIn URL to email is 10 credits per person in LinkFinder AI.</p>'),
    ],
    faq=[
        ("How do I extract emails from Sales Navigator?", "Copy the link of your lead search and paste it above. The people in the search come back with their work email when one is found, in a CSV."),
        ("What share of leads get an email?", "It depends on the market. Leads without an email cost 17 credits instead of 20, so you only pay the full price for the ones you can email. Preview and run 25 first."),
        ("Does it use my LinkedIn account?", "No. The search link is enough: no login, no cookies, no extension."),
    ],
    related=rel(LEADS_REL, "sales-navigator-email-finder"),
    cta=("Get the emails of your search", "Free credits, no card. Run 25 leads and check the emails yourself."),
    signup_query="?google=1&source=tool_page&intent=leads",
))

# /export-linkedin-search-results already exists (pages_c_leads.py, a guide ranking for the keyword): give it the
# live box instead of a second page on the same keyword. Same module object build.py imports, so this sticks.
import pages_c_leads as _c  # noqa: E402
for _p in _c.PAGES:
    if _p["slug"] == "export-linkedin-search-results":
        _p["tool_html"] = leads_box("export-linkedin-search-results", "li", "Paste your LinkedIn people search link", "https://www.linkedin.com/search/results/people/?keywords=…",
                        [("a LinkedIn search link", "https://www.linkedin.com/search/results/people/?keywords=head%20of%20marketing&geoUrn=%5B%22103644278%22%5D"),
                         ("a sentence", "Marketing directors in London at companies with 50 to 500 employees")], "Show the first results, free")
        _p["script"] = (_p.get("script") or "") + LEADS_JS
        _p["signup_query"] = "?google=1&source=tool_page&intent=leads"

PAGES.append(dict(
    slug="lead-finder",
    title="Lead Finder: Find B2B Leads With Emails From One Sentence",
    description="Lead finder for B2B: describe who you want, see real matching people free, then download the list with work emails. No database to search.",
    h1="Lead Finder", crumb="Lead Finder",
    subtitle="Write who you want to reach, in one sentence. The lead finder turns it into a LinkedIn search and returns the people with their work emails.",
    tool_html=leads_box("lead-finder", "ai", "Who are you looking for?", "e.g. Founders of marketing agencies in Texas",
                        [("agency founders", "Founders of marketing agencies in Texas"), ("IT directors", "IT directors at manufacturers in Germany with 200 to 1,000 employees"),
                         ("HR heads", "Heads of HR at hospitals in the United Kingdom")], "Show 5 real leads, free"),
    script=LEADS_JS,
    sections=[
        ("How the lead finder works", """
      <ol>
        <li><b>You describe the people.</b> Job, place, type and size of company, as you would say it.</li>
        <li><b>The AI builds the search:</b> the usual job titles and their variants, locations, seniority and headcount.</li>
        <li><b>The search runs on current LinkedIn profiles,</b> so titles and companies are the ones people have today.</li>
        <li><b>Each person's work email is found in the same run.</b> You get a CSV: name, title, company, location, LinkedIn profile, email.</li>
      </ol>"""),
        ("What it costs", LI_PRICE),
        ("Lead finder or lead database?", "<p>Databases such as Apollo or ZoomInfo sell access to records collected in advance, so you filter what they already have. This lead finder searches when you ask, so a person who changed jobs last month shows their new job. You pay per lead found, with no seat or yearly contract.</p>"),
    ],
    faq=[
        ("What is a lead finder?", "A tool that turns a description of your ideal buyers into a list of real people you can contact. Here: one sentence in, people with work emails out."),
        ("Can I use a LinkedIn or Sales Navigator link instead?", "Yes, paste it in the same box."),
        ("Is there a free lead finder?", "The preview above is free and needs no account. New accounts get free credits for a first list; after that it is 15 credits per lead with an email."),
    ],
    related=rel(LEADS_REL, "lead-finder"),
    cta=("Find your first leads", "Free credits, no card. See 5 real people before you sign up."),
    signup_query="?google=1&source=tool_page&intent=leads",
))

# ---------------- Instagram ----------------
IGX = "/insta-exports?tool="
IGF = "/insta-finder?tool="


def ig_page(slug, title, desc, h1, subtitle, tool, dest, label, ph, ex, button, sections, faq, cta):
    return dict(slug=slug, title=title, description=desc, h1=h1, crumb=h1, subtitle=subtitle,
                tool_html=ig_box(slug, tool, dest, label, ph, ex, button), script=IG_JS,
                sections=sections, faq=faq, related=rel(IG_REL, slug),
                cta=cta, signup_query="?google=1&source=tool_page&intent=insta")


FOL_PRICE = """
      <div class="tbl-wrap"><table>
        <thead><tr><th>People exported</th><th>Credits (0.5 per person)</th><th>Cheapest way to pay</th></tr></thead>
        <tbody>
          <tr><td>500</td><td>250</td><td>New-account free credits</td></tr>
          <tr><td>2,000</td><td>1,000</td><td>Essential pack, $50 (2,000 credits)</td></tr>
          <tr><td>5,000</td><td>2,500</td><td>Starter, $49 a month (5,000 credits)</td></tr>
        </tbody></table></div>
      <p style="margin-top:1rem;">25 to 5,000 people per export. The same credits work in LinkFinder AI and InstaFinder AI.</p>"""

FOL_COLS = "<p>The username and name of each account, with its profile link. Add emails, phone numbers or full profile data (bio, follower count, website, category) to the same list afterwards with the profile and email tools.</p>"

PAGES.append(ig_page(
    "instagram-follower-export-tool",
    "Instagram Follower Export Tool: Followers of Any Account to CSV",
    "Instagram follower export tool: get the followers of any public account in a CSV, up to 5,000 per export, 0.5 credit each. No Instagram login.",
    "Instagram Follower Export Tool",
    "Type any public Instagram account and get its followers in a CSV. No Instagram login, no extension, up to 5,000 followers per export.",
    "followers", IGX + "followers", "Whose followers do you want?", "username or instagram.com/username", ["hubspot", "gymshark", "glossier"], "Export the followers with Google",
    [("How the follower export works", """
      <ol>
        <li><b>Type the account:</b> a username or its profile link. It must be public.</li>
        <li><b>Pick how many followers,</b> from 25 to 5,000.</li>
        <li><b>Download the CSV</b> when the export finishes, usually within a few minutes.</li>
      </ol>"""),
     ("What is in the file", FOL_COLS),
     ("What it costs", FOL_PRICE),
     ("What people use it for", "<p>Finding the audience of a competitor or a brand close to yours, building an influencer shortlist from a niche account's followers, or checking who follows you before a campaign.</p>")],
    [("Can I export followers of someone else's account?", "Yes, of any public account. Private accounts cannot be exported."),
     ("Does Instagram let you export your followers?", "Instagram's \"Download your information\" gives you your own list only, as a file you wait for. This tool exports any public account's followers directly as a CSV."),
     ("Do I need to log in to Instagram?", "No. Your Instagram account is not used.")],
    ("Export an account's followers", "Free credits, no card. Your account name is kept and the export opens directly.")))

PAGES.append(ig_page(
    "instagram-following-export-tool",
    "Instagram Following Export Tool: Who an Account Follows to CSV",
    "Export the following list of any public Instagram account to CSV: up to 5,000 accounts, 0.5 credit each, no Instagram login.",
    "Instagram Following Export Tool",
    "Get the list of accounts any public profile follows, in a CSV. Useful to map who an influencer or a brand watches.",
    "following", IGX + "following", "Whose following list do you want?", "username or instagram.com/username", ["garyvee", "nike"], "Export the following list with Google",
    [("How it works", "<ol><li><b>Type the account</b> (public).</li><li><b>Pick how many,</b> 25 to 5,000.</li><li><b>Download the CSV.</b></li></ol>"),
     ("What is in the file", FOL_COLS),
     ("What it costs", FOL_PRICE)],
    [("How do I export the following list on Instagram?", "Type the username above: the accounts it follows come back in a CSV."),
     ("Can I export both followers and following?", f'Yes, with two exports. Followers have their own tool: <a href="{S}/instagram-follower-export-tool">Instagram follower export</a>.')],
    ("Export a following list", "Free credits, no card.")))

PAGES.append(ig_page(
    "instagram-post-scraper",
    "Instagram Post Scraper: Likers and Commenters of Any Post",
    "Scrape an Instagram post: export the people who liked it or commented, with the comment text, to CSV. Paste the post or reel link. No login.",
    "Instagram Post Scraper",
    "Paste a post or reel link and export the people who engaged with it: the commenters with their comment, or the likers.",
    "commenters", IGX + "commenters", "Paste the post or reel link", "https://www.instagram.com/p/…", [], "Scrape the post with Google",
    [("What you can export from a post", """
      <div class="tbl-wrap"><table><thead><tr><th>Export</th><th>Per post</th><th>Credits</th></tr></thead><tbody>
        <tr><td>Commenters, with the comment text</td><td>10 to 2,000</td><td>3 per commenter</td></tr>
        <tr><td>Likers</td><td>10 to 100</td><td>1 per liker</td></tr>
      </tbody></table></div>
      <p style="margin-top:1rem;">After signup the commenters export opens with your link. Likers are one click away in the same screen.</p>"""),
     ("What people use it for", "<p>Picking giveaway winners from the comments, finding the people who reacted to a competitor's launch, or building a list of engaged followers of a niche account to contact.</p>")],
    [("Why are likers limited to 100?", "Instagram only shows part of a post's likers to people who do not own it, so this export stops at 100."),
     ("Does it work on reels?", "Yes, paste the reel link."),
     ("Does it work on private accounts?", "No, only public posts.")],
    ("Scrape a post's commenters", "Free credits, no card.")))

PAGES.append(ig_page(
    "scrape-instagram-profiles-by-niche",
    "How to Scrape 1,000 Instagram Profiles in a Niche",
    "Scrape 1,000 Instagram profiles in a specific niche from hashtags or keywords, then add bio, followers and emails. Step by step, with costs.",
    "Scrape 1,000 Instagram Profiles in a Niche",
    "Start from the hashtag or the keyword of your niche and get the accounts that post in it, then add their profile data and emails.",
    "hashtag", IGX + "hashtag", "Which hashtag is your niche?", "e.g. veganrecipes", ["veganrecipes", "realestateagent", "yogateacher"], "Find the accounts with Google",
    [("The method", """
      <ol>
        <li><b>Pick 2 or 3 hashtags</b> that people in the niche really use (look at a few accounts you would want on the list).</li>
        <li><b>Export the accounts posting each hashtag:</b> 10 to 1,000 per export, 3 credits per account. A keyword search ("yoga studio miami") works too, 5 to 250 accounts.</li>
        <li><b>Merge and remove duplicates</b> in the CSV.</li>
        <li><b>Add profile data</b> to the list (bio, follower count, website, category, engagement rate): 1 credit per account.</li>
        <li><b>Add emails</b> for the accounts you want to contact.</li>
      </ol>"""),
     ("What 1,000 profiles cost", """
      <div class="tbl-wrap"><table><thead><tr><th>Step</th><th>Credits for 1,000 accounts</th></tr></thead><tbody>
        <tr><td>Accounts from hashtags</td><td>3,000</td></tr><tr><td>Profile data</td><td>1,000</td></tr>
        <tr><td><b>Total</b></td><td><b>4,000</b>: the Starter plan, $49 a month (5,000 credits), covers it</td></tr>
      </tbody></table></div>""")],
    [("Is it better to use hashtags or followers of a big account?", "Hashtags find people who post about the topic; followers of a big account find people who watch it. For creators and businesses in a niche, hashtags; for an audience, followers."),
     ("Do I need a scraper script?", "No. The exports run from the app, nothing to install and no Instagram login.")],
    ("Start with a hashtag", "Free credits, no card.")))

PROFILE_SECTIONS = [
    ("What you get for each account", "<p>Username, full name, bio, follower count, website, business category, Instagram ID and engagement rate, plus the public email when the profile shows one. 1 credit per account.</p>"),
    ("One account or a whole list", "<p>Look up one account, or upload a CSV of usernames or profile links and get the data for all of them in one file.</p>"),
]
PAGES.append(ig_page(
    "instagram-profile-scraper",
    "Instagram Profile Scraper: Bio, Followers, Email, Website to CSV",
    "Scrape Instagram profiles: bio, followers, website, category, engagement rate. One account or a CSV list, 1 credit per profile, no login.",
    "Instagram Profile Scraper",
    "Get the public data of any Instagram profile, or of a whole list of them, in a CSV.",
    "profile", IGF + "profile", "Which account?", "username or instagram.com/username", ["natgeo", "hubspot"], "Scrape the profile with Google",
    PROFILE_SECTIONS + [("Need the email too?", f'<p>Emails have their own tool: <a href="{S}/instagram-email-finder">Instagram email finder</a>.</p>')],
    [("Is scraping Instagram profiles legal?", "Reading public profile data is widely done. Use it for business contact and research, follow privacy law (GDPR in Europe) and Instagram's terms for what you do with the data."),
     ("Can I scrape private profiles?", "No, only public data.")],
    ("Scrape a profile", "Free credits, no card.")))

PAGES.append(ig_page(
    "instagram-account-scraper",
    "Instagram Account Scraper: Data for One Account or a List",
    "Instagram account scraper: export the public data of accounts (bio, followers, website, category) one by one or from a CSV list. 1 credit each.",
    "Instagram Account Scraper",
    "Type an account, or bring a list of them, and get each one's public data in a file.",
    "profile", IGF + "profile", "Which account?", "username or instagram.com/username", ["natgeo", "duolingo"], "Scrape the account with Google",
    PROFILE_SECTIONS,
    [("How many accounts at once?", "As many as your CSV holds and your credits cover, 1 credit per account."),
     ("Can it find accounts for me?", f'Yes, from a hashtag or a keyword: <a href="{S}/scrape-instagram-profiles-by-niche">scrape profiles by niche</a>.')],
    ("Scrape your accounts", "Free credits, no card.")))

PAGES.append(ig_page(
    "instagram-data-scraper",
    "Instagram Data Scraper: Profiles, Followers, Comments to CSV",
    "One Instagram data scraper for every job: profile data, followers, following, likers, commenters, hashtag accounts. Prices per job, no login.",
    "Instagram Data Scraper",
    "Pick the data you need and export it to CSV. No Instagram login and nothing to install.",
    "profile", IGF + "profile", "Start with an account", "username or instagram.com/username", ["hubspot"], "Start with Google",
    [("Every export and its price", """
      <div class="tbl-wrap"><table><thead><tr><th>Data</th><th>Per export</th><th>Credits</th><th>Tool</th></tr></thead><tbody>
        <tr><td>Profile data</td><td>1 account or a CSV</td><td>1 per account</td><td><a href="https://linkfinderai.com/instagram-profile-scraper">Profile scraper</a></td></tr>
        <tr><td>Followers</td><td>25 to 5,000</td><td>0.5 per person</td><td><a href="https://linkfinderai.com/instagram-follower-export-tool">Follower export</a></td></tr>
        <tr><td>Following</td><td>25 to 5,000</td><td>0.5 per person</td><td><a href="https://linkfinderai.com/instagram-following-export-tool">Following export</a></td></tr>
        <tr><td>Post commenters</td><td>10 to 2,000</td><td>3 per commenter</td><td><a href="https://linkfinderai.com/instagram-post-scraper">Post scraper</a></td></tr>
        <tr><td>Post likers</td><td>10 to 100</td><td>1 per liker</td><td><a href="https://linkfinderai.com/export-instagram-likes">Likes export</a></td></tr>
        <tr><td>Accounts posting a hashtag</td><td>10 to 1,000</td><td>3 per account</td><td><a href="https://linkfinderai.com/instagram-hashtag-scraper">Hashtag scraper</a></td></tr>
        <tr><td>Accounts matching a keyword</td><td>5 to 250</td><td>3 per account</td><td><a href="https://linkfinderai.com/instagram-keyword-search">Keyword search</a></td></tr>
      </tbody></table></div>""")],
    [("Do I need Apify or Python?", "No. Each export runs from the app and gives you a CSV."),
     ("Are credits shared with LinkFinder AI?", "Yes, one wallet for the LinkedIn and Instagram tools.")],
    ("Start scraping", "Free credits, no card.")))
