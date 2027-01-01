// Next-use-case emails (owner, 1 Jan 2027): "adapte-toi à ce que la personne fait".
// Picks, for everyone active in the last 14 days, the next thing they can do with what they already use
// (SQL next_use_case_candidates), writes the copy for that play and captures one PostHog event per person,
// `next_use_case_due`. PostHog workflow "Next use case" turns the event into the email.
// workers/next-use-case/README.md.
//
// POST {mode:'dry'}  -> counts per play + 10 sample events (no email addresses)
// POST {mode:'run'}  -> captures the events and logs them in next_use_case_log (one play per person, ever;
//                       nothing from this series twice within 14 days)
// Auth: header x-run-token = next_use_case_config.run_token (the cron reads it in SQL).

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const POSTHOG_KEY = 'phc_HqgzMyWAMtzH7K5j9CLw0dijB0I9W1VjPkkyzg9KOFG'; // public project token (it is in every page)
const POSTHOG_HOST = 'https://us.i.posthog.com';
const SITE = 'https://linkfinderai.com';

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
const db = (path: string, init: RequestInit = {}) => fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init, headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, ...(init.headers ?? {}) },
});

export const LABELS: Record<string, string> = {
    lead_full_name_to_linkedin_url: 'name → LinkedIn profile',
    lead_full_name_to_email: 'name → email',
    email_to_linkedin_url: 'email → LinkedIn profile',
    linkedin_profile_to_email: 'LinkedIn profile → email',
    linkedin_profile_to_phone: 'LinkedIn profile → phone',
    linkedin_profile_to_linkedin_info: 'LinkedIn profile → full profile',
    linkedin_profile_to_profile_email: 'LinkedIn profile → profile + email',
    company_name_to_website: 'company → website',
    company_name_to_email: 'company → email',
    company_name_to_phone: 'company → phone',
    company_name_to_linkedin_url: 'company → LinkedIn page',
    company_domain_to_employees: 'company → employees',
    linkedin_company_to_linkedin_info: 'LinkedIn company → company data',
};

export function copy(row: any) {
    const label = LABELS[row.detail] || 'lookup';
    const pair = String(row.detail || '').replace('_to_', '__');
    const hi = row.first_name ? `Hi ${String(row.first_name).split(' ')[0]},` : 'Hi,';
    const u = (path: string) => SITE + path + (path.includes('?') ? '&' : '?') + 'utm_source=lifecycle&utm_campaign=next_use_case_' + row.play;
    switch (row.play) {
        case 'li_list': return {
            subject: `Your ${label} lookups, a whole list at once`,
            body_1: `${hi} you've been running ${label} lookups one at a time (${row.uses} in the last 30 days). If the rest are in a spreadsheet, drop the CSV: LinkFinder runs the whole column and gives your file back with the results added on the right.`,
            button_text: 'Run a list', button_url: u(`/app?action=bulk&pair=${pair}`),
            body_2: 'Same price per row as a single lookup, and a row with nothing found costs less. Rather stay in Google Sheets? The LinkFinder add-on does the same inside your sheet.',
        };
        case 'li_api': return {
            subject: 'Your lists, without uploading them',
            body_1: `${hi} you've run lists in LinkFinder. If the same lookup comes back every week, let it run where the data already lives: the Google Sheets add-on fills the column in your sheet, and the API (or the MCP server for Claude and other AI tools) runs it from your code, Zapier, Make or n8n.`,
            button_text: 'Open API & MCP', button_url: u('/app?action=api&from=next_use_case'),
            body_2: 'Same credits as in the app. The API page in your account has your key and a test call you can run in one click.',
        };
        case 'ig_export': return {
            subject: 'Instagram: whole audiences, not one account at a time',
            body_1: `${hi} you've looked up Instagram accounts one by one. InstaFinder can also export whole audiences: the followers of any public account, the people who liked or commented on a post, or every account posting under a hashtag.`,
            button_text: 'Export followers', button_url: u('/insta-exports?tool=followers'),
            body_2: 'Followers are 0.5 credit each, 25 to 5,000 per export, with the same credits as LinkFinder. Then add emails to the exported list in one go.',
        };
        case 'ig_emails': return {
            subject: 'Emails for the Instagram accounts you exported',
            body_1: `${hi} you exported Instagram accounts. The next step is reaching them: run the export through the Instagram email finder and get the public emails and phone numbers of those accounts.`,
            button_text: 'Find the emails', button_url: u('/insta-finder?tool=email'),
            body_2: 'Upload the export CSV and pick its username column.',
        };
        case 'leads_salesnav': return {
            subject: 'Export Leads now takes Sales Navigator links',
            body_1: `${hi} you built a lead list in Export Leads. If you use Sales Navigator, paste a lead search link instead: every filter you set is kept, and each lead comes back with a work email. 25 to 1,000 leads per run, no LinkedIn login.`,
            button_text: 'Paste a Sales Navigator link', button_url: u('/lead-search?src=sn'),
            body_2: '20 credits per lead with an email, 17 without, and the unused credits come back when the run ends.',
        };
        case 'leads_enrich': return {
            subject: 'Add phone numbers to your lead list',
            body_1: `${hi} your Export Leads list has names, companies and emails. To call them too, drop the CSV in Enrich Data with LinkedIn profile → phone: the mobile numbers are added next to each lead.`,
            button_text: 'Add phone numbers', button_url: u('/app?action=bulk&pair=linkedin_profile__phone'),
            body_2: 'Your file comes back with every original column kept. Try it on 20 leads first to see the find rate for your market.',
        };
    }
    return null;
}

async function capture(events: any[]) {
    for (let i = 0; i < events.length; i += 100) {
        const r = await fetch(`${POSTHOG_HOST}/batch/`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ api_key: POSTHOG_KEY, batch: events.slice(i, i + 100).map((e) => ({ event: 'next_use_case_due', distinct_id: e.token, properties: e.props, timestamp: new Date().toISOString() })) }),
        });
        if (!r.ok) throw new Error('posthog ' + r.status);
    }
}

Deno.serve(async (req) => {
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
    // The caller sends the run token kept in next_use_case_config (RLS on, no policy: only the service role
    // and SQL can read it; the cron reads it in SQL). Never in git or in chat.
    const auth = req.headers.get('x-run-token') || '';
    const cfg: any[] = await (await db('next_use_case_config?key=eq.run_token&select=value')).json().catch(() => []);
    if (!auth || !cfg[0] || auth !== cfg[0].value) return json({ error: 'forbidden' }, 403);
    const body = await req.json().catch(() => ({}));
    const r = await db('rpc/next_use_case_candidates', { method: 'POST', body: '{}' });
    if (!r.ok) return json({ error: 'rpc ' + r.status }, 500);
    const rows: any[] = await r.json();
    const events = rows.map((row) => { const c = copy(row); return c && { token: row.token, play: row.play, detail: row.detail,
        props: { ...c, play: row.play, lookup: row.detail, uses: row.uses, is_subscriber: row.is_subscriber, $set: { email: row.email } } }; }).filter(Boolean) as any[];
    const counts: Record<string, number> = {};
    for (const e of events) counts[e.play] = (counts[e.play] || 0) + 1;
    if (body.mode !== 'run') {
        return json({ mode: 'dry', total: events.length, counts, sample: events.slice(0, 10).map((e) => { const { $set, ...p } = e.props; return p; }) });
    }
    await capture(events);
    if (events.length) await db('next_use_case_log', { method: 'POST', body: JSON.stringify(events.map((e) => ({ token: e.token, play: e.play, detail: e.detail }))) });
    return json({ mode: 'run', total: events.length, counts });
});
