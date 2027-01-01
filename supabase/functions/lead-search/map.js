// Turns one harvestapi/linkedin-profile-search item into the row the app shows
// and exports. Plain JavaScript so tests/lead-search.test.mjs imports this file.

export const CREDITS_WITH_EMAIL = 15;   // same as linkedin_profile_to_profile_email
// 30 Dec 2026 (owner rule: >= 70% margin on a Professional credit, docs/insta-pricing.md): a lead costs ~$0.014
// whether or not the email search finds one, so a lead without email is 10, not 5.
export const CREDITS_PROFILE_ONLY = 10; // a lead whose email we did not find
export const MAX_ITEMS = 500; // was 100; Export Leads offers 25 / 100 / 500 (30 Dec 2026)

const s = (v) => (v == null ? '' : String(v).trim());

export function pickEmails(emails) {
    const list = Array.isArray(emails) ? emails.filter((e) => e && e.email) : [];
    const valid = list.filter((e) => e.status === 'valid');
    const work = valid.find((e) => !e.free && !e.catchAllDomain)
        || valid.find((e) => !e.free)
        || list.find((e) => !e.free && e.status === 'risky');
    const personal = valid.find((e) => e.free);
    return {
        email: work ? s(work.email) : '',
        email_status: work ? (work.status === 'valid' && !work.catchAllDomain ? 'valid' : 'risky') : '',
        personal_email: personal ? s(personal.email) : '',
    };
}

function fmtDuration(x) {
    return s(x && (x.duration || ''));
}

export function mapLead(it) {
    if (!it || typeof it !== 'object') return null;
    const cur = Array.isArray(it.currentPosition) && it.currentPosition[0] ? it.currentPosition[0] : {};
    const exp = Array.isArray(it.experience) ? it.experience : [];
    const edu = Array.isArray(it.education) ? it.education : [];
    const first = s(it.firstName), last = s(it.lastName);
    const linkedin = s(it.linkedinUrl);
    if (!linkedin && !first && !last) return null;
    const company = cur.company || {};
    const site = Array.isArray(it.companyWebsites) && it.companyWebsites[0]
        ? s(it.companyWebsites[0].domain || it.companyWebsites[0].url)
        : s(company.website);
    const e = pickEmails(it.emails);
    return {
        full_name: [first, last].filter(Boolean).join(' '),
        first_name: first,
        last_name: last,
        headline: s(it.headline).replace(/\s+/g, ' '),
        job_title: s(cur.position || (exp[0] && exp[0].position)),
        company: s(cur.companyName || (exp[0] && exp[0].companyName)),
        company_linkedin: s(cur.companyLinkedinUrl),
        company_website: site,
        location: s(it.location && (it.location.linkedinText || (it.location.parsed && it.location.parsed.text))),
        linkedin_url: linkedin,
        photo: s(it.photo || (it.profilePicture && it.profilePicture.url)),
        email: e.email,
        email_status: e.email_status,
        personal_email: e.personal_email,
        open_to_work: !!it.openToWork,
        experience: exp.slice(0, 3).map((x) => [s(x.position), s(x.companyName)].filter(Boolean).join(' @ ')
            + (fmtDuration(x) ? ` (${fmtDuration(x)})` : '')).filter(Boolean).join(' | '),
        education: edu.slice(0, 2).map((x) => [s(x.schoolName), s(x.degree)].filter(Boolean).join(', ')).filter(Boolean).join(' | '),
        skills: (Array.isArray(it.topSkills) ? it.topSkills.join(', ') : s(it.topSkills)).slice(0, 300),
        // Structured copies for pages that draw the profile (free list page).
        exp_list: exp.slice(0, 6).map((x) => ({
            title: s(x.position), company: s(x.companyName),
            start: s(x.startDate && x.startDate.text), end: s(x.endDate && x.endDate.text),
        })),
        edu_list: edu.slice(0, 4).map((x) => ({
            school: s(x.schoolName), degree: s(x.degree), field: s(x.fieldOfStudy),
            start: s(x.startDate && x.startDate.text), end: s(x.endDate && x.endDate.text),
        })),
    };
}

export function hasEmail(row) {
    return !!(row && (row.email || row.personal_email));
}

export function priceFor(rows) {
    return rows.reduce((a, r) => a + (hasEmail(r) ? CREDITS_WITH_EMAIL : CREDITS_PROFILE_ONLY), 0);
}

const SENIORITY = new Set(['100', '110', '120', '130', '200', '210', '220', '300', '310', '320']);
const HEADCOUNT = new Set(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']);
const list = (v, max = 10) => (Array.isArray(v) ? v : s(v).split(/[,;\n]/))
    .map((x) => s(x)).filter(Boolean).slice(0, max).map((x) => x.slice(0, 120));

// Criteria from the page -> the actor's input. Returns {error} on bad input.
export function buildInput(c, withEmails = true, max = MAX_ITEMS) {
    const query = s(c && c.query).slice(0, 200);
    const titles = list(c && c.titles);
    const locations = list(c && c.locations, 5);
    if (!query && !titles.length) return { error: 'Enter a search or at least one job title.' };
    const n = Math.max(1, Math.min(max, Math.floor(Number(c && c.maxItems) || 25)));
    const input = { profileScraperMode: withEmails ? 'Full + email search' : 'Full', maxItems: n };
    if (query) input.searchQuery = query;
    if (titles.length) input.currentJobTitles = titles;
    if (locations.length) input.locations = locations;
    const sen = list(c && c.seniority).filter((x) => SENIORITY.has(x));
    if (sen.length) input.seniorityLevelIds = sen;
    const hc = list(c && c.headcount).filter((x) => HEADCOUNT.has(x));
    if (hc.length) input.companyHeadcount = hc;
    const companies = list(c && c.companies).filter((x) => /linkedin\.com\/company\//i.test(x));
    if (companies.length) input.currentCompanies = companies;
    return { input, n };
}

// Three kinds of search (10 Nov 2026, docs/lead-search.md):
//   leads   - /lead-search page: full profile + email, 15 / 10 credits a lead
//   urls    - app input "no URLs? search LinkedIn": full profile, no email,
//             6 credits per profile found; the app then runs its usual lookup
//   preview - /liste-gratuite "pas de liste ?": anonymous, free, max 50,
//             full profile, no email (the page finds the emails itself)
export const SN_WITH_EMAIL = 20, SN_NO_EMAIL = 17, SN_PROFILE_ONLY = 10;
export const KINDS = {
    leads: { withEmails: true, reservePer: CREDITS_WITH_EMAIL, max: MAX_ITEMS },
    urls: { withEmails: false, reservePer: 6, max: 200 },   // Full profile ~$0.008: 6 credits = 73% margin on Pro
    // Sales Navigator search URL -> leads WITH emails (owner, 30 Dec 2026: "emails found directly").
    // Step 1 pratikdani (~$0.013) + step 2 harvestapi profile + email ($0.01) = ~$0.023 a lead:
    // 20 credits with an email / 17 without = 75% / 73% margin on Pro, 87% / 86% on Starter.
    // If the email step cannot run, leads are billed 10 (step 1 only, 70% on Pro).
    salesnav: { withEmails: true, reservePer: SN_WITH_EMAIL, max: 1000, direct: true },
    preview: { withEmails: false, reservePer: 0, max: 50 },
    // 1 Jan 2027: the Sales Navigator tool pages show a few real profiles before signup.
    // Anonymous, free, step 1 only (no emails), 10 profiles, ~$0.13 a run; capped per IP and per day (below).
    snpreview: { withEmails: false, reservePer: 0, max: 10, direct: true },
};
// Owner, 1 Jan 2027: tool-page previews cost at most ~$2 a day in all.
// 10 Sales Navigator previews (~$0.13 each) + 5 sentence / LinkedIn-link previews (~$0.15 each), 1 per visitor a day.
export const SNPREVIEW_PER_DAY = 10;
export const TOOLPAGE_PREVIEW_PER_DAY = 5;
export const TOOLPAGE_PREVIEW_PER_IP = 1;
export function buildSalesNavPreview(c) {
    const url = s(c && c.url);
    if (!SN_URL.test(url)) return { error: 'Paste a Sales Navigator people search link: it starts with https://www.linkedin.com/sales/search/people' };
    return { input: { searchUrls: [url], maxResults: 10 }, n: 10, url };
}
export function chargeFor(kind, rows, opts = {}) {
    if (kind === 'urls') return rows.length * KINDS.urls.reservePer;
    if (kind === 'salesnav') return opts.noEmail ? rows.length * SN_PROFILE_ONLY
        : rows.reduce((a, r) => a + (hasEmail(r) ? SN_WITH_EMAIL : SN_NO_EMAIL), 0);
    if (kind === 'preview' || kind === 'snpreview') return 0;
    return priceFor(rows);
}

// What Apify may bill for one run, used as its spending cap.
export function maxUsdFor(n) {
    return Math.min(10, Math.round((0.1 * Math.ceil(n / 25) + 0.011 * n + 0.1) * 100) / 100);
}


// ---- Sales Navigator export (30 Dec 2026) ----
export const SALESNAV_ACTOR = 'pratikdani~sales-navigator-search-scraper-no-cookies';
const SN_URL = /^https?:\/\/(www\.)?linkedin\.com\/sales\/search\/people\b/i;

export function buildSalesNav(c, max = 1000) {
    const url = s(c && c.url);
    if (!SN_URL.test(url)) return { error: 'Paste a Sales Navigator people search link: it starts with https://www.linkedin.com/sales/search/people' };
    const n = Math.max(25, Math.min(max, Math.floor(Number(c && c.maxItems) || 100)));
    return { input: { searchUrls: [url], maxResults: n }, n, url };
}

export function mapSalesNav(it) {
    if (!it || typeof it !== 'object') return null;
    const cur = it.current_position || {};
    const co = cur.company_urn_resolution_result || {};
    const first = s(it.first_name), last = s(it.last_name);
    const url = s(it.navigation_url);
    if (!url && !first && !last) return null;
    const ty = cur.tenure_at_position || {};
    return {
        full_name: s(it.full_name) || [first, last].filter(Boolean).join(' '),
        first_name: first,
        last_name: last,
        job_title: s(cur.title),
        company: s(cur.company_name || co.name),
        company_industry: s(co.industry),
        company_location: s(co.location),
        location: s(it.geo_region),
        linkedin_url: url,
        headline: s(it.summary).replace(/\s+/g, ' ').slice(0, 300),
        time_in_role: [ty.num_years ? `${ty.num_years} yr` : '', ty.num_months ? `${ty.num_months} mo` : ''].filter(Boolean).join(' '),
        open_profile: !!it.open_link,
        email: '', email_status: '', personal_email: '',
    };
}

export function maxUsdSalesNav(n) {
    return Math.min(20, Math.round((0.02 * n + 0.05) * 100) / 100);
}

// Step 2 of a Sales Navigator export: the same email engine as the LinkedIn search mode
// (81% of 104 search leads had an email, 30 Dec 2026). It also turns the Sales Navigator
// ID link (/in/ACwAA…) into the clean profile link.
export const EMAIL_ACTOR = 'harvestapi~linkedin-profile-scraper';
export function buildEmailInput(urls) {
    return { profileScraperMode: 'Profile details + email search ($10 per 1k)', urls: urls.slice(0, 1000) };
}
export function maxUsdEmails(n) {
    return Math.min(15, Math.round((0.012 * n + 0.05) * 100) / 100);
}
export function mergeEmails(leads, items) {
    const by = new Map();
    for (const it of Array.isArray(items) ? items : []) {
        const q = it && it.originalQuery && it.originalQuery.url;
        if (q) by.set(s(q), it);
    }
    return leads.map((l) => {
        const it = by.get(l.linkedin_url);
        if (!it) return l;
        const e = pickEmails(it.emails);
        const site = Array.isArray(it.companyWebsites) && it.companyWebsites[0]
            ? s(it.companyWebsites[0].domain || it.companyWebsites[0].url) : '';
        return {
            ...l,
            linkedin_id_url: l.linkedin_url,
            linkedin_url: s(it.linkedinUrl) || l.linkedin_url,
            headline: s(it.headline).replace(/\s+/g, ' ') || l.headline,
            company_website: site || l.company_website || '',
            email: e.email, email_status: e.email_status, personal_email: e.personal_email,
        };
    });
}

// ---- One box (owner, 30 Dec 2026): a link or plain words ----
// A regular LinkedIn people search link -> the words and title it carries.
export function parseLinkedInSearchUrl(raw) {
    let u;
    try { u = new URL(s(raw)); } catch { return null; }
    if (!/(^|\.)linkedin\.com$/i.test(u.hostname) || !/^\/search\/results\/people/i.test(u.pathname)) return null;
    const q = (k) => s(u.searchParams.get(k)).replace(/^"|"$/g, '');
    const c = { query: q('keywords'), titles: q('titleFreeText') };
    if (!c.query && !c.titles) return null;
    return c;
}

export function classifyInput(text) {
    const t = s(text);
    if (/^https?:\/\/(www\.)?linkedin\.com\/sales\/search\/people/i.test(t)) return { kind: 'salesnav', url: t };
    if (/^https?:\/\//i.test(t)) {
        const c = parseLinkedInSearchUrl(t);
        return c ? { kind: 'leads', criteria: c } : { error: 'Paste a Sales Navigator or LinkedIn people search link, or describe the people you want in words.' };
    }
    if (t.length < 3) return { error: 'Describe the people you want, for example: Heads of Sales at SaaS companies in France.' };
    return { kind: 'ai', prompt: t.slice(0, 500) };
}

export const AI_SYSTEM = `You turn a request for B2B leads into LinkedIn people-search filters. Answer JSON only:
{"query": string, "titles": string[], "locations": string[], "seniority": string[], "headcount": string[], "summary": string}
- titles: current job titles in English, the usual LinkedIn wording and close variants (max 6).
- locations: cities, regions or countries in English as LinkedIn writes them (max 5). Empty if none given.
- query: every word in it must appear on the profile, so it narrows a lot. Use at most ONE short word for an industry,
  skill or tool the request insists on (e.g. "SaaS", "Salesforce"); never generic words like startup, company, B2B. "" if unsure.
- seniority ids: 110 Entry, 120 Senior, 210 Manager, 220 Director, 300 VP, 310 CXO, 320 Owner/Partner. Only when the request
  names a level and NO job title (e.g. "directors in fintech"); empty whenever titles are given.
- Fewer filters find more people: prefer titles + location, add the rest only when the request is explicit.
- headcount letters: B 1-10, C 11-50, D 51-200, E 201-500, F 501-1000, G 1001-5000, H 5001-10000, I 10000+. Only if asked.
- summary: one short line in the request's language saying who you will search for.`;

export function criteriaFromAi(o) {
    const arr = (v, max) => (Array.isArray(v) ? v : []).map((x) => s(x)).filter(Boolean).slice(0, max);
    return {
        query: s(o && o.query).slice(0, 200),
        titles: arr(o && o.titles, 6),
        locations: arr(o && o.locations, 5),
        seniority: arr(o && o.seniority, 7).filter((x) => SENIORITY.has(x)),
        headcount: arr(o && o.headcount, 9).filter((x) => HEADCOUNT.has(x)),
        summary: s(o && o.summary).slice(0, 200),
    };
}
