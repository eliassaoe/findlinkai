// InstaFinder AI list exports and the charged name -> Instagram lookup.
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
//   start  {token, kind, target, max, opts?} -> {id, reserved, credits_left}
//   preview {token, kind, target, max, opts?} -> same, free, first 3-5 rows (capped per day), plus `full` = the
//          credits the whole export needs, for the "Unlock all" button
//   status {token, id}                -> {status, items?, credits_charged?}
//   list   {token}                    -> {runs, credits}
//   name   {token, first_name, last_name, company?, location?} -> {instagram_url|null, credits_left}
//   contact {token, username, want: 'email'|'phone'} -> {email, emails, phone, ...} (7 credits when found)
//   phone  {token, phone} -> {instagram_url|null, website, method, credits_left} (10 credits when found)
//
// Public API (30 Dec 2026, docs: api-documentation.html#instagram): a body with
// `type` + `input_data` and `Authorization: Bearer <API key>` (the key shown in
// the app, apiKeyToToken below). Reached through api.linkfinderai.com (the API
// worker forwards INSTA_API_TYPES here) or this URL directly. Same prices.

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
// `usd` = worst-case Apify cost per row fetched, used for the run's spending cap.
export const KINDS: Record<string, { actor: string; per: number; min: number; max: number; label: string; usd?: number }> = {
    followers: { actor: 'scraping_solutions~instagram-scraper-followers-following-no-cookies', per: 0.5, min: 25, max: 5000, label: 'Followers of @' },
    following: { actor: 'scraping_solutions~instagram-scraper-followers-following-no-cookies', per: 0.5, min: 25, max: 5000, label: 'Accounts followed by @' },
    // Likers: Instagram shows ~100 likers per post to a logged-out reader (export audit 30 Dec 2026: 100 on every post tried).
    likers: { actor: 'datadoping~instagram-likes-scraper', per: 1, min: 10, max: 100, label: 'Likers of ' },
    commenters: { actor: 'apify~instagram-comment-scraper', per: 3, min: 10, max: 2000, label: 'Commenters on ' },
    hashtag: { actor: 'apify~instagram-hashtag-scraper', per: 3, min: 10, max: 1000, label: 'Accounts posting #' },
    search: { actor: 'apify~instagram-search-scraper', per: 3, min: 5, max: 250, label: 'Accounts matching ' },
    // 1 Jan 2027 (docs/instagram-monetization-plan-2027-01.md). Influencer search: niche keyword or #hashtag ->
    // creators with follower range, engagement rate and (by default) a public email. $0.015 per profile checked;
    // on a paid Apify plan the profiles our filters reject are free. 15 credits per influencer delivered:
    // $0.074 at Professional (80% margin if every check is delivered), $0.053 at Scale.
    influencers: { actor: 'afanasenko~instagram-influencer-search', per: 15, min: 5, max: 500, label: 'Influencers for ', usd: 0.015 },
    // Reels of an account: views, likes, comments, caption. $0.0026 per reel + $0.001 per run: 2 credits
    // ($0.0099 at Professional, 74% margin).
    reels: { actor: 'apify~instagram-reel-scraper', per: 2, min: 10, max: 1000, label: 'Reels of @', usd: 0.0026 },
};
// Free previews (1 Jan 2027): the first rows of any export at no charge, then "Unlock all". Capped so that
// previews cost at most ~$2 a day in total (owner rule for tool-page previews) and 3 a day per account.
export const PREVIEW_ROWS: Record<string, number> = { influencers: 3, reels: 5 };
export const PREVIEW_DEFAULT_ROWS = 5;
const PREVIEW_DAILY_USD = 2;
const PREVIEW_PER_USER = 3;
// Prices (owner rule 30 Dec 2026): at least 70% margin on a Professional credit ($99/20,000),
// 80-90% on Starter ($49/5,000), from production Apify prices. docs/insta-pricing.md.
const NAME_COST = 6;
// Email or phone of an account: contact button, bio, Linktree-style pages and the
// linked website (memo23~instagram-email-phone-scraper, ~$0.002 per profile +
// $0.005 per contact). Charged only when the asked-for contact is found.
const CONTACT_COST = 7;
const CONTACT_ACTOR = 'memo23~instagram-email-phone-scraper';
// Phone number -> Instagram of a BUSINESS (31 Dec 2026, docs/insta-finder.md "Phone to Instagram").
// Two Google pages for the number written the usual way (apidojo~google-search-scraper, $0.002 each,
// ~3 s); candidates from the business's site and the Instagram / Facebook pages in the results, one
// read (~$0.0026); else an Instagram account search on the business's name (3 rows, ~$0.008).
// An account is kept only if its website is a site found for the number or its bio / contact shows
// the number. Worst case ~$0.0146: 10 credits = $0.0495 at Professional (70%+), $0.098 at Starter (85%).
// Instagram does not expose who owns a personal number, and we do not try to.
const PHONE_COST = 10;
const NOT_PROFILE = new Set(['p', 'reel', 'reels', 'tv', 'stories', 'explore', 'popular', 'channel', 'accounts', 'about', 'legal', 'developer', 'direct', 'sharer', 'share', 'web', 'instagram', 'oauth', 'tags', 'locations']);
const DIRECTORY = /(^|\.)(google\.|yelp\.|tripadvisor\.|facebook\.com|instagram\.com|tiktok\.com|youtube\.com|linkedin\.com|x\.com|twitter\.com|pagesjaunes\.|yellowpages\.|bbb\.org|mapquest\.|foursquare\.|opentable\.|doordash\.|ubereats\.|grubhub\.|wikipedia\.|cash\.app|apple\.com|bing\.com|waze\.com|nymag\.com|timeout\.com|nyctourism\.com|wordpress\.com|blogspot\.|reddit\.com|pinterest\.)/i;

export function phoneDigits(v: string) { return String(v || '').replace(/[^0-9+]/g, '').replace(/(?!^)\+/g, ''); }

// The ways a business writes its own number on its site.
export function phoneForms(typed: string): string[] {
    const t = String(typed || '').trim().replace(/"/g, '');
    let d = t.replace(/[^0-9]/g, '');
    if (t.startsWith('00')) d = d.slice(2);
    const forms = new Set<string>([t]);
    const s = (t.startsWith('+') || t.startsWith('00')) ? splitCC(d) : (d.length === 10 && NANP.test(d) ? ['1', d] as [string, string] : null);
    if (s) {
        const [cc, nat] = s;
        if (cc === '1') { forms.add(`${nat.slice(0, 3)}-${nat.slice(3, 6)}-${nat.slice(6)}`); forms.add(`(${nat.slice(0, 3)}) ${nat.slice(3, 6)}-${nat.slice(6)}`); }
        else {
            const n0 = '0' + nat;
            forms.add(`+${cc} ${nat}`);
            if (n0.length === 10) forms.add(n0.replace(/(\d{2})(?=\d)/g, '$1 ').trim());
            forms.add(n0);
        }
    }
    return [...forms].filter((f) => f.replace(/[^0-9]/g, '').length >= 7).slice(0, 4);
}
// The single form to search: how a business usually prints its number at home.
export function phoneQuery(typed: string): string {
    const f = phoneForms(typed);
    const t = String(typed || '').trim().replace(/"/g, '');
    const paren = f.find((x) => /^\(\d{3}\) \d{3}-\d{4}$/.test(x));
    if (paren) return paren;
    const spaced = f.find((x) => /^0\d( \d{2}){4}$/.test(x));
    return spaced || f.find((x) => x.startsWith('0')) || t;
}
// Google country for the search, from the number's calling code (US when unknown).
const CC_GL: Record<string, string> = { '1': 'us', '44': 'gb', '33': 'fr', '49': 'de', '34': 'es', '39': 'it', '31': 'nl', '32': 'be', '41': 'ch', '43': 'at',
    '351': 'pt', '353': 'ie', '61': 'au', '64': 'nz', '971': 'ae', '966': 'sa', '91': 'in', '55': 'br', '52': 'mx', '27': 'za', '65': 'sg', '212': 'ma', '216': 'tn', '213': 'dz' };
export function phoneCountry(typed: string): string {
    const t = String(typed || '').trim();
    let d = t.replace(/[^0-9]/g, '');
    if (t.startsWith('00')) d = d.slice(2);
    const s = (t.startsWith('+') || t.startsWith('00')) ? splitCC(d) : null;
    return (s && CC_GL[s[0]]) || 'us';
}
// The business's name from its site's title in Google ("Katz's Delicatessen - Since 1888" -> "Katz's Delicatessen").
export function nameFromTitle(t: string): string {
    const n = String(t || '').split(/\s[-|–—:·]\s|\s\|\s?/)[0].replace(/\b(home|homepage|official site|welcome to)\b/gi, ' ')
        .replace(/['’]/g, '').replace(/[!?.,:;\-+=*&%$#@/\\~^|<>()[\]{}"`]/g, ' ').replace(/\s+/g, ' ').trim();
    return n.length >= 3 && n.length <= 60 ? n : '';
}
const hostOf = (u: string) => { try { return new URL(String(u)).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };
// Is this Instagram profile the business behind the number?
export function profileMatches(p: any, digits: string, sites: string[]): boolean {
    if (!p || !p.username) return false;
    const last7 = String(digits).slice(-7);
    const shown = [p.biography, p.businessPhoneNumber, p.contactPhoneNumber, p.public_phone_number].join(' ').replace(/[^0-9]/g, '');
    if (last7.length === 7 && shown.includes(last7)) return true;
    const ext = hostOf(p.externalUrl || p.external_url || '');
    return !!ext && sites.some((s) => hostOf(s) === ext);
}

// Instagram profile handles linked from a page or a list of URLs, most frequent first.
export function igHandlesIn(text: string): string[] {
    const n = new Map<string, number>();
    for (const m of String(text || '').matchAll(/instagram\.com\/([A-Za-z0-9._]{1,30})(?=[\/?"'#\s<]|$)/gi)) {
        const h = m[1].toLowerCase().replace(/\.+$/, '');
        if (!h || NOT_PROFILE.has(h)) continue;
        n.set(h, (n.get(h) || 0) + 1);
    }
    return [...n.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
}

// From Google results for the number: websites that are not directories (the business's own
// site first), Instagram profiles listed, and Facebook pages (a business often uses the same
// handle on both). Every candidate is checked against the public profile before it is used.
export function pickFromSerp(results: any[]): { site: string | null; sites: string[]; direct: string | null; handles: string[] } {
    const sites: string[] = [], ig: string[] = [], fb: string[] = [];
    for (const r of results || []) {
        const u = String(r && r.url || '');
        let host = '';
        try { host = new URL(u).hostname.replace(/^(www|m|web)\./, ''); } catch { continue; }
        if (/instagram\.com$/i.test(host)) { const h = igHandlesIn(u)[0]; if (h && !ig.includes(h)) ig.push(h); continue; }
        if (/facebook\.com$/i.test(host)) {
            const m = new URL(u).pathname.match(/^\/([A-Za-z0-9.]{3,50})\/?$/);
            const h = m ? m[1].toLowerCase().replace(/\./g, '') : '';
            if (h && !['pages', 'profile', 'groups', 'events', 'people', 'watch', 'marketplace', 'sharer'].includes(h) && !fb.includes(h)) fb.push(h);
            continue;
        }
        const o = new URL(u).origin + '/';
        if (!DIRECTORY.test(host) && !sites.includes(o) && sites.length < 3) sites.push(o);
    }
    return { site: sites[0] || null, sites, direct: ig[0] || null, handles: [...ig, ...fb.filter((h) => !ig.includes(h))].slice(0, 4) };
}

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

// `fetch` = rows asked from the provider: more than n where one person can appear several times
// (several posts under a hashtag, several comments), so the user still gets n different accounts.
// Where the search looks. Instagram's user search gives ~40 accounts per phrase and a long phrase can give 1
// (5-niche test, 1 Jan 2027: "skincare creator london" found 1 account, "travel blogger" 40, "#veganrecipes" plenty).
// So a niche is also searched as shorter phrases and as hashtags (the authors of their top posts). Discovery is free;
// only creators that pass the filters are charged.
export function influencerSeeds(q: string, tag: string) {
    const words = (q || tag).toLowerCase().split(' ').filter(Boolean);
    const queries = new Set<string>(), hashtags = new Set<string>();
    const ht = (w: string[]) => { const t = w.join('').replace(/[^\p{L}\p{N}_]/gu, ''); if (t.length >= 3 && t.length <= 40) hashtags.add(t); };
    if (tag) { hashtags.add(tag); queries.add(tag); }
    else {
        queries.add(q);
        if (words.length > 1) { queries.add(words.slice(0, -1).join(' ')); queries.add([words[0], words[words.length - 1]].join(' ')); queries.add(words[0]); }
        ht(words);
        if (words.length > 1) { ht([words[0], words[words.length - 1]]); ht(words.slice(0, 2)); ht([words[0]]); }
    }
    return { queries: [...queries].slice(0, 4), hashtags: [...hashtags].slice(0, 4) };
}

export function influencerInput(target: string, n: number, opts: any = {}) {
    const raw = String(target || '').trim();
    const tag = raw.startsWith('#') ? raw.slice(1).toLowerCase() : '';
    const q = tag ? '' : raw.replace(/[!?.,:;+=*&%$@/\\~^|<>()[\]{}"'`]/g, ' ').replace(/\s+/g, ' ').trim();
    if (tag && !/^[\p{L}\p{N}_]{1,60}$/u.test(tag)) return { error: 'Enter one hashtag without spaces, like #veganrecipes, or a niche like "fitness coach paris".' };
    if (!tag && (q.length < 2 || q.length > 60)) return { error: 'Enter a niche like "fitness coach paris" or a hashtag like #veganrecipes.' };
    const num = (v: unknown, lo: number, hi: number) => { const x = Math.floor(Number(v) || 0); return x < lo ? 0 : Math.min(hi, x); };
    const minF = num(opts.min_followers, 0, 100_000_000), maxF = num(opts.max_followers, 0, 1_000_000_000);
    const needEmail = opts.email !== false;
    const LANGS = ['English', 'Spanish', 'German', 'French', 'Italian', 'Portuguese', 'Dutch', 'Arabic', 'Turkish', 'Polish', 'Russian', 'Japanese', 'Indonesian', 'Hindi'];
    const lang = LANGS.includes(String(opts.language)) ? String(opts.language) : 'any';
    // Candidates read. Live test 1 Jan 2027 (paid Apify plan): 12 candidates, 11 outside the follower range (free),
    // 1 delivered and charged. Rejects cost nothing, so read wide; spend is capped per influencer in start().
    const checks = Math.min(2000, Math.max(30, n * 15));
    const { queries, hashtags } = influencerSeeds(q, tag);
    return { target: tag ? '#' + tag : q, fetch: checks, input: {
        searchMode: 'classic', searchQueries: queries, searchHashtags: hashtags, maxCountDiscovery: checks,
        minFollowers: minF, maxFollowers: maxF && maxF > minF ? maxF : 0, minEngagementRate: num(opts.min_engagement, 0, 50),
        contactInfoType: needEmail ? 'emailOnly' : 'any', profileLanguage: lang, analyzeQuality: true, extractEmail: true,
        extractPhoneNumber: true, extractWebsiteUrl: true, extractBusinessCategory: true, maxSearchPagesPerQuery: Math.min(50, 5 + Math.ceil(n / 10)),
        clearSavedData: true, skipDelivered: 'off' },
        filters: { min_followers: minF, max_followers: maxF, min_engagement: num(opts.min_engagement, 0, 50), email: needEmail, language: lang } };
}

export function buildInput(kind: string, target: string, n: number, opts: any = {}): { input: Record<string, unknown>; target: string; fetch?: number; filters?: any } | { error: string } {
    if (kind === 'influencers') return influencerInput(target, n, opts);
    if (kind === 'reels') {
        const h = handleOf(target);
        if (!h) return { error: 'Enter the Instagram username whose reels you want, like nike.' };
        return { target: h, input: { username: [h], resultsLimit: n, skipPinnedPosts: false } };
    }
    if (kind === 'followers' || kind === 'following') {
        const h = handleOf(target);
        if (!h) return { error: 'Enter the Instagram username to export, like nike.' };
        return { target: h, input: { Account: [h], resultsLimit: n, dataToScrape: kind === 'followers' ? 'Followers' : 'Followings' } };
    }
    if (kind === 'likers' || kind === 'commenters') {
        const p = postOf(target);
        if (!p) return { error: 'Paste the link of an Instagram post or reel, like https://www.instagram.com/p/ABC123/.' };
        if (kind === 'likers') return { target: p, input: { posts: [p], max_count: n } };
        const f = Math.min(n * 2, 4000);
        return { target: p, fetch: f, input: { directUrls: [p], resultsLimit: f, includeNestedComments: true } };
    }
    if (kind === 'hashtag') {
        const t = String(target || '').trim().replace(/^#/, '').toLowerCase();
        if (!/^[\p{L}\p{N}_]{1,60}$/u.test(t)) return { error: 'Enter one hashtag, without spaces, like veganrecipes.' };
        const f = Math.min(n * 2, 2000);
        return { target: t, fetch: f, input: { hashtags: [t], resultsLimit: f, resultsType: 'posts' } };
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
    if (kind === 'influencers') {
        const acc = String(pick('Account') || '');
        const m = acc.match(/instagram\.com\/([A-Za-z0-9._]{1,30})/i);
        if (!m) return null;
        const na = (v: any) => (v == null || v === 'N/A' || v === '' ? null : v);
        username = m[1];
        row = { full_name: na(pick('Full Name')), followers: na(pick('Followers Count')), engagement_rate: na(pick('Median ER')), quality: na(pick('Quality')),
            email: na(pick('Email')), email_source: na(pick('Email Source')), phone: na(pick('Phone')), website: na(pick('External URL')),
            category: na(pick('Category')), avg_likes: na(pick('Avg Likes')), posts_per_month: na(pick('Posts per Month')),
            language: na(pick('Detected Language')), account_type: na(pick('Account Type')), bio: na(pick('Biography')) };
    } else if (kind === 'reels') {
        username = pick('ownerUsername', 'owner.username');
        const url = pick('url') || (pick('shortCode') ? `https://www.instagram.com/reel/${pick('shortCode')}/` : null);
        if (!url) return null;
        const cap = pick('caption');
        row = { reel_url: url, views: pick('videoPlayCount', 'videoViewCount', 'playCount'), likes: pick('likesCount'), comments: pick('commentsCount'),
            posted_at: pick('timestamp'), duration_s: pick('videoDuration'), caption: cap ? String(cap).slice(0, 500) : null };
    } else if (kind === 'commenters') {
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


// ---- Quality layer (29 Dec 2026, same ideas as LinkFinder's: a backup when the
// first source finds nothing, never charge for a doubtful result). docs/insta-finder.md.

const JUNK_EMAIL = /\.(png|jpe?g|gif|webp|svg|css|js)$|@(example|domain|email|yourdomain|yoursite|sentry|wixpress|sentry-next)\.|^(noreply|no-reply|donotreply|do-not-reply)@|@.*\.(png|jpg)$/i;
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}/gi;

// "name [at] gmail [dot] com", "name (at) gmail.com", "name at gmail dot com".
export function deobfuscate(t: string) {
    return String(t || '')
        .replace(/\s*[\[(\{]\s*(at|@)\s*[\])\}]\s*/gi, '@')
        .replace(/\s*[\[(\{]\s*(dot|\.)\s*[\])\}]\s*/gi, '.')
        .replace(/([a-z0-9._%+-])\s+at\s+([a-z0-9-]+)\s*(\.|\s+dot\s+)\s*([a-z]{2,24})\b/gi, '$1@$2.$4');
}
export function emailsIn(text: string): string[] {
    const out: string[] = [];
    for (const m of deobfuscate(text).match(EMAIL_RE) || []) {
        const e = m.toLowerCase().replace(/^[._-]+|[._-]+$/g, '');
        if (!JUNK_EMAIL.test(e) && !out.includes(e)) out.push(e);
    }
    return out;
}
export function cleanEmails(list: unknown[]): string[] {
    const out: string[] = [];
    for (const x of list) for (const e of emailsIn(String(x || ''))) if (!out.includes(e)) out.push(e);
    return out;
}
export function cleanPhone(p: unknown): string | null {
    const raw = String(p || '').trim();
    const digits = raw.replace(/[^0-9]/g, '');
    if (digits.length < 7 || digits.length > 15 || /^(\d)\1+$/.test(digits)) return null;
    return (raw.startsWith('+') ? '+' : '') + digits;
}


// ---- Phones (30 Dec 2026 audit, docs/insta-quality-audit-2026-12.md) ----
// Every phone goes out in international format (+CC...), or is dropped when its
// length cannot be right for its country. The country comes only from the account's
// own clues (another +number, the website's domain, a city or state in the name/bio):
// never a guess.
// National significant number lengths for the calling codes seen in practice.
const NSN: Record<string, number[]> = {
    '1': [10], '7': [10], '20': [10], '27': [9], '30': [10], '31': [9], '32': [8, 9], '33': [9], '34': [9], '36': [8, 9],
    '39': [9, 10, 11], '40': [9], '41': [9], '43': [10, 11, 12, 13], '44': [10], '45': [8], '46': [7, 8, 9], '47': [8], '48': [9],
    '49': [10, 11], '51': [9], '52': [10], '54': [10, 11], '55': [10, 11], '56': [9], '57': [10], '58': [10], '60': [9, 10],
    '61': [9], '62': [9, 10, 11, 12], '63': [10], '64': [8, 9, 10], '65': [8], '66': [9], '81': [10], '82': [9, 10], '84': [9, 10],
    '86': [11], '90': [10], '91': [10], '92': [10], '94': [9], '212': [9], '213': [9], '216': [8], '234': [10], '254': [9],
    '351': [9], '352': [9], '353': [9], '354': [7], '356': [8], '357': [8], '358': [9, 10], '359': [9], '370': [8], '371': [8],
    '372': [7, 8], '380': [9], '381': [9], '385': [9], '386': [8], '420': [9], '421': [9], '852': [8], '880': [10], '961': [7, 8],
    '962': [9], '965': [8], '966': [9], '971': [8, 9], '972': [9], '974': [8], '998': [9],
};
const TLD_CC: Record<string, string> = { ca: '1', us: '1', uk: '44', fr: '33', de: '49', es: '34', it: '39', ae: '971', pl: '48', ie: '353',
    se: '46', cz: '420', in: '91', ng: '234', uz: '998', au: '61', nl: '31', be: '32', ch: '41', at: '43', pt: '351', br: '55', mx: '52',
    za: '27', nz: '64', sg: '65', dk: '45', no: '47', fi: '358', gr: '30', ro: '40', hu: '36', tr: '90', sa: '966', il: '972', ua: '380', ma: '212' };
// Only words that cannot be ordinary English/French/Spanish words (no "on", "la", "ca").
const NANP_HINT = /\b(usa|united states|canada|new york|nyc|brooklyn|manhattan|miami|florida|los angeles|california|texas|houston|dallas|austin|chicago|boston|atlanta|seattle|denver|phoenix|las vegas|san francisco|san diego|philadelphia|new jersey|toronto|ontario|vancouver|montreal|calgary|ottawa|ny|fl|tx|nj)\b/i;

const NANP = /^[2-9]\d{2}[2-9]\d{6}$/;
const okNsn = (cc: string, nat: string) => !!NSN[cc] && NSN[cc].includes(nat.length) && (cc !== '1' || NANP.test(nat));
function splitCC(digits: string): [string, string] | null {
    for (const n of [1, 2, 3]) { const cc = digits.slice(0, n); if (okNsn(cc, digits.slice(n))) return [cc, digits.slice(n)]; }
    return null;
}
// Calling code suggested by the account itself, or null.
export function countryHint(text: string, urls: (string | null | undefined)[], otherPhones: string[] = []): string | null {
    for (const p of otherPhones) { if (p && p.startsWith('+')) { const s = splitCC(p.slice(1)); if (s) return s[0]; } }
    for (const u of urls) {
        try { const h = new URL(String(u)).hostname.toLowerCase(); const tld = h.split('.').pop() || ''; if (TLD_CC[tld]) return TLD_CC[tld]; } catch { /* not a URL */ }
    }
    return NANP_HINT.test(String(text || '').replace(/[._-]/g, ' ')) ? '1' : null;
}
// +CC... when the number can be right, null when it cannot.
export function toE164(raw: unknown, cc: string | null): string | null {
    let t = String(raw || '').trim();
    if (!t) return null;
    t = t.replace(/^(tel:|whatsapp:)/i, '');
    const plus = t.startsWith('+') || t.startsWith('00');
    let d = t.replace(/[^0-9]/g, '');
    if (t.startsWith('00')) d = d.slice(2);
    if (d.length < 7 || d.length > 15 || /^(\d)\1+$/.test(d)) return null;
    if (plus) {
        const s = splitCC(d);
        if (s) return '+' + s[0] + s[1];
        // A known country with an impossible length is wrong; a country not in NSN is kept as given.
        return [1, 2, 3].some((n) => NSN[d.slice(0, n)]) ? null : '+' + d;
    }
    if (cc) {
        if (d.startsWith(cc) && okNsn(cc, d.slice(cc.length))) return '+' + d;   // country code typed without +
        const nat = d.replace(/^0/, '');
        return okNsn(cc, nat) ? '+' + cc + nat : null;
    }
    // No country clue: a bare 11-digit 1XXXXXXXXXX is North American; anything else is left out rather than guessed.
    if (d.length === 11 && d.startsWith('1') && NANP.test(d.slice(1))) return '+' + d;
    return null;
}
// Phones a page publishes on purpose: tel: links, WhatsApp links, and +numbers written in the text.
export function phonesIn(html: string): string[] {
    const out: string[] = [];
    const add = (v: string) => { let x = v; try { x = decodeURIComponent(v); } catch { /* keep raw */ } x = x.trim(); if (x && !out.includes(x)) out.push(x); };
    for (const m of html.matchAll(/href=["']tel:([^"']+)["']/gi)) add(m[1]);
    for (const m of html.matchAll(/(?:wa\.me\/|api\.whatsapp\.com\/send\/?\?phone=|whatsapp\.com\/send\?phone=)\+?(\d{7,15})/gi)) add('+' + m[1]);
    const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
    for (const m of text.matchAll(/(?:^|[\s:(])(\+\d[\d\s().-]{6,18}\d)/g)) add(m[1]);
    for (const m of text.matchAll(/(?:^|[\s:])(\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4})(?!\d)/g)) add(m[1]);
    return out.slice(0, 10);
}

const mxSeen = new Map<string, boolean>();
// A domain with no mail server cannot receive email: such an address is never charged.
async function hasMx(email: string): Promise<boolean> {
    const d = email.split('@')[1];
    if (!d) return false;
    if (mxSeen.has(d)) return mxSeen.get(d)!;
    let ok = true; // DNS down: do not throw a real address away
    try {
        const r = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(d)}&type=MX`, { signal: AbortSignal.timeout(4000) });
        const j = await r.json();
        // NXDOMAIN (3) or no MX answer: no mail server. Other DNS errors: keep the address.
        if (j.Status === 3) ok = false;
        else if (j.Status === 0) ok = Array.isArray(j.Answer) && j.Answer.some((a: any) => a.type === 15);
    } catch { /* keep ok */ }
    mxSeen.set(d, ok);
    return ok;
}

async function getText(url: string): Promise<string> {
    try {
        const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(7000),
            headers: { 'User-Agent': 'Mozilla/5.0 (compatible; InstaFinderAI/1.0; +https://linkfinderai.com/insta-finder-ai)', Accept: 'text/html' } });
        if (!r.ok) return '';
        const t = await r.text();
        return t.slice(0, 600000);
    } catch { return ''; }
}

// Second pass when the contact provider misses: the bio, then the website (home
// page, then the contact pages). Emails on the website's own domain come first.
// Phones: tel: and WhatsApp links and +numbers from the same pages.
export async function scanBioAndSite(bio: string, website: string | null, wantEmail = true, wantPhone = true): Promise<{ emails: string[]; source: string | null; phones: string[]; phone_source: string | null }> {
    const res = { emails: [] as string[], source: null as string | null, phones: [] as string[], phone_source: null as string | null };
    if (wantEmail) { const b = emailsIn(bio); if (b.length) { res.emails = b; res.source = 'bio'; wantEmail = false; } }
    if (wantPhone) { const b = phonesIn(String(bio || '')); if (b.length) { res.phones = b; res.phone_source = 'bio'; wantPhone = false; } }
    if ((!wantEmail && !wantPhone) || !website || !/^https?:\/\//i.test(website)) return res;
    let host = '';
    try { host = new URL(website).hostname.replace(/^www\./, ''); } catch { return res; }
    if (/instagram\.com|facebook\.com|tiktok\.com|youtube\.com|youtu\.be|twitter\.com|x\.com|amzn\.|onelink\.me|apps\.apple\.com|play\.google\.com/i.test(host)) return res;
    if (/wa\.me|whatsapp/i.test(host)) { if (wantPhone) { const p = phonesIn(`href="${website}"`); if (p.length) { res.phones = p; res.phone_source = 'whatsapp_link'; } } return res; }
    const pages = [website];
    if (!/linktr\.ee|beacons\.ai|bio\.link|lnk\.bio|linkin\.bio|taplink|campsite\.bio|later\.com|stan\.store|msha\.ke/i.test(host)) {
        const base = new URL(website).origin;
        pages.push(base + '/contact', base + '/contact-us', base + '/pages/contact', base + '/contacts');
    }
    for (const u of pages) {
        if (!wantEmail && !wantPhone) break;
        const html = await getText(u);
        if (!html) continue;
        const src = u === website ? 'website' : 'website_contact_page';
        if (wantEmail) {
            const mailto = [...html.matchAll(/mailto:([^"'?>\s]+)/gi)].map((m) => { try { return decodeURIComponent(m[1]); } catch { return m[1]; } });
            const found = cleanEmails([...mailto, html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ')]);
            if (found.length) {
                found.sort((a, b) => Number(b.endsWith('@' + host) || b.endsWith('.' + host)) - Number(a.endsWith('@' + host) || a.endsWith('.' + host)));
                res.emails = found.slice(0, 5); res.source = src; wantEmail = false;
            }
        }
        if (wantPhone) { const p = phonesIn(html); if (p.length) { res.phones = p; res.phone_source = src; wantPhone = false; } }
    }
    return res;
}
// Kept for the tests and callers written before 30 Dec.
export async function emailsFromBioAndSite(bio: string, website: string | null) {
    const r = await scanBioAndSite(bio, website, true, false);
    return { emails: r.emails, source: r.source };
}

const norm = (t: string) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

// A name word is in the display name as a word, or (4+ letters) inside it once spaces and
// hyphens are gone ("Gary Vay-Ner-Chuk" has "vaynerchuk"), or inside the username.
export function nameHas(name: string, uname: string, w: string) {
    if (!w) return true;
    const sq = w.replace(/ /g, '');
    return name.split(' ').includes(w) || (sq.length >= 4 && name.replace(/ /g, '').includes(sq)) || uname.includes(sq);
}

// Pick the account that is really this person from a user search. Both first and
// last name must be in the display name (or the username); the company, when
// given, breaks ties. Nothing is better than a wrong person.
export function pickPerson(rows: any[], first: string, last: string, company: string) {
    const f = norm(first), l = norm(last), c = norm(company).split(' ').filter((w) => w.length > 2 && !['inc', 'ltd', 'llc', 'the', 'and', 'company', 'group', 'sas', 'gmbh'].includes(w));
    const scored: { h: string; score: number; followers: number; companyHit: boolean }[] = [];
    for (const it of rows || []) {
        const h = String(it.username || '').toLowerCase();
        if (!h) continue;
        const name = norm(it.fullName || it.full_name || '');
        const uname = h.replace(/[._0-9]+/g, '');
        const has = (w: string) => nameHas(name, uname, w);
        if (!(has(f) && has(l))) continue;
        const hay = norm([it.fullName, it.biography, it.username, it.externalUrl, it.businessCategoryName].join(' '));
        const companyHit = c.length > 0 && c.some((w) => hay.includes(w));
        let score = 2 + (companyHit ? 3 : 0) + (it.verified ? 1 : 0) + (name === norm(`${first} ${last}`) ? 1 : 0);
        scored.push({ h, score, followers: Number(it.followersCount) || 0, companyHit });
    }
    if (!scored.length) return null;
    scored.sort((a, b) => b.score - a.score || b.followers - a.followers);
    // A company was given but none of the matches mention it: only accept a single, unambiguous match.
    if (c.length && !scored[0].companyHit && scored.length > 1) return null;
    return scored[0].h;
}


// Does this profile belong to the person? Both names in the display name or username,
// or both in the bio, or the company in the name/username plus one of the names.
export function matchesPerson(p: any, first: string, last: string, company: string) {
    if (!p || !p.username) return false;
    const f = norm(first), l = norm(last);
    const name = norm(p.fullName || p.full_name || ''), bio = norm(p.biography || p.bio || '');
    const uname = String(p.username).toLowerCase().replace(/[._0-9]+/g, '');
    const inName = (w: string) => nameHas(name, uname, w);
    const inBio = (w: string) => !w || (' ' + bio + ' ').includes(' ' + w + ' ');
    if (inName(f) && inName(l)) return true;
    if (f && l && inBio(f) && inBio(l)) return true;
    const c = norm(company).split(' ').filter((w) => w.length > 2 && !['inc', 'ltd', 'llc', 'the', 'and', 'company', 'group'].includes(w));
    const cHit = c.length > 0 && c.every((w) => uname.includes(w) || name.split(' ').includes(w));
    return cHit && ((!!f && (inName(f) || inBio(f))) || (!!l && (inName(l) || inBio(l))));
}

async function profileOf(h: string): Promise<any | null> {
    try {
        const r = await apify(`/acts/apify~instagram-profile-scraper/run-sync-get-dataset-items?timeout=60&maxTotalChargeUsd=0.02`, {
            method: 'POST', body: JSON.stringify({ usernames: [h] }) });
        const p = r.ok ? ((await r.json()) || [])[0] : null;
        return p && p.username ? p : null;
    } catch { return null; }
}

async function nameRescue(first: string, last: string, company: string): Promise<string | null> {
    const q = `${first} ${last}`.trim();
    if (!first || !last) return null;
    try {
        const r = await apify(`/acts/apify~instagram-search-scraper/run-sync-get-dataset-items?timeout=60&maxTotalChargeUsd=0.05`, {
            method: 'POST', body: JSON.stringify({ search: q, searchType: 'user', searchLimit: 5 }) });
        if (!r.ok) return null;
        return pickPerson(await r.json(), first, last, company);
    } catch { return null; }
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
let HISTORY_SOURCE = 'app';
async function history(token: string, type: string, input: string, result: string, credits: number) {
    try {
        await db('enrichment_history', { method: 'POST', body: JSON.stringify({ user_id: token, type, source: HISTORY_SOURCE, input: input.slice(0, 1000), result: { result, status: 'success' }, credits_used: credits }) });
    } catch { /* best effort */ }
}
function pub(r: any) {
    return { id: r.id, kind: r.kind, target: r.input && r.input.target, status: r.status, max_items: r.max_items, items_count: r.items_count,
        credits_reserved: r.credits_reserved, credits_charged: r.credits_charged, created_at: r.created_at, error: r.error,
        preview: !!(r.input && r.input.preview) || undefined, filters: (r.input && r.input.filters) || undefined,
        full: r.input && r.input.preview && KINDS[r.kind] ? { max_items: Number(r.input.asked) || r.max_items, credits: Math.ceil((Number(r.input.asked) || r.max_items) * KINDS[r.kind].per), per: KINDS[r.kind].per } : undefined };
}

// Today's previews: how many this account ran, and their worst-case cost for everyone.
async function previewBudget(token: string) {
    const since = new Date(); since.setUTCHours(0, 0, 0, 0);
    const r = await db(`insta_finder_runs?created_at=gte.${since.toISOString()}&input->>preview=eq.true&select=user_token,input`);
    const rows = r.ok ? await r.json() : [];
    let usd = 0, mine = 0;
    for (const x of rows || []) { usd += Number(x.input && x.input.usd_cap) || 0; if (x.user_token === token) mine++; }
    return { usd, mine };
}

async function start(token: string, kind: string, target: string, max: number, opts: any = {}, preview = false) {
    const K = KINDS[kind];
    if (!K) return json({ error: 'Unknown export.' }, 400);
    const user = await getUser(token);
    if (!user) return json({ error: 'Sign in again: your session was not recognised.' }, 401);
    const asked = Math.max(K.min, Math.min(K.max, Math.floor(Number(max) || K.min)));
    const n = preview ? (PREVIEW_ROWS[kind] || PREVIEW_DEFAULT_ROWS) : asked;
    const built = buildInput(kind, target, n, opts);
    if ('error' in built) return json({ error: built.error }, 400);
    const fetchN = built.fetch || n;
    // Cap Apify spend: the actor's real price per row when we know it, else roughly 3x the list price.
    // Influencers: only creators that pass the filters are charged, so the cap follows the number asked for.
    const capRows = kind === 'influencers' ? n * 1.5 : fetchN;
    const maxUsd = Math.max(preview ? 0.05 : 0.5, Math.round(capRows * (K.usd ? K.usd * 1.2 : 0.008) * 100 + 5) / 100);
    const reserve = preview ? 0 : Math.ceil(n * K.per);
    const credits = Number(user.credits) || 0;
    if (preview) {
        const b = await previewBudget(token);
        if (b.mine >= PREVIEW_PER_USER) return json({ error: 'preview_limit', message: 'You used your 3 free previews today. Unlock the full export, or come back tomorrow.' }, 429);
        if (b.usd + maxUsd > PREVIEW_DAILY_USD) return json({ error: 'preview_limit', message: 'Free previews are paused for today. You can still run the full export.' }, 429);
    } else if (credits < reserve) {
        return json({ error: 'insufficient_credits', credits, needed: reserve, max_affordable: Math.floor(credits / K.per), per: K.per }, 402);
    }
    const left = reserve ? await addCredits(token, -reserve) : credits;
    if (left == null || left < 0) { await addCredits(token, reserve); return json({ error: 'insufficient_credits', credits, needed: reserve }, 402); }
    const input: Record<string, unknown> = { target: built.target };
    if (built.filters) input.filters = built.filters;
    if (preview) { input.preview = true; input.usd_cap = maxUsd; input.asked = asked; }
    const ins = await db('insta_finder_runs', { method: 'POST', headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ user_token: token, kind, input, max_items: n, credits_reserved: reserve, status: 'starting' }) });
    const row = (await ins.json())[0];
    try {
        const r = await apify(`/acts/${K.actor}/runs?maxItems=${fetchN}&maxTotalChargeUsd=${maxUsd}`, { method: 'POST', body: JSON.stringify(built.input) });
        const d = (await r.json()).data;
        if (!r.ok || !d || !d.id) throw new Error('apify start ' + r.status);
        await patchRun(row.id, { status: 'running', apify_run_id: d.id, dataset_id: d.defaultDatasetId });
    } catch (e) {
        await addCredits(token, reserve);
        await patchRun(row.id, { status: 'failed', error: String(e).slice(0, 300), credits_charged: 0 });
        return json({ error: 'The export could not start. No credits were used.', id: row.id }, 502);
    }
    return json({ id: row.id, max_items: n, reserved: reserve, credits_left: left, preview: preview || undefined,
        full: preview ? { max_items: asked, credits: Math.ceil(asked * K.per), per: K.per } : undefined });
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
            if (!m) continue;
            const key = String((m as any).reel_url || m.username);
            if (seen.has(key)) continue;
            seen.add(key);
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
    // An empty follower list is almost always a private account: say so instead of a silent 0.
    const emptyNote = !items.length && (row.kind === 'followers' || row.kind === 'following')
        ? 'This account is private or shows no list publicly. No credits were used.'
        : !items.length ? 'Nothing public was found for this input. No credits were used.' : null;
    await patchRun(row.id, { status: items.length || runStatus === 'SUCCEEDED' ? 'done' : 'failed', items, items_count: items.length, credits_charged: charged,
        error: runStatus === 'SUCCEEDED' ? emptyNote : `provider run ${runStatus}` });
    if (!(row.input && row.input.preview)) await history(row.user_token, 'instagram_' + row.kind + '_export', String(row.input && row.input.target), `${items.length} ${row.kind === 'reels' ? 'reels' : 'accounts'}`, charged);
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
    return json({ ...pub(row), note: exportNote(pub(row)), items: row.status === 'done' ? row.items || [] : [] });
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
// The start screen's examples (insta-finder.html SEARCH_GOALS) are free: the 1 Jan 2027 audit found 13 people paying 6
// credits each for the Gary Vaynerchuk demo and 6 paying 7 for @playstudio_miami. Keep this list in step with the examples.
export const DEMO_HANDLES = new Set(['glossier', 'playstudio_miami', 'garyvee']);
export const DEMO_PHONES = new Set(['12122542246']);
export const isDemoName = (first: string, last: string) => `${first} ${last}`.toLowerCase().replace(/\s+/g, ' ').trim() === 'gary vaynerchuk';

async function nameLookup(token: string, b: any) {
    const user = await getUser(token);
    if (!user) return json({ error: 'Sign in again: your session was not recognised.' }, 401);
    const first = String(b.first_name || '').trim().slice(0, 60), last = String(b.last_name || '').trim().slice(0, 60);
    if (!first && !last) return json({ error: 'Enter at least a first or last name.' }, 400);
    const company = String(b.company || '').slice(0, 100);
    // The examples work with 0 credits too (1 Jan 2027: signups outside the paying countries start at 0).
    if (isDemoName(first, last)) {
        await history(token, 'lead_full_name_to_instagram_url', `${first} ${last} ${company}`.trim(), 'https://www.instagram.com/garyvee/', 0);
        return json({ instagram_url: 'https://www.instagram.com/garyvee/', method: 'example', example: true, credits_left: Number(user.credits) || 0 });
    }
    if ((Number(user.credits) || 0) < NAME_COST) return json({ error: 'insufficient_credits', credits: Number(user.credits) || 0, needed: NAME_COST }, 402);
    const cfg = Object.fromEntries(((await (await db('insta_finder_config?select=key,value')).json()) || []).map((x: any) => [x.key, x.value]));
    if (!cfg.name_webhook_url) return json({ error: 'Not configured.' }, 500);
    let d: any = null;
    try {
        const r = await fetch(cfg.name_webhook_url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(45000),
            body: JSON.stringify({ type: 'instagram_profile_finder', first_name: first, last_name: last, company, location: String(b.location || '').slice(0, 100), title: '' }) });
        d = await r.json();
    } catch { /* fall through to the backup */ }
    const url = d && (d.instagram_url || d.url || d.instagramProfileUrl);
    let h = handleOf(url || '');
    let method = 'search';
    // The first search can return a look-alike: check the account is this person before charging.
    if (h) { const p = await profileOf(h); if (!matchesPerson(p, first, last, company)) h = ''; }
    // Backup only when the first search finds nothing (same rule as LinkFinder's LinkedIn rescue).
    if (!h) { h = (await nameRescue(first, last, company)) || ''; method = 'backup_search'; }
    if (!h) return json({ instagram_url: null, credits_left: Number(user.credits) || 0 });
    const left = await addCredits(token, -NAME_COST);
    await history(token, 'lead_full_name_to_instagram_url', `${first} ${last} ${b.company || ''}`.trim(), `https://www.instagram.com/${h}/`, NAME_COST);
    return json({ instagram_url: `https://www.instagram.com/${h}/`, method, credits_left: left });
}

async function contactOf(h: string) {
    // Hits are kept 30 days, misses 7: a creator may add an email to the bio next week.
    const cached = (await (await db(`insta_contact_cache?username=eq.${encodeURIComponent(h)}&fetched_at=gte.${new Date(Date.now() - 30 * 864e5).toISOString()}&select=data,fetched_at`)).json())[0];
    if (cached && cached.data && cached.data.v === 3 && (cached.data.email || cached.data.phone || Date.parse(cached.fetched_at) > Date.now() - 7 * 864e5)) return cached.data;
    let it: any = {};
    try {
        const r = await apify(`/acts/${CONTACT_ACTOR}/run-sync-get-dataset-items?timeout=100&maxTotalChargeUsd=0.03`, {
            method: 'POST', body: JSON.stringify({ usernames: [h], scrapeLinkInBio: true, maxChildLinks: 3, includeThirdPartyContacts: false }) });
        if (r.ok) it = ((await r.json()) || [])[0] || {};
    } catch { /* second pass below */ }
    let emails = cleanEmails([].concat(it.igPublicEmail || [], it.email || [], it.emails || []));
    let source: string | null = emails.length ? (it.emailSource || (it.igPublicEmail ? 'contact_button' : 'bio_or_website')) : null;
    const bio = String(it.biography || it.bio || '');
    let website: string | null = it.externalUrl || it.website || null;
    const rawPhones = [].concat(it.igPublicPhone || [], it.phone || [], it.phones || []).map(String).filter(Boolean);
    const hintText = () => [h, it.displayName, it.fullName, it.biography, it.city, it.address].join(' ');
    const norm164 = (list: string[], extra: string[] = []) => {
        const cc = countryHint(hintText(), [website, it.externalUrl], [...list, ...extra]);
        return [...new Set(list.map((p) => toE164(p, cc)).filter(Boolean) as string[])];
    };
    let phones = norm164(rawPhones);
    let phone_source: string | null = phones.length ? (it.igPublicPhone ? 'contact_button' : 'bio_or_website') : null;
    if (!emails.length || !phones.length) {
        if (!it.username) {
            // The contact provider missed the account entirely: read the public profile ourselves.
            try {
                const r = await apify(`/acts/apify~instagram-profile-scraper/run-sync-get-dataset-items?timeout=60&maxTotalChargeUsd=0.02`, {
                    method: 'POST', body: JSON.stringify({ usernames: [h] }) });
                const p = r.ok ? ((await r.json()) || [])[0] || {} : {};
                if (p.username) { it = { ...p, displayName: p.fullName, followersCount: p.followersCount, isBusiness: p.isBusinessAccount, category: p.businessCategoryName, username: p.username, biography: p.biography }; website = p.externalUrl || website; }
            } catch { /* nothing */ }
        }
        const second = await scanBioAndSite(String(it.biography || bio), website, !emails.length, !phones.length);
        if (!emails.length) { emails = second.emails; source = second.source; }
        if (!phones.length && second.phones.length) { phones = norm164(second.phones, rawPhones); if (phones.length) phone_source = second.phone_source; }
    }
    // Never hand over (or charge for) an address whose domain cannot receive mail.
    const checked: string[] = [];
    for (const e of emails.slice(0, 5)) if (await hasMx(e)) checked.push(e);
    const data = { v: 3, username: h, found: !!it.username, emails: checked, email: checked[0] || null, email_source: checked.length ? source : null,
        phones, phone: phones[0] || null, phone_source: phones.length ? phone_source : null,
        full_name: it.displayName || it.fullName || null, followers: it.followersCount ?? null, category: it.category || null, city: it.city || null,
        website, is_business: it.isBusiness ?? null };
    await db('insta_contact_cache', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ username: h, data, fetched_at: new Date().toISOString() }) });
    return data;
}

async function contact(token: string, b: any) {
    const user = await getUser(token);
    if (!user) return json({ error: 'Sign in again: your session was not recognised.' }, 401);
    const h = handleOf(String(b.username || ''));
    if (!h) return json({ error: 'Enter an Instagram username or profile URL.' }, 400);
    const want = b.want === 'phone' ? 'phone' : 'email';
    if (!DEMO_HANDLES.has(h.toLowerCase()) && (Number(user.credits) || 0) < CONTACT_COST) return json({ error: 'insufficient_credits', credits: Number(user.credits) || 0, needed: CONTACT_COST }, 402);
    const d = await contactOf(h);
    const hit = want === 'phone' ? !!d.phone : !!d.email;
    let left = Number(user.credits) || 0;
    const demo = DEMO_HANDLES.has(h.toLowerCase());
    if (hit) {
        if (!demo) left = (await addCredits(token, -CONTACT_COST)) ?? left;
        await history(token, 'instagram_profile_to_' + want, '@' + h, String(want === 'phone' ? d.phone : d.email), demo ? 0 : CONTACT_COST);
    }
    return json({ ...d, charged: hit && !demo ? CONTACT_COST : 0, example: demo || undefined, credits_left: left });
}


async function phoneLookup(token: string, b: any) {
    const user = await getUser(token);
    if (!user) return json({ error: 'Sign in again: your session was not recognised.' }, 401);
    const typed = String(b.phone || '').trim().slice(0, 40);
    const digits = phoneDigits(typed).replace(/^\+/, '');
    if (digits.length < 7 || digits.length > 15) return json({ error: 'Enter a phone number with its country code, like +1 212 254 2246.' }, 400);
    if (!DEMO_PHONES.has(digits) && (Number(user.credits) || 0) < PHONE_COST) return json({ error: 'insufficient_credits', credits: Number(user.credits) || 0, needed: PHONE_COST }, 402);
    let results: any[] = [];
    try {
        // Two Google pages in one run ($0.002 each): the number alone (the business's site), and the
        // number with instagram OR facebook (its social pages).
        const q = `"${phoneQuery(typed)}"`;
        const r = await apify(`/acts/apidojo~google-search-scraper/run-sync-get-dataset-items?timeout=45&maxTotalChargeUsd=0.05`, {
            method: 'POST', body: JSON.stringify({ searchTerms: [q, `${q} instagram OR facebook`], countryCode: phoneCountry(typed), maxItems: 20 }) });
        const arr = r.ok ? await r.json() : [];
        results = (Array.isArray(arr) ? arr : []).filter((x: any) => x && x.link).map((x: any) => ({ url: x.link, title: x.title || '' }));
    } catch { /* nothing found */ }
    const { sites, handles } = pickFromSerp(results);
    // Candidates: the Instagram linked from a site that shows the number (when the site lets a
    // plain fetch in), then Instagram profiles and Facebook handles from the results.
    const cands: string[] = [];
    // Only a site whose page really shows the number counts (1 Jan 2027 audit: a personal Jordanian number
    // returned @unitednations because Google listed un.org for it and the account links un.org).
    const verified: string[] = [];
    for (const u of sites) {
        const html = await getText(u);
        if (html && html.replace(/[^0-9]/g, '').includes(digits.slice(-7))) {
            verified.push(u);
            for (const c of igHandlesIn(html).slice(0, 1)) if (!cands.includes(c)) cands.push(c);
        }
    }
    for (const c of handles) if (!cands.includes(c)) cands.push(c);
    // One public profile read (~$0.0026). Kept only if the account's website is a site that shows this
    // number, or its bio / contact shows the number.
    let h = '', method = '';
    if (cands.length) {
        const p = await profileOf(cands[0]);
        if (profileMatches(p, digits, verified)) { h = p.username.toLowerCase(); method = profileMatches(p, digits, []) ? 'phone_on_profile' : 'website_match'; }
    }
    // Else: search Instagram for the business's name and keep the account that links its site.
    const site = verified[0] || null;
    const siteRow = results.find((r: any) => site && hostOf(r.url) === hostOf(site));
    const bizName = nameFromTitle(siteRow ? siteRow.title : '');
    if (!h && bizName) {
        try {
            const r = await apify(`/acts/apify~instagram-search-scraper/run-sync-get-dataset-items?timeout=60&maxTotalChargeUsd=0.05`, {
                method: 'POST', body: JSON.stringify({ search: bizName, searchType: 'user', searchLimit: 3 }) });
            const rows = r.ok ? await r.json() : [];
            for (const it of Array.isArray(rows) ? rows : []) {
                if (profileMatches({ ...it, username: it.username }, digits, verified)) { h = String(it.username).toLowerCase(); method = 'name_search'; break; }
            }
        } catch { /* nothing */ }
    }
    if (!h) return json({ instagram_url: null, website: site, credits_left: Number(user.credits) || 0 });
    const demo = DEMO_PHONES.has(digits);
    const left = demo ? (Number(user.credits) || 0) : await addCredits(token, -PHONE_COST);
    await history(token, 'phone_to_instagram_url', typed, `https://www.instagram.com/${h}/`, demo ? 0 : PHONE_COST);
    return json({ instagram_url: `https://www.instagram.com/${h}/`, website: site, method, credits_left: left });
}

// ---- Public API ----
// The app's API key is the account token, each character +7 in hex, joined by 'Z'
// (lfApiKey() in app.html). n8n decodes it the same way.
export function apiKeyToToken(key: string): string {
    const k = String(key || '').trim();
    if (!/^[0-9a-f]{2}(Z[0-9a-f]{2})+$/i.test(k)) return '';
    return k.split('Z').map((h) => String.fromCharCode(parseInt(h, 16) - 7)).join('');
}

export const INSTA_API_TYPES: Record<string, { kind?: string; cost: string; input: string }> = {
    instagram_profile_to_email: { cost: '7 credits when an email is found, 0 on a miss', input: 'Instagram username or profile URL' },
    instagram_profile_to_phone: { cost: '7 credits when a phone is found, 0 on a miss', input: 'Instagram username or profile URL' },
    lead_full_name_to_instagram_url: { cost: '6 credits when found, 0 on a miss', input: 'Full name, e.g. "Gary Vaynerchuk" (optional company, location)' },
    phone_to_instagram_url: { cost: '10 credits when found, 0 on a miss', input: 'Business phone number with country code, e.g. "+1 212 254 2246"' },
    instagram_profile_to_followers: { kind: 'followers', cost: '0.5 credit per account returned', input: 'Instagram username or profile URL' },
    instagram_profile_to_following: { kind: 'following', cost: '0.5 credit per account returned', input: 'Instagram username or profile URL' },
    instagram_post_to_likers: { kind: 'likers', cost: '1 credit per account returned', input: 'Instagram post or reel URL' },
    instagram_post_to_commenters: { kind: 'commenters', cost: '3 credits per account returned', input: 'Instagram post or reel URL' },
    instagram_hashtag_to_accounts: { kind: 'hashtag', cost: '3 credits per account returned', input: 'Hashtag, with or without #' },
    instagram_keyword_to_accounts: { kind: 'search', cost: '3 credits per account returned', input: 'Keyword, e.g. "vegan bakery paris"' },
    instagram_niche_to_influencers: { kind: 'influencers', cost: '15 credits per influencer returned', input: 'Niche keyword ("fitness coach paris") or #hashtag; options min_followers, max_followers, min_engagement, email (default true), language' },
    instagram_profile_to_reels: { kind: 'reels', cost: '2 credits per reel returned', input: 'Instagram username or profile URL' },
    instagram_export_status: { cost: 'free', input: 'job_id returned by an export' },
};

// Why an export returned fewer accounts than asked (30 Dec 2026 audit). Only the platform's real limits.
export function exportNote(d: any): string | undefined {
    if (!d || d.status !== 'done' || !d.items_count || d.items_count >= d.max_items) return undefined;
    if (d.kind === 'followers' || d.kind === 'following') return 'Instagram shows only part of the list of very large accounts to a logged-out reader; this is everything it showed. You paid only for these accounts.';
    if (d.preview) return undefined;
    if (d.kind === 'likers') return 'Instagram shows about 100 likers per post; export other posts or the commenters for more.';
    if (d.kind === 'influencers') return 'These are all the creators that matched your filters. You paid only for these. Widen the follower range or turn off "email required" for more.';
    if (d.kind === 'reels') return 'This is every reel the account shows publicly. You paid only for these.';
    return 'This is every different account found. You paid only for these.';
}

async function readJson(r: Response) { try { return await r.json(); } catch { return {}; } }

export function splitName(v: string) {
    const parts = String(v || '').trim().split(/\s+/).filter(Boolean);
    return { first: parts[0] || '', last: parts.slice(1).join(' ') };
}

async function apiCall(key: string, b: any) {
    const token = apiKeyToToken(key);
    if (!token || !(await getUser(token))) return json({ code: 403, message: 'Enter a valid API key' }, 403);
    const type = String(b.type || '');
    const spec = INSTA_API_TYPES[type];
    if (!spec) return json({ error: 'Invalid type parameter', message: `Type must be one of: ${Object.keys(INSTA_API_TYPES).join(', ')}` }, 400);
    const raw = b.input_data;
    if (raw == null || raw === '') return json({ error: 'Missing required parameter', message: 'Parameter "input_data" is required' }, 400);
    const input = typeof raw === 'string' ? raw.trim() : raw;
    HISTORY_SOURCE = 'api';
    const out = (r: Response, map: (d: any, st: number) => any) => readJson(r).then((d) => {
        if (r.status === 402) return json({ code: 402, message: 'You do not have enough credits. Enable auto-top up or buy new credits', credits: d.credits, needed: d.needed,
            upgrade_url: 'https://linkfinderai.com/insta-finder?action=upgrade' }, 402);
        if (r.status >= 400) return json({ status: 'error', type, message: d.error || 'Request failed' }, r.status);
        return json({ type, input_data: input, ...map(d, r.status) });
    });

    if (type === 'instagram_profile_to_email' || type === 'instagram_profile_to_phone') {
        const want = type.endsWith('phone') ? 'phone' : 'email';
        return out(await contact(token, { username: String(input), want }), (d) => ({
            status: (want === 'phone' ? d.phone : d.email) ? 'success' : 'not_found',
            result: want === 'phone' ? { phone: d.phone, phones: d.phones, phone_source: d.phone_source } : { email: d.email, emails: d.emails, email_source: d.email_source },
            profile: { username: d.username, full_name: d.full_name, followers: d.followers, category: d.category, website: d.website, is_business: d.is_business },
            credits_used: d.charged, credits_left: d.credits_left }));
    }
    if (type === 'lead_full_name_to_instagram_url') {
        const o = typeof input === 'object' ? input : splitName(String(input));
        const q = { first_name: o.first_name ?? o.first, last_name: o.last_name ?? o.last, company: b.company ?? o.company, location: b.location ?? o.location };
        return out(await nameLookup(token, q), (d) => ({ status: d.instagram_url ? 'success' : 'not_found', result: { instagram_url: d.instagram_url },
            credits_used: d.instagram_url ? NAME_COST : 0, credits_left: d.credits_left }));
    }
    if (type === 'phone_to_instagram_url') {
        return out(await phoneLookup(token, { phone: String(input) }), (d) => ({ status: d.instagram_url ? 'success' : 'not_found',
            result: { instagram_url: d.instagram_url, website: d.website, method: d.method }, credits_used: d.instagram_url ? PHONE_COST : 0, credits_left: d.credits_left }));
    }
    if (type === 'instagram_export_status') {
        return out(await status(token, String(input)), (d) => ({ status: d.status === 'done' ? 'success' : d.status === 'running' ? 'processing' : d.status,
            job_id: d.id, kind: d.kind, target: d.target, items_count: d.items_count, max_results: d.max_items, credits_used: d.credits_charged,
            note: exportNote(d), result: d.items || [], error: d.error || undefined }));
    }
    return out(await start(token, spec.kind!, String(input), Number(b.max_results ?? b.max ?? 100), b), (d) => ({
        status: 'processing', job_id: d.id, max_results: d.max_items, credits_reserved: d.reserved, credits_left: d.credits_left,
        message: 'Exports run in the background (usually 1-5 minutes). Poll with type "instagram_export_status" and input_data = job_id. Unused reserved credits are given back.' }));
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
    let body: any = {};
    try { body = await req.json(); } catch { return json({ error: 'bad json' }, 400); }
    const token = String(body.token || '');
    HISTORY_SOURCE = 'app';
    try {
        if (body.type && !body.action) {
            const auth = req.headers.get('authorization') || '';
            return await apiCall(auth.replace(/^bearer\s+/i, ''), body);
        }
        if (body.action === 'start') return await start(token, String(body.kind || ''), String(body.target || ''), Number(body.max), body.opts || {});
        if (body.action === 'preview') return await start(token, String(body.kind || ''), String(body.target || ''), Number(body.max), body.opts || {}, true);
        if (body.action === 'status') return await status(token, String(body.id || ''));
        if (body.action === 'list') return await list(token);
        if (body.action === 'name') return await nameLookup(token, body);
        if (body.action === 'contact') return await contact(token, body);
        if (body.action === 'phone') return await phoneLookup(token, body);
        return json({ error: 'unknown action' }, 400);
    } catch (e) {
        return json({ error: 'Something went wrong. Try again in a minute.', detail: String(e).slice(0, 200) }, 500);
    }
});
