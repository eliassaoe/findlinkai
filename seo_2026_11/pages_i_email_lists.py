"""Family A of docs/seo/seo-pages-plan-2026-11.md: "[role / industry] email list" pages (owner, 1 Jan 2027:
"create pages for Export Leads"). 15 highest-volume pages of the plan + the /email-lists hub.

Each page hands the visitor a LIST, not a lookup box: an editable search, pre-filled for the page, that opens
Export Leads (/lead-search) with that search after a one-click Google signup (intent=leads -> app.html routes to
/lead-search, which reads localStorage lf_lead_prefill). No sample rows on the pages yet: real samples need a paid
search the owner has not approved, and invented rows are not allowed (no fake records).

Facts (docs/lead-search.md, app creditCosts, 1 Jan 2027): Lead Finder AI 15 credits per lead with an email, 10 without;
25, 100 or 500 leads per run; emails found in the same run; unused credits come back. Plans: Starter $49 / 5,000
credits a month, Professional $99 / 20,000, Scale $249 / 70,000 (annual 40% off). Packs: $50 / 2,000, $100 / 5,000,
$250 / 15,000. New accounts get free credits to try it.
"""

S = "https://linkfinderai.com"

BOX_CSS = """<style>
  .lst{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:1.2rem;box-shadow:0 4px 18px rgba(0,0,0,.05);max-width:760px;margin:1.25rem auto 0}
  .lst label{display:block;font-weight:600;color:#111827;margin-bottom:.45rem}
  .lst textarea{width:100%;min-height:74px;border:1px solid #d1d5db;border-radius:10px;padding:.8rem .95rem;font:400 1rem Inter,sans-serif;resize:vertical;box-sizing:border-box}
  .lst__go{display:flex;align-items:center;justify-content:center;gap:.6rem;background:#2563eb;color:#fff!important;padding:.95rem;border-radius:8px;font-weight:600;text-decoration:none;margin:.8rem 0 .5rem;cursor:pointer;border:0;width:100%;font-size:1rem}
  .lst__g{display:inline-flex;background:#fff;border-radius:4px;padding:3px}
  .lst__email{display:block;text-align:center;color:#2563eb;font-weight:500;font-size:.9rem;text-decoration:none}
  .lst__fine{font-size:.8rem;color:#6b7280;text-align:center;margin:.6rem 0 0}
</style>"""

G = ('<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/>'
     '<path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/>'
     '<path fill="#FBBC05" d="M10.6 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/>'
     '<path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>')

# One script for every list page: keep the (edited) search, then open Export Leads (signed in) or the Google signup.
LIST_JS = """<script>
(function () {
  function go(method) {
    var box = document.getElementById('lstQ'), q = box ? box.value.trim() : '';
    var page = (document.getElementById('lstBox') || {}).getAttribute ? document.getElementById('lstBox').getAttribute('data-page') : '';
    try { localStorage.setItem('lf_lead_prefill', JSON.stringify({ q: q, ts: Date.now() })); localStorage.setItem('lf_intent', 'leads'); } catch (e) {}
    try { posthog.capture('us_list_signup_clicked', { page: page, method: method, edited: box && box.value !== box.defaultValue }); } catch (e) {}
    var signed = false; try { signed = !!localStorage.getItem('linkFinderToken'); } catch (e) {}
    location.href = signed ? '/lead-search' : (method === 'google' ? '/sign-up?google=1&source=list_page&intent=leads' : '/sign-up?intent=leads');
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-lst]');
    if (!a) return; e.preventDefault(); go(a.getAttribute('data-lst'));
  });
})();
</script>"""


def box(slug, prompt, n_label):
    return (BOX_CSS + f'\n  <div class="container"><div class="lst" id="lstBox" data-page="{slug}">'
            f'<label for="lstQ">Who do you want on your list?</label>'
            f'<textarea id="lstQ" maxlength="500">{prompt}</textarea>'
            f'<a href="{S}/sign-up?google=1&source=list_page&intent=leads" class="lst__go" data-lst="google"><span class="lst__g">{G}</span>Get {n_label} with emails, free with Google</a>'
            f'<a href="{S}/sign-up?intent=leads" class="lst__email" data-lst="email">or sign up with email</a>'
            '<p class="lst__fine">Edit the sentence to change job, place or company size. Free credits to start, no card.</p></div></div>\n')


def price_table(role):
    return f"""
      <div class="tbl-wrap"><table>
        <thead><tr><th>List size</th><th>Credits (15 per {role[:-1] if role.endswith('s') else role} with an email)</th><th>Cheapest way to pay</th></tr></thead>
        <tbody>
          <tr><td>25</td><td>375</td><td>The free credits of a new account cover part of it</td></tr>
          <tr><td>100</td><td>1,500</td><td>Essential pack, $50 (2,000 credits)</td></tr>
          <tr><td>500</td><td>7,500</td><td>Volume pack, $250 (15,000 credits), or Professional, $99 a month (20,000)</td></tr>
          <tr><td>1,000</td><td>15,000</td><td>Professional, $99 a month (20,000 credits)</td></tr>
        </tbody></table></div>
      <p style="margin-top:1rem;">A person found without an email costs 10 credits instead of 15, and credits you reserved but did not use come back to your balance. Annual plans are 40% off.</p>"""


HOW = """
      <ol>
        <li><b>Describe the people.</b> One sentence: the job, the place, and the kind of company if it matters. The AI turns it into job titles, location and company size.</li>
        <li><b>Pick the size.</b> 25, 100 or 500 people per run. Run another search for more.</li>
        <li><b>Get the file.</b> Each person comes back with name, job title, company, location, LinkedIn profile and work email, in one CSV.</li>
        <li><b>Add more if you need it.</b> "Enrich this list" adds phone numbers or full profiles to the same people.</li>
      </ol>"""

WHY_BUILD = """
      <p>Bought email lists are built once and sold many times. By the time you mail them, people have changed jobs, the same contacts have been mailed by every other buyer, and bounces hurt your domain. Vendors ranking for this search usually charge $0.10 to $0.50 per contact for a fixed file.</p>
      <p>A list built on demand starts from the person's current LinkedIn profile, so the job title is the one they have today, and the email is found at the moment you run it. You pay per person with an email, for the exact people you described, and nobody else got the same file.</p>"""


def page(slug, title, desc, h1, role, n_label, prompt, intro, who, titles, faq_extra, related):
    return dict(
        slug=slug, title=title, description=desc, h1=h1, crumb=h1,
        subtitle=intro,
        tool_html=box(slug, prompt, n_label),
        script=LIST_JS,
        sections=[
            (f"Who buys a list of {role}", f"<p>{who}</p>"),
            ("Job titles to put in the sentence", "<p>Say the titles you want, or let the AI pick the usual ones. For this list:</p><ul class=\"plain\">"
             + "".join(f"<li>{t}</li>" for t in titles) + "</ul>"),
            ("How the list is built", HOW),
            ("What it costs", price_table(role)),
            ("Why build it instead of buying one", WHY_BUILD),
        ],
        faq=[
            (f"Is this a ready-made {role} email list I download?", "No. The list is built when you run it, from the description in the box: current LinkedIn profiles, then each person's work email found in the same run. That is why the job titles are current and nobody else has the same file."),
            ("How good are the emails?", "They come from the same email finder as LinkFinder AI's LinkedIn lookups, found in the same run. A person with no email found costs 10 credits instead of 15. Run 25 first and check them before a bigger list."),
            ("Can I filter by country, state or company size?", "Yes, write it in the sentence: \"in Texas\", \"in the UK\", \"companies with 50 to 500 employees\", \"SaaS companies\". The AI turns it into filters."),
            ("Is it legal to email these people?", "B2B cold email to work addresses is allowed in the US under CAN-SPAM (clear sender, a way to opt out). In the UK and EU, work emails fall under GDPR legitimate interest and PECR rules for corporate subscribers: keep it relevant to their job and honour opt-outs."),
        ] + faq_extra,
        related=related,
        cta=(f"Build your {role} list now", "Free credits, no card. Start with 25 and check the emails yourself before you buy more."),
        signup_query="?google=1&source=list_page&intent=leads",
    )


HUB_REL = ("email-lists", "B2B email lists", "Every list you can build")
REL_LEADS = [("lead-search", "Export Leads", "Leads with emails from a sentence or a link"),
             ("ai-lead-finder", "AI lead finder", "Describe the people, get the list"),
             ("export-sales-navigator-leads", "Export Sales Navigator leads", "Every filter kept, emails included")]

LISTS = [
    ("cfo-email-list", "CFO Email List: Build One With Work Emails", "cfo email list",
     "CFO Email List", "CFOs", "25 CFOs",
     "CFOs of US companies with 50 to 1,000 employees",
     "Build a list of Chief Financial Officers with their work emails, for the country, industry and company size you sell to. Current job titles from LinkedIn, emails found when you run it.",
     "Companies selling finance software (spend management, AP automation, FP&amp;A, payroll), fractional CFO and accounting firms, banks and lenders, insurance brokers and M&amp;A advisers. The CFO signs off on anything that touches cash, so finance tools usually need this list first.",
     ["Chief Financial Officer (CFO)", "VP Finance", "Finance Director", "Head of Finance", "Controller, for smaller companies"],
     [("Can I get CFOs of hospitals only?", "Yes: write \"CFOs of hospitals and health systems in the US\". Hospital CFO is one of the most searched versions of this list.")]),
    ("cio-email-list", "CIO Email List: Chief Information Officers, With Emails", "cio email list",
     "CIO Email List", "CIOs", "25 CIOs",
     "Chief Information Officers of US companies with more than 200 employees",
     "Build a list of Chief Information Officers and IT leaders with their work emails, filtered by country, industry and company size.",
     "IT vendors, MSPs, cybersecurity and cloud companies, IT recruiters and consultancies. In mid-size companies the CIO owns the IT budget and the vendor list.",
     ["Chief Information Officer (CIO)", "VP of IT", "IT Director", "Head of IT", "Chief Digital Officer"],
     [("CIO or CTO: which one do I need?", "CIOs run internal IT (systems, security, vendors). CTOs run the product's technology in software companies. Selling IT tools or services to a non-tech company: CIO. Selling developer tools: CTO.")]),
    ("coo-email-list", "COO Email List: Chief Operating Officers With Emails", "coo email list",
     "COO Email List", "COOs", "25 COOs",
     "Chief Operating Officers of US companies with 50 to 500 employees",
     "Build a list of Chief Operating Officers with their work emails, for the companies you sell to.",
     "Operations software (ERP, logistics, scheduling, workforce), consultancies, outsourcing and BPO providers, facilities and fleet services. The COO owns processes and headcount, so anything that saves operational time goes through them.",
     ["Chief Operating Officer (COO)", "VP Operations", "Director of Operations", "Head of Operations"],
     [("Can I target COOs in one industry?", "Yes: \"COOs of logistics companies in the Midwest\" or \"COOs of private clinics in California\". The industry goes in the sentence.")]),
    ("cao-email-list", "CAO Email List: Chief Accounting Officers With Emails", "cao email list",
     "CAO Email List", "Chief Accounting Officers", "25 CAOs",
     "Chief Accounting Officers of US public and large private companies",
     "Build a list of Chief Accounting Officers and heads of accounting with their work emails.",
     "Audit and accounting firms, close and reconciliation software, tax technology, lease accounting and revenue recognition tools. The CAO usually exists in larger or listed companies, below the CFO.",
     ["Chief Accounting Officer (CAO)", "VP Accounting", "Corporate Controller", "Head of Accounting"],
     [("Why are CAO lists smaller than CFO lists?", "Only larger companies have a separate Chief Accounting Officer. Add \"Corporate Controller\" or \"VP Accounting\" to the sentence to reach the same job in mid-size companies.")]),
    ("hospitality-industry-email-list", "Hospitality Industry Email List: Hotels and Venues", "hospitality industry email list",
     "Hospitality Industry Email List", "hotel managers", "25 hotel managers",
     "General managers and owners of independent hotels in the United States",
     "Build a list of hotel, resort and hospitality decision makers with their work emails: general managers, owners, directors of sales.",
     "Hotel software (PMS, booking engines, revenue management), food and beverage suppliers, linen and cleaning services, travel and event agencies, hospitality recruiters.",
     ["General Manager", "Hotel Owner", "Director of Sales", "Revenue Manager", "Director of Operations"],
     [("Can I get independent hotels only, not chains?", "Yes: write \"independent hotels\" or \"boutique hotels\" in the sentence. Chains mostly buy centrally, so independents are often the better list.")]),
    ("banking-industry-email-list", "Banking Email List: Bank Executives With Work Emails", "banking email list",
     "Banking Email List", "bank executives", "25 bank executives",
     "Presidents and chief lending officers of community banks in the United States",
     "Build a list of bank executives with their work emails: community and regional banks, credit unions, by state and role.",
     "Core banking and lending software, compliance and KYC vendors, bank consultants, marketing agencies for financial institutions, fintech partnerships teams.",
     ["President / CEO", "Chief Lending Officer", "Chief Risk Officer", "Branch Manager", "VP Commercial Banking"],
     [("Can I include credit unions?", "Yes: \"presidents of credit unions in Ohio\". Say banks, credit unions or both.")]),
    ("financial-services-email-list", "Financial Services Email List: Finance Firms, With Emails", "financial services email list",
     "Financial Services Email List", "financial services leaders", "25 finance leaders",
     "Founders and managing directors of independent financial advisory firms in the US",
     "Build a list of decision makers at financial services firms: wealth managers, advisers, insurance, lending, fintech.",
     "Wealth-tech and CRM for advisers, compliance tools, lead generation for advisers, insurance carriers recruiting agents, fund administrators.",
     ["Managing Director", "Founder / Principal", "Chief Executive Officer", "Head of Compliance", "Financial Adviser"],
     [("Can I target one type of firm?", "Yes: wealth managers, insurance agencies, mortgage brokers, RIAs or fintech startups. Name it in the sentence.")]),
    ("uk-business-email-list", "UK Business Email List: Decision Makers With Emails", "uk business email list",
     "UK Business Email List", "UK business owners", "25 UK decision makers",
     "Managing directors of UK companies with 10 to 200 employees",
     "Build a list of UK business decision makers with their work emails, by region, industry, job and company size.",
     "Anyone selling to British SMEs: software, accountancy, marketing agencies, recruitment, commercial insurance, energy brokers.",
     ["Managing Director", "Director", "Founder / Owner", "Operations Director", "Finance Director"],
     [("Can I email UK businesses legally?", "Yes, with care: PECR lets you email corporate subscribers (limited companies) without prior consent if the message is relevant and has an opt-out. Sole traders count as individuals, so be stricter with them.")]),
    ("it-decision-makers-email-list", "IT Decision Makers Email List: IT Directors With Emails", "it decision makers email list",
     "IT Decision Makers Email List", "IT decision makers", "25 IT decision makers",
     "IT directors and heads of IT at US companies with 100 to 1,000 employees",
     "Build a list of the people who buy technology: IT directors, heads of IT, CIOs and CTOs, with their work emails.",
     "SaaS and infrastructure vendors, MSPs and MSSPs, hardware resellers, IT training and certification companies.",
     ["IT Director", "Head of IT", "VP of IT", "IT Manager", "CIO / CTO"],
     [("What counts as an IT decision maker?", "Whoever signs or shortlists the purchase: in small companies the IT manager, in mid-size companies the IT director or head of IT, in large ones the CIO and VPs. Say the company size and the AI picks the right level.")]),
    ("manufacturing-email-list", "Manufacturing Email List: Plant and Operations Leaders", "manufacturing email list",
     "Manufacturing Email List", "manufacturing leaders", "25 manufacturing leaders",
     "Plant managers and operations directors at US manufacturers with 50 to 500 employees",
     "Build a list of manufacturing decision makers with their work emails: owners, plant managers, operations and procurement.",
     "Industrial suppliers and distributors, MES and ERP software, automation and robotics integrators, energy efficiency and maintenance services, industrial recruiters.",
     ["President / Owner", "Plant Manager", "Operations Director", "Procurement Manager", "Maintenance Manager"],
     [("Can I pick one type of manufacturing?", "Yes: metal fabrication, food processing, plastics, electronics, machining. Write it in the sentence.")]),
    ("engineers-email-list", "Engineering Email List: Engineers and Engineering Managers", "engineering email list",
     "Engineering Email List", "engineering managers", "25 engineering managers",
     "Engineering managers at US industrial and technology companies",
     "Build a list of engineers and engineering leaders with their work emails, by discipline, industry and seniority.",
     "CAD and simulation software, test and measurement equipment, component suppliers, technical recruiters, engineering training providers.",
     ["Engineering Manager", "Director of Engineering", "Chief Engineer", "Mechanical / Electrical Engineer", "R&amp;D Manager"],
     [("Can I target one engineering discipline?", "Yes: mechanical, electrical, civil, chemical or software. Name it in the sentence, with the seniority you want.")]),
    ("retail-industry-email-list", "Retail Industry Email List: Retailers With Work Emails", "retail industry email list",
     "Retail Industry Email List", "retail decision makers", "25 retail decision makers",
     "Owners and directors of independent retail chains in the United States",
     "Build a list of retail decision makers with their work emails: owners, store directors, buyers and e-commerce leads.",
     "Point-of-sale and inventory software, wholesalers and brands looking for stockists, store fit-out and signage, retail marketing agencies.",
     ["Owner / President", "Director of Retail", "Store Director", "Buyer / Merchandising Manager", "Head of E-commerce"],
     [("Can I find buyers at retailers for my product?", "Yes: \"buyers at independent gift shops in the US\" or \"category buyers at regional grocery chains\". Buyers are the people who list new products.")]),
    ("software-engineers-email-list", "Software Engineers Email List: Developers With Emails", "software engineers email list",
     "Software Engineers Email List", "software engineers", "25 software engineers",
     "Senior software engineers at US SaaS companies",
     "Build a list of software engineers and developers with their work emails, by stack, seniority and company type.",
     "Developer tools and APIs, tech recruiters and hiring platforms, coding education, dev-focused events and communities.",
     ["Software Engineer", "Senior Software Engineer", "Staff Engineer", "Engineering Manager", "Backend / Frontend Developer"],
     [("Can I target developers by language?", "Partly: write \"Python developers\" or \"React engineers\". Matching uses job titles and profiles, so stacks written in the title match best.")]),
    ("facility-managers-email-list", "Facility Managers Email List: With Work Emails", "facility management email list",
     "Facility Managers Email List", "facility managers", "25 facility managers",
     "Facility managers and directors of facilities at US companies and hospitals",
     "Build a list of facility managers with their work emails: offices, hospitals, schools, warehouses and plants.",
     "Cleaning and janitorial services, HVAC and energy contractors, security and access control, building maintenance software, furniture and workplace suppliers.",
     ["Facility Manager", "Director of Facilities", "Building Manager", "Maintenance Manager", "Workplace Manager"],
     [("Can I target one type of building?", "Yes: hospitals, universities, warehouses, office campuses or manufacturing plants. Say it in the sentence.")]),
    ("marketing-directors-email-list", "Marketing Director Email List: Marketing Leaders, Emails", "marketing director email list",
     "Marketing Director Email List", "marketing directors", "25 marketing directors",
     "Marketing directors at US B2B companies with 50 to 500 employees",
     "Build a list of marketing directors and managers with their work emails, by industry and company size.",
     "Marketing agencies, martech and ad-tech vendors, event and sponsorship sellers, content and video production studios, PR firms.",
     ["Marketing Director", "Head of Marketing", "VP Marketing", "Marketing Manager", "CMO"],
     [("Director or CMO?", "In companies under about 200 people the marketing director is usually the top marketer. Above that, add CMO and VP Marketing to the sentence.")]),
    # 1 Jan 2027 (owner: "crée les pages"): the rest of family A from docs/seo/keyword-plan-2026-11.csv.
    ("usa-business-email-list", "USA Business Email List: US Decision Makers With Emails", "usa business email list",
     "USA Business Email List", "US business contacts", "25 US contacts",
     "Owners and CEOs of US companies with 10 to 200 employees",
     "Build a list of US business decision makers with their work emails, by state, industry and company size. Also works for Canada and all of North America.",
     "Anyone selling to US companies: SaaS, agencies, financial services, logistics, recruiters. A fresh list built for your exact market beats a national file bought once.",
     ["Owner", "Founder", "CEO", "President", "General Manager"],
     [("Can I target one state or city?", "Yes: \"in Texas\", \"in the New York area\", \"in Florida and Georgia\". Write it in the sentence."),
      ("Does it cover Canada or North America?", "Yes. Write \"in Canada\" or \"in the US and Canada\".")]),
    ("healthcare-email-lists", "Healthcare Email Lists: Doctors, Nurses, Clinic Managers", "healthcare email list",
     "Healthcare Email Lists", "healthcare professionals", "25 healthcare contacts",
     "Pediatricians and clinic directors in the United States",
     "Build a list of physicians, nurses and clinic managers with their work emails, by specialty and location. Pediatricians, dentists, practice managers, hospital department heads.",
     "Medical device and pharma reps, healthcare software (EHR, scheduling, billing), staffing agencies, medical training providers, and suppliers to clinics.",
     ["Pediatrician", "Chief of Pediatrics", "Practice Manager", "Nurse Manager", "Medical Director"],
     [("Can I target one specialty?", "Yes: write the specialty (\"pediatricians\", \"orthodontists\", \"ambulatory care nurses\") and the place."),
      ("Are these work emails?", "Yes, the emails found are professional addresses. Only people with a LinkedIn profile can be found, which covers managers and doctors in private practice better than hospital staff.")]),
    ("education-email-lists", "Education Email Lists: Teachers, Principals, School Leaders", "education email list",
     "Education Email Lists", "educators", "25 educators",
     "Principals of high schools in California",
     "Build a list of principals, teachers and school administrators with their work emails, by state and school type.",
     "EdTech companies, publishers, school suppliers, training providers, tutoring and after-school programs, recruiters for schools.",
     ["Principal", "Assistant Principal", "Teacher", "Head of School", "District Superintendent"],
     [("Public or private schools?", "Either: write \"private schools\", \"charter schools\" or \"school districts\" in the sentence."),
      ("Universities too?", "Yes: \"deans\", \"department heads\" or \"admissions directors at US universities\".")]),
    ("industry-email-lists", "Industry Email Lists: Build a List for Any Industry", "industry email list",
     "Industry Email Lists", "contacts in one industry", "25 contacts",
     "Operations managers at logistics companies in the United States",
     "Pick the industry, the job and the place: LinkFinder AI builds the list from current LinkedIn profiles and finds the work emails.",
     "Any B2B seller whose market is one industry or a few: software for construction, services for restaurants, supplies for manufacturers.",
     ["Owner", "Operations Manager", "Purchasing Manager", "Plant Manager", "Head of Sales"],
     [("Which industries work?", "Any industry people list on LinkedIn: construction, logistics, hospitality, retail, banking, software, healthcare, energy, agriculture and more.")]),
    ("international-business-email-list", "International Business Email List: Any Country, With Emails", "international business email list",
     "International Business Email List", "international contacts", "25 contacts",
     "Managing directors of software companies in Germany, France and the Netherlands",
     "Build a business email list for any country or region: Europe, Latin America, the Middle East, Asia-Pacific. Current job titles, work emails.",
     "Companies expanding abroad, export businesses, international recruiters, event organizers and anyone selling across borders.",
     ["Managing Director", "CEO", "Country Manager", "Head of Sales", "Founder"],
     [("Which countries?", "Anywhere people have LinkedIn profiles. Name up to five countries or regions in the sentence, e.g. \"South America\" or \"Brazil and Mexico\".")]),
    ("general-managers-email-list", "General Managers Email List: GMs With Work Emails", "general managers email list",
     "General Managers Email List", "general managers", "25 general managers",
     "General managers of hotels in Florida",
     "Build a list of general managers with their work emails, for the industry and places you sell to: hotels, car dealerships, restaurants, plants, branches.",
     "Suppliers and service providers who sell to one site at a time: hotel and restaurant suppliers, dealership software, facility services, local marketing agencies.",
     ["General Manager", "Site Manager", "Branch Manager", "Store Manager", "Operations Manager"],
     [("Which GMs?", "Say the industry: \"general managers of car dealerships in Ohio\" gives a very different list from \"general managers of SaaS companies\".")]),
    ("investors-email-list", "Investors Email List: VCs, Angels and Fund Managers", "investors email list",
     "Investors Email List", "investors", "25 investors",
     "Partners at seed-stage venture capital firms in the United States",
     "Build a list of investors with their work emails: venture partners, angels, family office and fund managers, by stage, sector and place.",
     "Founders raising a round, fund administrators and service providers to funds, event organizers, M&amp;A advisers.",
     ["Partner", "Principal", "Managing Partner", "Angel Investor", "Investment Manager"],
     [("Angels too?", "Yes, when they describe themselves as angel investors on LinkedIn. Write \"angel investors in London who invest in fintech\".")]),
    ("business-owners-email-list", "Business Owners Email List: Small and Local Businesses", "business owners email list",
     "Business Owners Email List", "business owners", "25 business owners",
     "Owners of small businesses in Chicago with 2 to 50 employees",
     "Build a list of small and local business owners with their work emails, by city, industry and company size.",
     "Accountants, local marketing agencies, payment and POS providers, insurance brokers, business lenders and SME software.",
     ["Owner", "Founder", "Co-Founder", "Managing Director", "President"],
     [("Local businesses only?", "Write the city or county and the kind of business: \"owners of dental clinics in Austin\".")]),
    ("administrators-email-list", "Administrators Email List: Office and Administration Managers", "administrators email list",
     "Administrators Email List", "administrators", "25 administrators",
     "Office managers and administration managers at US companies with 20 to 200 employees",
     "Build a list of office managers and administrators with their work emails. They often buy the office tools, supplies and services.",
     "Office suppliers, facility services, coffee and catering, HR and payroll tools, IT support for small offices.",
     ["Office Manager", "Administration Manager", "Administrative Director", "Executive Assistant", "Operations Administrator"],
     [("Hospital or school administrators?", "Yes: write \"hospital administrators\" or \"school administrators\" with the place.")]),
    ("decision-makers-email-list", "Decision Makers Email List: The People Who Sign", "decision makers email list",
     "Decision Makers Email List", "decision makers", "25 decision makers",
     "Founders, CEOs and VPs at US software companies with 20 to 200 employees",
     "Build a list of the people who decide in the companies you sell to: owners, C-level and VPs, with their work emails.",
     "Any B2B seller: the list puts you in front of the people who can say yes, instead of a generic inbox.",
     ["CEO", "Founder", "Owner", "VP", "Director"],
     [("Who counts as a decision maker?", "It depends on what you sell. For small companies, the owner or CEO. For bigger ones, the head of the team that uses your product: write that title in the sentence.")]),
    ("call-center-industry-email-list", "Call Center Industry Email List: Contact Center Leaders", "call center industry email list",
     "Call Center Industry Email List", "call center managers", "25 call center managers",
     "Call center managers and heads of customer support in the United States",
     "Build a list of contact center and customer support leaders with their work emails, in BPOs and in-house support teams.",
     "Contact center software (CCaaS, workforce management, QA), telecom, outsourcing firms, support training providers.",
     ["Call Center Manager", "Contact Center Director", "Head of Customer Support", "Customer Service Manager", "VP Customer Experience"],
     [("BPOs or in-house teams?", "Both: write \"at BPO companies\" for outsourcers, or the industry for in-house support teams.")]),
    ("automotive-industry-email-list", "Automotive Industry Email List: Dealers, OEMs, Suppliers", "automotive industry email list",
     "Automotive Industry Email List", "automotive contacts", "25 automotive contacts",
     "General managers of car dealerships in Texas",
     "Build a list of automotive contacts with their work emails: dealership managers, fleet managers, OEM and parts supplier buyers.",
     "Dealership software, automotive marketing agencies, parts and equipment suppliers, fleet services, auto finance.",
     ["Dealer Principal", "General Manager", "Fleet Manager", "Purchasing Manager", "Service Manager"],
     [("Dealers or manufacturers?", "Both work. \"Dealer principals in Ohio\" and \"procurement managers at automotive suppliers in Michigan\" are two different lists.")]),
    ("bank-tellers-email-list", "Bank Teller Email List: Tellers and Branch Staff", "bank teller email list",
     "Bank Teller Email List", "bank tellers", "25 bank tellers",
     "Bank tellers and branch managers at community banks in the United States",
     "Build a list of bank tellers and branch staff with their work emails, by bank type and state.",
     "Banking recruiters, training and certification providers, branch technology vendors, financial-career programs.",
     ["Bank Teller", "Head Teller", "Branch Manager", "Personal Banker", "Universal Banker"],
     [("Only community banks or credit unions?", "Write it: \"tellers at credit unions in Pennsylvania\".")]),
    ("chief-investment-officer-email-list", "Chief Investment Officer Email List: CIOs of Funds and Firms", "chief investment officer email list",
     "Chief Investment Officer Email List", "chief investment officers", "25 CIOs",
     "Chief Investment Officers at asset managers and family offices in the United States",
     "Build a list of Chief Investment Officers with their work emails: asset managers, pension funds, endowments, family offices.",
     "Fund managers raising capital, investment research and data providers, fund administrators, wealth-tech vendors.",
     ["Chief Investment Officer", "Head of Investments", "Portfolio Manager", "Managing Director, Investments", "Investment Director"],
     [("Not the IT kind of CIO?", "Right: write \"Chief Investment Officer\" in full, or \"CIOs of pension funds\", so the AI does not pick Chief Information Officers.")]),
    ("cloud-computing-industry-email-list", "Cloud Computing Industry Email List: Cloud and DevOps Leaders", "cloud computing industry email list",
     "Cloud Computing Industry Email List", "cloud leaders", "25 cloud leaders",
     "Heads of cloud infrastructure and DevOps at US companies with 200 to 5,000 employees",
     "Build a list of cloud, infrastructure and DevOps leaders with their work emails, at cloud vendors and at the companies that buy cloud.",
     "Cloud consultancies, FinOps and monitoring tools, security vendors, MSPs and cloud resellers, tech recruiters.",
     ["Head of Cloud", "VP Infrastructure", "DevOps Manager", "Cloud Architect", "CTO"],
     [("Buyers or vendors?", "Both: \"heads of cloud at banks\" finds buyers, \"sales directors at cloud providers\" finds vendor staff.")]),
    ("quality-control-email-list", "Quality Control Email List: QA and Quality Managers", "quality control professionals email list",
     "Quality Control Email List", "quality managers", "25 quality managers",
     "Quality managers at manufacturing companies in the United States",
     "Build a list of quality control and quality assurance managers with their work emails, by industry and place.",
     "Inspection and testing equipment, QMS software, ISO consultants and certification bodies, lab services.",
     ["Quality Manager", "Quality Control Manager", "QA Manager", "Quality Director", "Quality Engineer"],
     [("Food or pharma quality?", "Write the industry: \"quality managers at food manufacturers\" or \"QA directors at pharma companies\".")]),
    ("ciso-email-list", "CISO Email List: Chief Information Security Officers", "ciso email list",
     "CISO Email List", "CISOs", "25 CISOs",
     "Chief Information Security Officers at US companies with more than 500 employees",
     "Build a list of CISOs and security leaders with their work emails, by industry and company size.",
     "Cybersecurity vendors, security consultancies and MSSPs, compliance and audit firms, security recruiters.",
     ["Chief Information Security Officer (CISO)", "Head of Security", "VP Information Security", "Security Director", "IT Security Manager"],
     [("Smaller companies have no CISO: what then?", "Add \"Head of IT\" or \"IT Security Manager\" to the sentence for companies under about 300 people.")]),
    ("commercial-directors-email-list", "Commercial Directors Email List: Sales and Commercial Leaders", "commercial directors email list",
     "Commercial Directors Email List", "commercial directors", "25 commercial directors",
     "Commercial directors at manufacturing companies in the United Kingdom",
     "Build a list of commercial directors and heads of sales with their work emails, by country and industry.",
     "Sales tools and training, pricing software, distributors, trade show organizers, commercial recruiters.",
     ["Commercial Director", "Chief Commercial Officer", "Head of Sales", "Sales Director", "VP Commercial"],
     [("Is a commercial director the same as a sales director?", "Often close: in the UK and Europe \"commercial director\" usually covers sales and pricing. Put both titles in the sentence.")]),
]

PAGES = []
for (slug, title, kw, h1, role, n_label, prompt, intro, who, titles, faq_extra) in LISTS:
    desc = f"Build a {kw} on demand: current job titles from LinkedIn and work emails, filtered by country and company size. Start free."
    if len(desc) > 165:
        desc = f"Build a {kw} on demand: current LinkedIn job titles and work emails, by country and company size. Start free."
    rel = [HUB_REL] + [(s, t, d) for s, t, d in [(x[0], x[3], f"{x[4][0].upper()}{x[4][1:]} with emails") for x in LISTS] if s != slug][:3] + REL_LEADS
    PAGES.append(page(slug, title, desc, h1, role, n_label, prompt, intro, who, titles, faq_extra, rel))

hub_rows = "".join(f'<tr><td><a href="{S}/{x[0]}">{x[3]}</a></td><td>{x[6]}</td></tr>' for x in LISTS)
PAGES.append(dict(
    slug="email-lists",
    title="B2B Email Lists: Build Any List With Work Emails",
    description="Build B2B email lists on demand: CFOs, CIOs, IT directors, banks, hotels, manufacturers and more, with current job titles and work emails.",
    h1="B2B Email Lists, Built on Demand",
    crumb="B2B Email Lists",
    subtitle="Describe the people you want to reach. LinkFinder AI builds the list from current LinkedIn profiles and finds each person's work email when you run it.",
    tool_html=box("email-lists", "Heads of Sales at SaaS companies in the United States, 50 to 500 employees", "25 leads"),
    script=LIST_JS,
    sections=[
        ("Lists people build most", '<div class="tbl-wrap"><table><thead><tr><th>List</th><th>Example search</th></tr></thead><tbody>' + hub_rows + "</tbody></table></div>"),
        ("How the list is built", HOW),
        ("Why build it instead of buying one", WHY_BUILD),
        ("What it costs", price_table("leads")),
    ],
    faq=[
        ("Is this a database I download?", "No. Each list is built when you run it, from your description: current LinkedIn profiles, then work emails found in the same run."),
        ("Which countries work?", "Anywhere people have LinkedIn profiles. Write the country, state or city in the sentence."),
        ("How many people per run?", "25, 100 or 500 per run. Run another search for more."),
    ],
    related=REL_LEADS + [("b2b-lead-lists", "B2B lead lists", "Build one for your market")],
    cta=("Build your first list", "Free credits, no card. Start with 25 people and check the emails before you buy more."),
    signup_query="?google=1&source=list_page&intent=leads",
))
