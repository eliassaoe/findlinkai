import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mapLead, pickEmails, priceFor, buildInput, maxUsdFor, CREDITS_WITH_EMAIL, CREDITS_PROFILE_ONLY }
    from '../supabase/functions/lead-search/map.js';

// Lead search (10 Nov 2026), docs/lead-search.md. Synthetic rows only: this
// repo is public, so no real person's data goes in a fixture.

const item = (over = {}) => ({
    firstName: 'Ada', lastName: 'Example', headline: 'Java developer',
    linkedinUrl: 'https://www.linkedin.com/in/ada-example',
    location: { linkedinText: 'Paris, Île-de-France, France' },
    currentPosition: [{ position: 'Senior Java Developer', companyName: 'Acme', companyLinkedinUrl: 'https://www.linkedin.com/company/acme/' }],
    experience: [{ position: 'Senior Java Developer', companyName: 'Acme', duration: '2 yrs' }, { position: 'Developer', companyName: 'Beta' }],
    education: [{ schoolName: 'EPITA', degree: 'MSc' }],
    companyWebsites: [{ domain: 'acme.example' }],
    emails: [],
    ...over,
});

test('picks a valid work email first, keeps a personal one apart', () => {
    const e = pickEmails([
        { email: 'ada@gmail.example', status: 'valid', free: true },
        { email: 'ada@acme.example', status: 'valid', free: false, catchAllDomain: false },
    ]);
    assert.equal(e.email, 'ada@acme.example');
    assert.equal(e.email_status, 'valid');
    assert.equal(e.personal_email, 'ada@gmail.example');
});

test('a catch-all or risky work email is kept but marked risky', () => {
    assert.equal(pickEmails([{ email: 'a@acme.example', status: 'valid', free: false, catchAllDomain: true }]).email_status, 'risky');
    assert.equal(pickEmails([{ email: 'a@acme.example', status: 'risky', free: false }]).email_status, 'risky');
    assert.equal(pickEmails([{ email: 'a@acme.example', status: 'invalid', free: false }]).email, '');
});

test('maps a profile to the exported row', () => {
    const r = mapLead(item());
    assert.equal(r.full_name, 'Ada Example');
    assert.equal(r.job_title, 'Senior Java Developer');
    assert.equal(r.company, 'Acme');
    assert.equal(r.company_website, 'acme.example');
    assert.match(r.experience, /Senior Java Developer @ Acme \(2 yrs\) \| Developer @ Beta/);
    assert.equal(r.education, 'EPITA, MSc');
    assert.equal(mapLead({}), null);
});

test('billing: 15 per lead with an email, 10 without (70% margin rule)', () => {
    const withMail = mapLead(item({ emails: [{ email: 'ada@acme.example', status: 'valid', free: false }] }));
    const without = mapLead(item());
    assert.equal(priceFor([withMail, without]), CREDITS_WITH_EMAIL + CREDITS_PROFILE_ONLY);
    assert.equal(CREDITS_WITH_EMAIL, 15);
    assert.equal(CREDITS_PROFILE_ONLY, 10);
});

test('criteria: needs words or a title, caps the count at 500, drops unknown filters', () => {
    assert.ok(buildInput({}).error);
    const { input, n } = buildInput({ query: 'java', locations: 'Paris, Lyon', maxItems: 5000, seniority: ['120', 'x'], headcount: ['C', 'Z'] });
    assert.equal(n, 500);
    assert.deepEqual(input.locations, ['Paris', 'Lyon']);
    assert.deepEqual(input.seniorityLevelIds, ['120']);
    assert.deepEqual(input.companyHeadcount, ['C']);
    assert.equal(input.profileScraperMode, 'Full + email search');
    assert.ok(maxUsdFor(100) <= 2);
});

test('the proxy secret and URL are not in the repo', () => {
    const fn = readFileSync(new URL('../supabase/functions/lead-search/index.ts', import.meta.url), 'utf8');
    assert.match(fn, /lead_finder_config/);
    assert.doesNotMatch(fn, /webhook\/lf-lead-search-/);
});

test('no Lead Search tab in the app (owner, 10 Nov: an enrichment input first); the page bills what the server bills', () => {
    const app = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
    assert.doesNotMatch(app, /data-page="leadSearch"/);
    const page = readFileSync(new URL('../lead-search.html', import.meta.url), 'utf8');
    assert.match(page, /PER_EMAIL = 15, PER_PROFILE = 10/);
    assert.match(page, /Export Leads/);
    assert.match(page, /noindex/);
});

test('search kinds: urls bills 6 per profile, preview is free and capped at 50, leads 15/10', async () => {
    const { KINDS, chargeFor } = await import('../supabase/functions/lead-search/map.js');
    const rows = [mapLead(item()), mapLead(item({ linkedinUrl: 'https://www.linkedin.com/in/b' }))];
    assert.equal(chargeFor('urls', rows), 12);
    assert.equal(chargeFor('preview', rows), 0);
    assert.equal(chargeFor('leads', rows), 20);
    assert.equal(KINDS.preview.max, 50);
    assert.equal(KINDS.urls.withEmails, false);
    assert.equal(buildInput({ query: 'x', maxItems: 500 }, false, KINDS.preview.max).n, 50);
    assert.ok(Array.isArray(mapLead(item()).exp_list));
});

test('free list page offers "pas de liste ?" and reuses the found profile', () => {
    const lp = readFileSync(new URL('../liste-gratuite.html', import.meta.url), 'utf8');
    assert.match(lp, /id="tryQuery"/);
    assert.match(lp, /action: 'preview'/);
    assert.match(lp, /if \(it\.pre\) \{ st\.pr = it\.pre;/);
});

test('app: LinkedIn search fills the list for LinkedIn profile lookups', () => {
    const app = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
    assert.match(app, /id="lfLiSearch"/);
    assert.match(app, /currentInputType === 'linkedin_profile' \? '' : 'none'/);
    assert.match(app, /kind: 'urls'/);
    assert.match(app, /parseCSV\(csv\)/);
});

test('Sales Navigator export: link check, mapping, emails found in the same export', async () => {
    const { KINDS, chargeFor, buildSalesNav, mapSalesNav, mergeEmails, buildEmailInput, maxUsdSalesNav } = await import('../supabase/functions/lead-search/map.js');
    assert.ok(buildSalesNav({ url: 'https://www.linkedin.com/search/results/people/?keywords=cto' }).error);
    const b = buildSalesNav({ url: 'https://www.linkedin.com/sales/search/people?query=(x)', maxItems: 5000 });
    assert.equal(b.n, 1000);
    assert.deepEqual(b.input.searchUrls, ['https://www.linkedin.com/sales/search/people?query=(x)']);
    const id = 'https://www.linkedin.com/in/ACwAAA1';
    const row = mapSalesNav({ first_name: 'Ada', last_name: 'Doe', full_name: 'Ada Doe', navigation_url: id,
        geo_region: 'Paris', current_position: { title: 'CTO', company_name: 'Acme', tenure_at_position: { num_years: 2 } } });
    assert.equal(row.job_title, 'CTO');
    assert.equal(row.time_in_role, '2 yr');
    // Step 2: the email engine answers with the ID link as originalQuery and the clean link.
    assert.equal(buildEmailInput([id]).profileScraperMode, 'Profile details + email search ($10 per 1k)');
    const [m] = mergeEmails([row], [{ originalQuery: { url: id }, linkedinUrl: 'https://www.linkedin.com/in/ada-doe',
        emails: [{ email: 'ada@acme.example', status: 'valid', free: false }], companyWebsites: [{ domain: 'acme.example' }] }]);
    assert.equal(m.email, 'ada@acme.example');
    assert.equal(m.linkedin_url, 'https://www.linkedin.com/in/ada-doe');
    assert.equal(m.linkedin_id_url, id);
    assert.equal(m.company_website, 'acme.example');
    // 20 with an email, 17 without, 10 when the email step could not run.
    assert.equal(chargeFor('salesnav', [m, row]), 37);
    assert.equal(chargeFor('salesnav', [m, row], { noEmail: true }), 20);
    assert.equal(KINDS.salesnav.reservePer, 20);
    // Margin rule: ~$0.023 a lead vs 17 credits at Professional ($0.00495) >= 70%.
    assert.ok(1 - 0.023 / (17 * 99 / 20000) >= 0.7);
    assert.ok(maxUsdSalesNav(100) <= 2.05);
    const page = readFileSync(new URL('../lead-search.html', import.meta.url), 'utf8');
    assert.match(page, /SN_EMAIL = 20, SN_NO_EMAIL = 17/);
});

test('Export Leads one box: Sales Navigator link, LinkedIn search link, or words for the AI', async () => {
    const { classifyInput, parseLinkedInSearchUrl, criteriaFromAi, buildInput: bi } = await import('../supabase/functions/lead-search/map.js');
    assert.equal(classifyInput('https://www.linkedin.com/sales/search/people?query=(x)').kind, 'salesnav');
    const li = classifyInput('https://www.linkedin.com/search/results/people/?keywords=%22head%20of%20sales%22&titleFreeText=VP%20Sales');
    assert.equal(li.kind, 'leads');
    assert.equal(li.criteria.query, 'head of sales');
    assert.equal(li.criteria.titles, 'VP Sales');
    assert.ok(classifyInput('https://example.com/x').error);
    assert.equal(parseLinkedInSearchUrl('https://www.linkedin.com/feed/'), null);
    assert.equal(classifyInput('Heads of Sales at SaaS companies in France').kind, 'ai');
    // The AI's answer is cleaned before it reaches the scraper: unknown ids dropped.
    const c = criteriaFromAi({ titles: ['Head of Sales'], locations: ['France'], seniority: ['220', 'boss'], headcount: ['D', 'Q'], summary: 'Heads of Sales in France' });
    assert.deepEqual(c.seniority, ['220']);
    assert.deepEqual(c.headcount, ['D']);
    const { input } = bi({ ...c, maxItems: 25 });
    assert.deepEqual(input.currentJobTitles, ['Head of Sales']);
    assert.deepEqual(input.locations, ['France']);
});

test('Export Leads page: the app chrome, the 680px column, one box, no filter grid', () => {
    const page = readFileSync(new URL('../lead-search.html', import.meta.url), 'utf8');
    assert.match(page, /\.container\{max-width:680px/);
    assert.match(page, /nav-tab active"><i class="fas fa-file-export"><\/i> Export Leads/);
    assert.match(page, /id="creditsCount"/);
    assert.match(page, /<textarea class="fld" id="askAi"/);
    assert.match(page, /kind: 'auto'/);
    assert.doesNotMatch(page, /id="seniority"|id="headcount"|id="titles"/);
});

test('Export Leads: three source cards first, then one input; Enrich this list hands the CSV to the app', () => {
    const page = readFileSync(new URL('../lead-search.html', import.meta.url), 'utf8');
    for (const k of ['ai', 'li', 'sn']) assert.match(page, new RegExp(`data-src="${k}"`));
    assert.match(page, /Lead Finder AI/);
    assert.match(page, /id="step1"/);
    assert.match(page, /sessionStorage\.setItem\('lf_export_csv'/);
    assert.match(page, /action=enrich_export/);
    const app = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
    assert.match(app, /action==='enrich_export'/);
    assert.match(app, /quickStartBulk\('linkedin_profile', out\)/);
});
