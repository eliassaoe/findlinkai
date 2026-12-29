// Insta Finder AI list exports and the charged name -> Instagram lookup.
// docs/insta-finder.md. Same shape as supabase/functions/lead-search.
//
// Matches PhantomBuster's Instagram Phantoms (checked 29 Dec 2026): follower
// collector, following collector, post likers, post commenters, hashtag search
// export, profile URL finder. Profile scraper is the app's
// instagram_profile_to_instagram_info (linkfinderapp worker, 1 credit).
//
// Apify is called directly with the APIFY_TOKEN secret (already used by
// ab-isb-verify and campaign-clone). Credits: the maximum is reserved up front,
// each run is billed per person returned, the rest is given back on finish, and
// a failed start gives everything back.
//
// Actions (POST JSON, auth = the app token):
//   start  {token, kind, target, max} -> {id, reserved, credits_left}
//   status {token, id}                -> {status, items?, credits_charged?}
//   list   {token}                    -> {runs, credits}
//   name   {token, first_name, last_name, company?, location?} -> {instagram_url|null, credits_left}
//   contact {token, username, want: 'email'|'phone'} -> {email, emails, phone, ...} (3 credits when found)

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const APIFY = 'https://api.apify.com/v2';

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, authorization, apikey, x-client-info',
};
const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const db = (path: string, init: RequestInit = {}) =>
    fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, ...(init.headers ?? {}) },
    });

const apify = (path: string, init: RequestInit = {}) =>
    fetch(APIFY + path, { ...init, headers: { Authorization: `Bearer ${Deno.env.get('APIFY_TOKEN')}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) } });

// Credits per person returned, and the Apify actor behind each export.
// Apify cost per row (29 Dec 2026): followers $0.00085, likers $0.00155,
// comments $0.0026, hashtag $0.0026, search $0.0027.
export const KINDS: Record<string, { actor: string; per: number; min: number; max: number; label: string }> = {
    followers: { actor: 'scraping_solutions~instagram-scraper-followers-following-no-cookies', per: 0.5, min: 25, max: 5000, label: 'Followers of @' },
    following: { actor: 'scraping_solutions~instagram-scraper-followers-following-no-cookies', per: 0.5, min: 25, max: 5000, label: 'Accounts followed by @' },
    likers: { actor: 'datadoping~instagram-likes-scraper', per: 1, min: 10, max: 1000, label: 'Likers of ' },
    commenters: { actor: 'apify~instagram-comment-scraper', per: 1, min: 10, max: 2000, label: 'Commenters on ' },
    hashtag: { actor: 'apify~instagram-hashtag-scraper', per: 1, min: 10, max: 1000, label: 'Accounts posting #' },
    search: { actor: 'apify~instagram-search-scraper', per: 1, min: 5, max: 250, label: 'Accounts matching ' },
};
const NAME_COST = 1;
// Email or phone of an account: contact button, bio, Linktree-style pages and the
// linked website (memo23~instagram-email-phone-scraper, ~$0.002 per profile +
// $0.005 per contact). Charged only when the asked-for contact is found.
const CONTACT_COST = 3;
const CONTACT_ACTOR = 'memo23~instagram-email-phone-scraper';

function handleOf(v: string) {
    v = String(v || '').trim();
    const m = v.match(/instagram\.com\/(?!p\/|reel\/|stories\/|explore\/)([A-Za-z0-9._]{1,30})/i);
    if (m) return m[1].toLowerCase();
    v = v.replace(/^@/, '');
    return /^[A-Za-z0-9._]{1,30}$/.test(v) ? v.toLowerCase() : '';
}
function postOf(v: string) {
    const m = String(v || '').match(/instagram\.com\/(?:[A-Za-z0-9._]+\/)?(p|reel|tv)\/([A-Za-z0-9_-]{5,})/i);
    return m ? `https://www.instagram.com/${m[1].toLowerCase()}/${m[2]}/` : '';
}

export function buildInput(kind: string, target: string, n: number): { input: Record<string, unknown>; target: string } | { error: string } {
    if (kind === 'followers' || kind === 'following') {
        const h = handleOf(target);
        if (!h) return { error: 'Enter the Instagram username to export, like nike.' };
        return { target: h, input: { Account: [h], resultsLimit: n, dataToScrape: kind === 'followers' ? 'Followers' : 'Followings' } };
    }
    if (kind === 'likers' || kind === 'commenters') {
        const p = postOf(target);
        if (!p) return { error: 'Paste the link of an Instagram post or reel, like https://www.instagram.com/p/ABC123/.' };
        return { target: p, input: kind === 'likers' ? { posts: [p], max_count: n } : { directUrls: [p], resultsLimit: n } };
    }
    if (kind === 'hashtag') {
        const t = String(target || '').trim().replace(/^#/, '').toLowerCase();
        if (!/^[\p{L}\p{N}_]{1,60}$/u.test(t)) return { error: 'Enter one hashtag, without spaces, like veganrecipes.' };
        return { target: t, input: { hashtags: [t], resultsLimit: n, resultsType: 'posts' } };
    }
    if (kind === 'search') {
        const q = String(target || '').trim().replace(/[!?.,:;\-+=*&%$#@/\\~^|<>()[\]{}"'`]/g, ' ').replace(/\s+/g, ' ').trim();
        if (q.length < 2 || q.length > 60) return { error: 'Enter a keyword, like "yoga studio miami".' };
        return { target: q, input: { search: q, searchType: 'user', searchLimit: n } };
    }
    return { error: 'Unknown export.' };
}

// One row per person, whatever the actor's field names.
export function mapRow(kind: string, it: any) {
    if (!it || typeof it !== 'object') return null;
    const pick = (...ks: string[]) => { for (const k of ks) { const v = k.split('.').reduce((o: any, p) => (o == null ? o : o[p]), it); if (v != null && v !== '') return v; } return null; };
    let username: any, row: Record<string, unknown> = {};
    if (kind === 'commenters') {
        username = pick('ownerUsername', 'owner.username', 'username');
        row = { full_name: pick('owner.full_name', 'ownerFullName'), id: pick('owner.id', 'ownerId'), is_verified: pick('owner.is_verified'), comment: pick('text'), commented_at: pick('timestamp') };
    } else if (kind === 'hashtag') {
        username = pick('ownerUsername', 'owner.username');
        row = { full_name: pick('ownerFullName', 'owner.full_name'), id: pick('ownerId', 'owner.id'), post_url: pick('url'), post_likes: pick('likesCount'), posted_at: pick('timestamp') };
    } else if (kind === 'search') {
        username = pick('username');
        row = { full_name: pick('fullName', 'full_name'), id: pick('id'), is_verified: pick('verified', 'is_verified'), is_private: pick('private', 'is_private'),
            followers: pick('followersCount', 'follower_count'), bio: pick('biography'), website: pick('externalUrl'), category: pick('businessCategoryName'),
            email: pick('businessEmail', 'publicEmail', 'public_email'), phone: pick('businessPhoneNumber', 'contactPhoneNumber') };
    } else {
        username = pick('username', 'user.username', 'node.username');
        row = { full_name: pick('full_name', 'fullName', 'user.full_name'), id: pick('id', 'pk', 'user.pk', 'user.id'),
            is_verified: pick('is_verified', 'verified', 'user.is_verified'), is_private: pick('is_private', 'private', 'user.is_private') };
    }
    if (!username || typeof username !== 'string') return null;
    return { username: username.toLowerCase(), ...Object.fromEntries(Object.entries(row).filter(([, v]) => v != null)) };
}

async function addCredits(token: string, amount: number): Promise<number | null> {
    if (!amount) return null;
    const r = await db('rpc/increment_user_credits', { method: 'POST', body: JSON.stringify({ p_token: token, p_amount: amount }) });
    if (!r.ok) throw new Error('credits ' + r.status);
    return await r.json();
}
async function getUser(token: string) {
    if (!/^[A-Za-z0-9_-]{8,128}$/.test(token || '')) return null;
    const r = await db(`linkfinderai_users?token=eq.${encodeURIComponent(token)}&select=token,credits&limit=1`);
    const rows = await r.json();
    return rows && rows[0] ? rows[0] : null;
}
async function patchRun(id: string, patch: Record<string, unknown>, where = '') {
    const r = await db(`insta_finder_runs?id=eq.${id}${where}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }) });
    return r.ok ? await r.json() : [];
}
async function history(token: string, type: string, input: string, result: string, credits: number) {
    try {
        await db('enrichment_history', { method: 'POST', body: JSON.stringify({ user_id: token, type, source: 'app', input: input.slice(0, 1000), result: JSON.stringify({ result, status: 'success' }), credits_used: credits }) });
    } catch { /* best effort */ }
}
function pub(r: any) {
    return { id: r.id, kind: r.kind, target: r.input && r.input.target, status: r.status, max_items: r.max_items, items_count: r.items_count,
        credits_reserved: r.credits_reserved, credits_charged: r.credits_charged, created_at: r.created_at, error: r.error };
}

async function start(token: string, kind: string, target: string, max: number) {
    const K = KINDS[kind];
    if (!K) return json({ error: 'Unknown export.' }, 400);
    const user = await getUser(token);
    if (!user) return json({ error: 'Sign in again: your session was not recognised.' }, 401);
    const n = Math.max(K.min, Math.min(K.max, Math.floor(Number(max) || K.min)));
    const built = buildInput(kind, target, n);
    if ('error' in built) return json({ error: built.error }, 400);
    const reserve = Math.ceil(n * K.per);
    const credits = Number(user.credits) || 0;
    if (credits < reserve) return json({ error: 'insufficient_credits', credits, needed: reserve, max_affordable: Math.floor(credits / K.per) }, 402);
    const left = await addCredits(token, -reserve);
    if (left == null || left < 0) { await addCredits(token, reserve); return json({ error: 'insufficient_credits', credits, needed: reserve }, 402); }
    const ins = await db('insta_finder_runs', { method: 'POST', headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ user_token: token, kind, input: { target: built.target }, max_items: n, credits_reserved: reserve, status: 'starting' }) });
    const row = (await ins.json())[0];
    try {
        // Cap Apify spend at roughly 3x the list price of the rows asked for.
        const maxUsd = Math.max(0.5, Math.round(n * 0.008 * 100) / 100);
        const r = await apify(`/acts/${K.actor}/runs?maxItems=${n}&maxTotalChargeUsd=${maxUsd}`, { method: 'POST', body: JSON.stringify(built.input) });
        const d = (await r.json()).data;
        if (!r.ok || !d || !d.id) throw new Error('apify start ' + r.status);
        await patchRun(row.id, { status: 'running', apify_run_id: d.id, dataset_id: d.defaultDatasetId });
    } catch (e) {
        await addCredits(token, reserve);
        await patchRun(row.id, { status: 'failed', error: String(e).slice(0, 300), credits_charged: 0 });
        return json({ error: 'The export could not start. No credits were used.', id: row.id }, 502);
    }
    return json({ id: row.id, max_items: n, reserved: reserve, credits_left: left });
}

async function finalize(row: any, runStatus: string) {
    const claimed = await patchRun(row.id, { status: 'finalizing' }, '&status=eq.running');
    if (!claimed.length) return;
    const K = KINDS[row.kind];
    let items: any[] = [];
    try {
        const r = await apify(`/datasets/${row.dataset_id}/items?clean=true&limit=${row.max_items * 3 + 20}`);
        const arr = await r.json();
        const seen = new Set<string>();
        for (const it of Array.isArray(arr) ? arr : []) {
            const m = mapRow(row.kind, it);
            if (!m || seen.has(m.username)) continue;
            seen.add(m.username);
            items.push(m);
            if (items.length >= row.max_items) break;
        }
    } catch (e) {
        await addCredits(row.user_token, Number(row.credits_reserved));
        await patchRun(row.id, { status: 'failed', error: String(e).slice(0, 300), credits_charged: 0 });
        return;
    }
    const charged = Math.min(Math.ceil(items.length * K.per), Number(row.credits_reserved));
    const refund = Number(row.credits_reserved) - charged;
    if (refund > 0) await addCredits(row.user_token, refund);
    await patchRun(row.id, { status: items.length || runStatus === 'SUCCEEDED' ? 'done' : 'failed', items, items_count: items.length, credits_charged: charged,
        error: runStatus === 'SUCCEEDED' ? null : `provider run ${runStatus}` });
    await history(row.user_token, 'instagram_' + row.kind + '_export', String(row.input && row.input.target), `${items.length} accounts`, charged);
}

async function status(token: string, id: string) {
    if (!/^[0-9a-f-]{36}$/.test(id || '')) return json({ error: 'bad id' }, 400);
    let row = (await (await db(`insta_finder_runs?id=eq.${id}&user_token=eq.${encodeURIComponent(token)}&select=*`)).json())[0];
    if (!row) return json({ error: 'not found' }, 404);
    if (row.status === 'running') {
        try {
            const d = (await (await apify(`/actor-runs/${row.apify_run_id}`)).json()).data;
            const st = d && d.status;
            if (st && !['READY', 'RUNNING', 'TIMING-OUT', 'ABORTING'].includes(st)) {
                await finalize(row, st);
                row = (await (await db(`insta_finder_runs?id=eq.${id}&select=*`)).json())[0];
            } else {
                return json({ ...pub(row), status: 'running' });
            }
        } catch {
            return json({ ...pub(row), status: 'running' });
        }
    }
    if (row.status === 'finalizing') return json({ ...pub(row), status: 'running' });
    return json({ ...pub(row), items: row.status === 'done' ? row.items || [] : [] });
}

async function list(token: string) {
    const user = await getUser(token);
    if (!user) return json({ error: 'Sign in again.' }, 401);
    const open = await (await db(`insta_finder_runs?user_token=eq.${encodeURIComponent(token)}&status=eq.running&select=id&limit=3`)).json();
    for (const o of open || []) { try { await status(token, o.id); } catch { /* next time */ } }
    const r = await db(`insta_finder_runs?user_token=eq.${encodeURIComponent(token)}&select=id,kind,input,status,max_items,items_count,credits_charged,credits_reserved,created_at,error&order=created_at.desc&limit=20`);
    return json({ runs: (await r.json()).map(pub), credits: Number(user.credits) || 0 });
}

// Name (+ company, city) -> Instagram URL. Same n8n branch as the free tool
// (instagram_profile_finder), reached server-side so it is charged: 1 credit
// when an account is found, nothing on a miss.
async function nameLookup(token: string, b: any) {
    const user = await getUser(token);
    if (!user) return json({ error: 'Sign in again: your session was not recognised.' }, 401);
    const first = String(b.first_name || '').trim().slice(0, 60), last = String(b.last_name || '').trim().slice(0, 60);
    if (!first && !last) return json({ error: 'Enter at least a first or last name.' }, 400);
    if ((Number(user.credits) || 0) < NAME_COST) return json({ error: 'insufficient_credits', credits: Number(user.credits) || 0, needed: NAME_COST }, 402);
    const cfg = Object.fromEntries(((await (await db('insta_finder_config?select=key,value')).json()) || []).map((x: any) => [x.key, x.value]));
    if (!cfg.name_webhook_url) return json({ error: 'Not configured.' }, 500);
    const r = await fetch(cfg.name_webhook_url, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'instagram_profile_finder', first_name: first, last_name: last, company: String(b.company || '').slice(0, 100), location: String(b.location || '').slice(0, 100), title: '' }) });
    let d: any = null; try { d = await r.json(); } catch { /* empty */ }
    const url = d && (d.instagram_url || d.url || d.instagramProfileUrl);
    const h = handleOf(url || '');
    if (!h) return json({ instagram_url: null, credits_left: Number(user.credits) || 0 });
    const left = await addCredits(token, -NAME_COST);
    await history(token, 'lead_full_name_to_instagram_url', `${first} ${last} ${b.company || ''}`.trim(), `https://www.instagram.com/${h}/`, NAME_COST);
    return json({ instagram_url: `https://www.instagram.com/${h}/`, credits_left: left });
}

async function contactOf(h: string) {
    const cached = (await (await db(`insta_contact_cache?username=eq.${encodeURIComponent(h)}&fetched_at=gte.${new Date(Date.now() - 30 * 864e5).toISOString()}&select=data`)).json())[0];
    if (cached) return cached.data;
    const r = await apify(`/acts/${CONTACT_ACTOR}/run-sync-get-dataset-items?timeout=100&maxTotalChargeUsd=0.08`, {
        method: 'POST', body: JSON.stringify({ usernames: [h], scrapeLinkInBio: true, maxChildLinks: 3, includeThirdPartyContacts: false }) });
    if (!r.ok) throw new Error('contact provider ' + r.status);
    const it = ((await r.json()) || [])[0] || {};
    const emails = [...new Set([].concat(it.igPublicEmail || [], it.email || [], it.emails || []).filter(Boolean).map((e: string) => String(e).toLowerCase()))];
    const phones = [...new Set([].concat(it.igPublicPhone || [], it.phone || [], it.phones || []).filter(Boolean).map(String))];
    const data = { username: h, found: !!it.username, emails, email: emails[0] || null, email_source: it.emailSource || (it.igPublicEmail ? 'contact_button' : emails.length ? 'bio_or_website' : null),
        phones, phone: phones[0] || null, full_name: it.displayName || null, followers: it.followersCount ?? null, category: it.category || null, city: it.city || null,
        website: it.externalUrl || null, is_business: it.isBusiness ?? null };
    await db('insta_contact_cache', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ username: h, data, fetched_at: new Date().toISOString() }) });
    return data;
}

async function contact(token: string, b: any) {
    const user = await getUser(token);
    if (!user) return json({ error: 'Sign in again: your session was not recognised.' }, 401);
    const h = handleOf(String(b.username || ''));
    if (!h) return json({ error: 'Enter an Instagram username or profile URL.' }, 400);
    const want = b.want === 'phone' ? 'phone' : 'email';
    if ((Number(user.credits) || 0) < CONTACT_COST) return json({ error: 'insufficient_credits', credits: Number(user.credits) || 0, needed: CONTACT_COST }, 402);
    const d = await contactOf(h);
    const hit = want === 'phone' ? !!d.phone : !!d.email;
    let left = Number(user.credits) || 0;
    if (hit) {
        left = (await addCredits(token, -CONTACT_COST)) ?? left;
        await history(token, 'instagram_profile_to_' + want, '@' + h, String(want === 'phone' ? d.phone : d.email), CONTACT_COST);
    }
    return json({ ...d, charged: hit ? CONTACT_COST : 0, credits_left: left });
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
    let body: any = {};
    try { body = await req.json(); } catch { return json({ error: 'bad json' }, 400); }
    const token = String(body.token || '');
    try {
        if (body.action === 'start') return await start(token, String(body.kind || ''), String(body.target || ''), Number(body.max));
        if (body.action === 'status') return await status(token, String(body.id || ''));
        if (body.action === 'list') return await list(token);
        if (body.action === 'name') return await nameLookup(token, body);
        if (body.action === 'contact') return await contact(token, body);
        return json({ error: 'unknown action' }, 400);
    } catch (e) {
        return json({ error: 'Something went wrong. Try again in a minute.', detail: String(e).slice(0, 200) }, 500);
    }
});
