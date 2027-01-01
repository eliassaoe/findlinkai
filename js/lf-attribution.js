// Attribution capture for LinkFinder AI.
//
// Every signup in PostHog used to report an unknown UTM source: the marketing
// pages never read the campaign parameters, and `person_profiles: 'identified_only'`
// means an anonymous visitor gets no person properties to hold them either. So a
// campaign could send traffic that signed up and paid, and none of it was
// attributable to anything more specific than a referring domain.
//
// This script runs before the visitor does anything. It reads the campaign
// parameters off the landing URL, keeps both the first and the most recent touch,
// and registers them as PostHog super properties so every subsequent event on
// every page carries them — including signup_success and checkout_payment_success.
//
// First touch is the one that gets credit for discovery and is never overwritten.
// Last touch is refreshed whenever a visitor arrives with new campaign parameters,
// which is what you want for "which ad closed this deal".

(function () {
    'use strict';

    var FIRST_KEY = 'lf_attr_first';
    var LAST_KEY = 'lf_attr_last';

    var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
    // Ad platforms stamp their own click ids; they identify the exact click even
    // when the UTM parameters are missing or were stripped by a redirect.
    var CLICK_ID_KEYS = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid', 'ttclid', 'li_fat_id', 'twclid'];

    function readStore(store, key) {
        try {
            var raw = store.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function writeStore(store, key, value) {
        try {
            store.setItem(key, JSON.stringify(value));
        } catch (e) {}
    }

    function referrerHost() {
        try {
            if (!document.referrer) return null;
            var host = new URL(document.referrer).hostname;
            // A same-site referrer is internal navigation, not an acquisition source.
            return host === window.location.hostname ? null : host;
        } catch (e) {
            return null;
        }
    }

    // Reads the current URL and referrer. Returns null when this page view carries
    // no acquisition signal at all, so internal navigation never overwrites a touch.
    function readCurrentTouch() {
        var params;
        try {
            params = new URLSearchParams(window.location.search);
        } catch (e) {
            return null;
        }

        var touch = {};
        var sawSignal = false;

        UTM_KEYS.concat(CLICK_ID_KEYS).forEach(function (key) {
            var value = params.get(key);
            if (value) {
                touch[key] = value.slice(0, 200);
                sawSignal = true;
            }
        });

        var ref = referrerHost();
        if (ref) {
            touch.referrer_domain = ref;
            sawSignal = true;
        }

        if (!sawSignal) return null;

        touch.landing_page = window.location.pathname;
        touch.landed_at = new Date().toISOString();
        return touch;
    }

    // A visitor who types the URL or opens a bookmark has no signal at all. That
    // is still a real acquisition channel and needs a name, otherwise it silently
    // reappears as "unknown" — the exact problem this file exists to fix.
    function directTouch() {
        return {
            utm_source: '(direct)',
            landing_page: window.location.pathname,
            landed_at: new Date().toISOString()
        };
    }

    function prefixed(touch, prefix) {
        var out = {};
        if (!touch) return out;
        Object.keys(touch).forEach(function (key) {
            out[prefix + key] = touch[key];
        });
        return out;
    }

    var current = readCurrentTouch();

    var first = readStore(window.localStorage, FIRST_KEY);
    if (!first) {
        first = current || directTouch();
        writeStore(window.localStorage, FIRST_KEY, first);
    }

    // Only a page view that actually carries campaign parameters or an external
    // referrer counts as a new touch; otherwise keep whatever this session had.
    var last = current || readStore(window.sessionStorage, LAST_KEY) || first;
    if (current) writeStore(window.sessionStorage, LAST_KEY, current);

    var properties = {};
    Object.assign(properties, prefixed(first, 'first_'));
    Object.assign(properties, prefixed(last, 'last_'));

    // Flat aliases for the two fields worth breaking down by in almost every
    // report, so a query does not have to pick between first_ and last_.
    properties.attribution_source = first.utm_source || first.referrer_domain || '(direct)';
    properties.attribution_campaign = first.utm_campaign || null;

    window.LF_ATTRIBUTION = properties;

    // Exposed for events that are worth stamping explicitly (payments), even
    // though super properties already attach this to everything.
    window.getAttributionProperties = function () {
        return Object.assign({}, window.LF_ATTRIBUTION || {});
    };

    // register() writes into PostHog's own persistence, so every event captured
    // from here on — on this page and every later page — carries attribution.
    // The snippet queues calls made before the SDK finishes loading, so this is
    // safe to run immediately.
    try {
        if (window.posthog && typeof window.posthog.register === 'function') {
            window.posthog.register(properties);
        }
    } catch (e) {}
})();

// ── Segment: agency pricing ─────────────────────────────────────────────────
//
// A visitor is "agency" when they land on any URL with utm_campaign=agency*
// or an email= parameter. Agency visitors see two plans (Pro, Business) plus a
// "Book a custom plan" card; the $49 Starter plan does not exist for them.
//
// Where the segment lives:
//   - before signup: a first-party cookie, segment=agency, 365 days;
//   - after signup:  linkfinderai_users.segment, which is the source of truth.
//     LFSegment.sync(token) copies the cookie onto a NEW account (the database
//     refuses accounts that existed before this shipped, or that already pay)
//     and then rewrites the cookie to whatever the database says, so a login
//     on another device gets agency pricing, and an existing $49 customer who
//     clicks an agency link keeps seeing their own plan.
//
// Keeping Starter out of the page source: the plan is not in any page's HTML.
// It lives in /js/lf-starter-plan.js, which LFSegment.writeStarterScript()
// loads only for visitors who are NOT agency. An agency browser never fetches
// it, so neither the card, the price nor the Dodo product ids reach it.
//
// docs/agency-pricing.md has the whole flow, the tracking plan and the checkout
// worker's server-side refusal.
(function () {
    'use strict';

    var COOKIE = 'segment';
    var AGENCY = 'agency';
    var MAX_AGE = 365 * 24 * 60 * 60;
    var SUPABASE_URL = 'https://snxhsboboatjywgwdeds.supabase.co';
    var SUPABASE_KEY = 'sb_publishable_RKidGRs4ch1ixmRfXoYSww_UsQMSe5w';
    var STARTER_SRC = '/js/lf-starter-plan.js';

    // Paths that are redirect targets inside the product, not landing pages.
    // upgrade-confirmation.html sends every buyer to /app?email=..., which must
    // not make every buyer an agency.
    var INTERNAL_EMAIL_PATHS = /^\/(app|account|upgrade-confirmation|confirmation-signup)(\.html)?\/?$/;

    function readCookie() {
        try {
            var m = document.cookie.match(/(?:^|;\s*)segment=([^;]*)/);
            return m ? decodeURIComponent(m[1]) : null;
        } catch (e) {
            return null;
        }
    }

    function cookieDomain() {
        var host = window.location.hostname;
        return /(^|\.)linkfinderai\.com$/.test(host) ? '; Domain=linkfinderai.com' : '';
    }

    function writeCookie(value, maxAge) {
        try {
            document.cookie = COOKIE + '=' + encodeURIComponent(value)
                + '; Max-Age=' + maxAge + '; Path=/; SameSite=Lax'
                + (window.location.protocol === 'https:' ? '; Secure' : '')
                + cookieDomain();
        } catch (e) {}
    }

    function sameSiteReferrer() {
        try {
            return !!document.referrer && new URL(document.referrer).hostname === window.location.hostname;
        } catch (e) {
            return false;
        }
    }

    // Does THIS page view put the visitor in the agency segment?
    function landedAsAgency() {
        var params;
        try { params = new URLSearchParams(window.location.search); } catch (e) { return false; }
        var campaign = (params.get('utm_campaign') || '').trim().toLowerCase();
        if (campaign.indexOf(AGENCY) === 0) return true;
        // agency.html strips email= off the URL before this file runs, and
        // leaves the address in window.__lfLeadEmail.
        var hasEmail = params.has('email') || !!window.__lfLeadEmail;
        if (!hasEmail) return false;
        if (INTERNAL_EMAIL_PATHS.test(window.location.pathname)) return false;
        if (sameSiteReferrer()) return false;
        return true;
    }

    function tellPosthog(isAgency) {
        try {
            var ph = window.posthog;
            if (!ph) return;
            if (isAgency) {
                // Super property: every event from here on carries it.
                if (typeof ph.register === 'function') ph.register({ segment: AGENCY });
                if (ph.people && typeof ph.people.set === 'function') ph.people.set({ segment: AGENCY });
                else if (typeof ph.setPersonProperties === 'function') ph.setPersonProperties({ segment: AGENCY });
            } else if (typeof ph.unregister === 'function') {
                ph.unregister('segment');
            }
        } catch (e) {}
    }

    var agency = readCookie() === AGENCY;
    if (!agency && landedAsAgency()) {
        writeCookie(AGENCY, MAX_AGE);
        agency = true;
    } else if (agency) {
        // Keep the 365 days rolling from the latest visit.
        writeCookie(AGENCY, MAX_AGE);
    }
    if (agency) tellPosthog(true);

    var starterPromise = null;

    var LFSegment = {
        CUSTOM_PLAN_URL: 'https://calendly.com/hamoureliasse/linkfinder-ai',

        isAgency: function () { return agency; },
        get: function () { return agency ? AGENCY : null; },

        // Agency visitors see the plans under these names (keys are unchanged:
        // `pro` and `enterprise` are the Dodo products and database plan numbers).
        planName: function (key, fallback) {
            if (!agency) return fallback;
            if (key === 'pro') return 'Pro';
            if (key === 'enterprise') return 'Business';
            return fallback;
        },

        // The analytics id of a plan: starter / pro / business.
        planId: function (key) {
            var k = String(key || '').replace(/_(monthly|annual)$/, '');
            if (k === 'enterprise' || k === 'scale') return 'business';
            if (k === 'pro' || k === 'professional') return 'pro';
            if (k === 'starter') return 'starter';
            return k || null;
        },

        // Call synchronously from <head>, right after this file: loads the
        // Starter plan for everyone except agency visitors.
        writeStarterScript: function () {
            if (agency || window.LF_STARTER_PLAN) return;
            document.write('<script src="' + STARTER_SRC + '"><\/script>');
        },

        // The same, after the page has loaded (an account the database says is
        // not agency, in a browser whose cookie said it was).
        loadStarter: function () {
            if (window.LF_STARTER_PLAN) return Promise.resolve(window.LF_STARTER_PLAN);
            if (starterPromise) return starterPromise;
            starterPromise = new Promise(function (resolve) {
                var s = document.createElement('script');
                s.src = STARTER_SRC;
                s.onload = function () { resolve(window.LF_STARTER_PLAN || null); };
                s.onerror = function () { starterPromise = null; resolve(null); };
                document.head.appendChild(s);
            });
            return starterPromise;
        },

        // The database's answer wins. Rewrites the cookie and PostHog to match
        // and reports whether anything changed.
        applyServerSegment: function (segment) {
            var next = segment === AGENCY;
            var changed = next !== agency;
            agency = next;
            if (next) writeCookie(AGENCY, MAX_AGE);
            else writeCookie('', 0);
            tellPosthog(next);
            return changed;
        },

        // For a signed-in account: claims the segment if the cookie carries it
        // (accepted only for a brand-new account), then syncs to the database.
        // Resolves to the account's segment, or undefined if the database could
        // not be reached (the cookie is then left alone).
        sync: function (token) {
            if (!token || typeof token !== 'string' || token.length < 8) return Promise.resolve(undefined);
            return fetch(SUPABASE_URL + '/rest/v1/rpc/claim_user_segment', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    apikey: SUPABASE_KEY,
                    Authorization: 'Bearer ' + SUPABASE_KEY
                },
                body: JSON.stringify({ p_token: token, p_segment: agency ? AGENCY : null })
            })
                .then(function (r) { return r.ok ? r.json() : null; })
                .then(function (d) {
                    if (!d || d.ok !== true) return undefined;
                    var segment = d.segment || null;
                    LFSegment.applyServerSegment(segment);
                    if (d.claimed) {
                        try { window.posthog.capture('segment_claimed', { segment: segment }); } catch (e) {}
                    }
                    return segment;
                })
                .catch(function () { return undefined; });
        }
    };

    window.LFSegment = LFSegment;
})();

// Affiliate program (23 Nov 2026, owner: "people must easily see where the
// affiliate program is"). Two things, on every page that loads this file:
// 1. ?ref=CODE on ANY page (partners link to tool pages, not only the home
//    page): keep it first-touch in the 90-day lf_ref cookie + localStorage, and
//    log one click per code per browser session with the referral worker, so the
//    partner's dashboard counts clicks. The app locks the attribution after signup.
// 2. An "Affiliates" link in the site header menu and the footer.
(function () {
    try {
        var ref = new URLSearchParams(location.search).get('ref');
        if (ref && /^[a-z0-9]{4,32}$/i.test(ref)) {
            if (!/(?:^|;\s*)lf_ref=/.test(document.cookie)) {
                document.cookie = 'lf_ref=' + encodeURIComponent(ref) + '; max-age=' + (90 * 86400) + '; path=/; domain=.linkfinderai.com';
            }
            try { if (!localStorage.getItem('lf_ref')) localStorage.setItem('lf_ref', ref); } catch (e) {}
            var seenKey = 'lf_ref_click_' + ref;
            var seen = false;
            try { seen = !!sessionStorage.getItem(seenKey); sessionStorage.setItem(seenKey, '1'); } catch (e) {}
            if (!seen) { try { fetch('https://referral.hamoureliasse.workers.dev/r/' + encodeURIComponent(ref), { mode: 'no-cors', credentials: 'omit' }); } catch (e) {} }
        }
    } catch (e) {}
    function addLinks() {
        try {
            if (document.querySelector('[data-lf-affiliate-link]')) return;
            // 8 Dec 2026 (owner): never inside the logged-in app (its pages share the tab menu,
            // .nav-tabs .nav-tab: app, API & MCP, CRM Sync, Integrations, History, Account). There the program is offered once,
            // as a card on /app after real use (lfAffiliateCard in app.html). Here it was landing as bare
            // "Affiliates" text in the top-left of the menu.
            if (document.querySelector('.nav-tabs .nav-tab')) return;
            var href = 'https://linkfinderai.com/affiliate';
            var nav = document.querySelector('nav.nav-menu, .nav-menu');
            if (nav && !nav.querySelector('a[href*="/affiliate"]')) {
                var a = document.createElement('a');
                a.href = href; a.textContent = 'Affiliates'; a.setAttribute('data-lf-affiliate-link', 'nav');
                nav.appendChild(a);
            }
            // Most tool pages have no menu, only the logo and the Login / Start buttons.
            var auth = !nav && document.querySelector('header .auth-buttons');
            if (auth && auth.parentElement && !auth.parentElement.querySelector('a[href*="/affiliate"]')) {
                var st = document.createElement('style');
                st.textContent = '.lf-aff-link{color:#4b5563;font-weight:500;font-size:0.9rem;text-decoration:none;margin-left:auto;margin-right:16px;white-space:nowrap}.lf-aff-link:hover{color:#111827}@media(max-width:640px){.lf-aff-link{display:none}}';
                document.head.appendChild(st);
                var h = document.createElement('a');
                h.href = href; h.className = 'lf-aff-link'; h.textContent = 'Affiliates';
                h.setAttribute('data-lf-affiliate-link', 'header');
                auth.parentElement.insertBefore(h, auth);
            }
            var foot = document.querySelector('footer');
            if (foot && !foot.querySelector('a[href*="/affiliate"]')) {
                var lists = foot.querySelectorAll('ul');
                var b = document.createElement('a');
                b.href = href; b.textContent = 'Affiliate program (earn 25%)'; b.setAttribute('data-lf-affiliate-link', 'footer');
                if (lists.length) { var li = document.createElement('li'); li.appendChild(b); lists[0].appendChild(li); }
                else { b.style.marginLeft = '12px'; foot.appendChild(b); }
            }
        } catch (e) {}
    }
    try {
        if (/^\/(app|app-integrations|api-access|crm-sync|history|account|sign-up|log-in|confirmation-signup|affiliate)(\.html)?\/?$/.test(location.pathname)) return;
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addLinks); else addLinks();
    } catch (e) {}
})();

// Black Friday 2026 banner (docs/black-friday-ltd-2026.md). Separate file so
// the 258 pages that load this one get it without being edited; the banner
// script stops itself after 1 Dec 2026, and this loader after that date too.
(function () {
    try {
        if (Date.now() >= Date.parse('2026-12-01T07:59:00Z')) return;
        var s = document.createElement('script');
        s.src = '/js/lf-bf-banner.js?v=20261123';
        s.defer = true;
        (document.head || document.documentElement).appendChild(s);
    } catch (e) {}
})();

// Microsoft Ads UET tag (docs/paid-visibility-rule.md). Loaded for EVERY visitor
// since 20 Nov 2026 (it used to load only after a Microsoft ad click): Microsoft
// remarketing lists only fill from visitors the tag has seen, and the €1,200 promo
// credit has to be spent within 90 days. Conversions are still credited by Microsoft
// only to its own ad clicks, so organic signups do not inflate the ad numbers.
// lf_ms_ad_until still records a Microsoft ad arrival (90 days) for our own reading.
// It uses its own queue name (uetq_lf): 171 pages also hard-code an older UET tag
// (ti 343223134, added Dec 2025, not this account) on the default `uetq`, and two
// tags on one queue would send our conversions to the wrong account.
(function () {
    var TAG_ID = '187299983';
    var KEY = 'lf_ms_ad_until';
    var WINDOW_MS = 90 * 24 * 60 * 60 * 1000;
    var until = 0;
    try { until = Number(window.localStorage.getItem(KEY)) || 0; } catch (e) {}
    try {
        var p = new URLSearchParams(window.location.search);
        if (p.has('msclkid') || String(p.get('utm_source') || '').toLowerCase() === 'bing') {
            until = Date.now() + WINDOW_MS;
            try { window.localStorage.setItem(KEY, String(until)); } catch (e) {}
        }
    } catch (e) {}
    var active = true; // see header: remarketing needs every visitor tagged

    window.lfAdConversion = function (action, valueUsd) {
        if (!active) return;
        try {
            var data = {};
            if (typeof valueUsd === 'number' && valueUsd > 0) {
                data.revenue_value = valueUsd;
                data.currency = 'USD';
            }
            window.uetq_lf = window.uetq_lf || [];
            window.uetq_lf.push('event', action, data);
        } catch (e) {}
    };

    if (!active) return;
    try {
        (function (w, d, t, r, u) {
            var f, n, i;
            w[u] = w[u] || [];
            f = function () {
                var o = { ti: TAG_ID, enableAutoSpaTracking: true };
                o.q = w[u];
                w[u] = new UET(o);
                w[u].push('pageLoad');
            };
            n = d.createElement(t);
            n.src = r;
            n.async = 1;
            n.onload = n.onreadystatechange = function () {
                var s = this.readyState;
                if (!s || s === 'loaded' || s === 'complete') {
                    f();
                    n.onload = n.onreadystatechange = null;
                }
            };
            i = d.getElementsByTagName(t)[0];
            i.parentNode.insertBefore(n, i);
        })(window, document, 'script', 'https://bat.bing.com/bat.js', 'uetq_lf');
    } catch (e) {}
})();

// Meta pixel standard events (docs/paid-visibility-rule.md, "Meta pixel").
// The base pixel (2717863625238535) is pasted in each page and only sends PageView;
// these are the conversion events Meta needs to optimise and to exclude buyers.
// No-op when the page has no pixel. eventID lets Meta deduplicate with a server copy.
window.lfMeta = function (eventName, params, eventId, custom) {
    try {
        if (typeof window.fbq !== 'function') return;
        var opts = eventId ? { eventID: String(eventId) } : undefined;
        window.fbq(custom ? 'trackCustom' : 'track', eventName, params || {}, opts);
    } catch (e) {}
};

// ---- Landing destination (1 Jan 2027, owner: "la personne arrive directement au bon endroit") ----
// A visitor who signs up from a tool page lands on THAT tool, not on the generic app: an Instagram
// likers page opens the likers export, a Sales Navigator page opens Export Leads on the Sales
// Navigator card. The page's destination is remembered (lf_dest, 2 h) and app.html follows it right
// after signup. Already signed in? The page's sign-up buttons go straight to the tool.
// One map for every page, generated or not. docs/landing-destinations.md.
(function () {
    try {
        var IGX = '/insta-exports?tool=', IGF = '/insta-finder?tool=', LS = '/lead-search?src=';
        var D = {
            'export-instagram-followers': IGX + 'followers', 'instagram-follower-scraper': IGX + 'followers',
            'best-instagram-follower-export-tools': IGX + 'followers', 'instagram-followers-export': IGX + 'followers',
            'export-instagram-followers-to-csv': IGX + 'followers', 'instagram-follower-export-tool': IGX + 'followers',
            'export-instagram-following': IGX + 'following', 'instagram-following-export-tool': IGX + 'following',
            'instagram-post-scraper': IGX + 'commenters', 'scrape-instagram-profiles-by-niche': IGX + 'hashtag',
            'instagram-account-scraper': IGF + 'profile', 'instagram-data-scraper': IGF + 'profile', 'instagram-following-export': IGX + 'following',
            'export-instagram-likes': IGX + 'likers', 'instagram-likes-export': IGX + 'likers', 'instagram-likers-scraper': IGX + 'likers',
            'instagram-comment-exporter': IGX + 'commenters', 'instagram-comments-export': IGX + 'commenters', 'instagram-comment-scraper': IGX + 'commenters',
            'instagram-hashtag-scraper': IGX + 'hashtag', 'instagram-hashtag-export': IGX + 'hashtag',
            'instagram-keyword-search': IGX + 'keyword', 'instagram-lead-generation': IGX + 'hashtag',
            'instagram-email-finder': IGF + 'email', 'instagram-email-scraper': IGF + 'email', 'bulk-instagram-email-finder': IGF + 'email',
            'best-instagram-email-finders': IGF + 'email', 'how-to-find-someones-email-on-instagram': IGF + 'email',
            'instagram-phone-number-finder': IGF + 'phone', 'bulk-instagram-phone-number-finder': IGF + 'phone', 'find-instagram-by-phone-number': IGF + 'by_phone',
            'instagram-profile-scraper': IGF + 'profile', 'bulk-instagram-profile-scraper': IGF + 'profile',
            'instagram-account-details-by-url': IGF + 'profile', 'instagram-profile-analyzer': IGF + 'profile', 'instagram-id-finder': IGF + 'profile',
            'instagram-profile-url-finder': IGF + 'name', 'bulk-instagram-profile-url-finder': IGF + 'name',
            'instagram-username-search': IGF + 'name', 'instagram-finder': IGF + 'name', 'linkedin-to-instagram': IGF + 'name',
            'export-sales-navigator-leads': LS + 'sn', 'sales-navigator-scraper': LS + 'sn', 'enrich-sales-navigator-export': LS + 'sn',
            'linkedin-sales-navigator-api': LS + 'sn', 'linkedin-sales-navigator-cost': LS + 'sn', 'sales-navigator-export-tool': LS + 'sn',
            'sales-navigator-to-csv': LS + 'sn', 'sales-navigator-email-finder': LS + 'sn', 'sales-navigator-lead-extractor': LS + 'sn',
            'export-sales-navigator-to-excel': LS + 'sn', 'sales-navigator-without-cookies': LS + 'sn', 'sales-navigator-leads-with-emails': LS + 'sn',
            'export-linkedin-search-results': LS + 'li', 'linkedin-search-scraper': LS + 'li', 'linkedin-search-export': LS + 'li',
            'linkedin-people-search-scraper': LS + 'li', 'scrape-linkedin-search-results': LS + 'li', 'linkedin-lead-extractor': LS + 'li',
            'ai-lead-finder': LS + 'ai', 'lead-finder-ai': LS + 'ai', 'ai-lead-generation-tool': LS + 'ai', 'b2b-lead-lists': LS + 'ai',
            'lead-search-tool': LS + 'ai', 'ai-prospecting-tool': LS + 'ai',
            // 1 Jan 2027, SEO plan 2027 (pages_k_2027_01.py)
            'find-fitness-influencers': IGX + 'influencers', 'find-fashion-influencers': IGX + 'influencers', 'find-beauty-influencers': IGX + 'influencers',
            'find-travel-influencers': IGX + 'influencers', 'find-food-influencers': IGX + 'influencers', 'find-pet-influencers': IGX + 'influencers',
            'find-mom-influencers': IGX + 'influencers', 'find-local-influencers': IGX + 'influencers', 'find-micro-influencers': IGX + 'influencers',
            'find-instagram-influencers': IGX + 'influencers', 'instagram-influencer-search': IGX + 'influencers', 'influencer-email-list': IGX + 'influencers',
            'influencer-outreach-email-template': IGX + 'hashtag', 'modash-alternative': IGX + 'influencers', 'influencers-club-alternative': IGX + 'influencers',
            'instagram-reel-scraper': IGX + 'reels',
            'instagram-following-list': IGX + 'following', 'instagram-followers-list': IGX + 'followers',
            'best-b2b-lead-scraper': LS + 'ai', 'b2b-lead-generation-tool': LS + 'ai', 'apollo-alternatives': LS + 'ai',
            'linkedin-sales-navigator-alternatives': LS + 'ai',
            'export-linkedin-connections': '/app?action=bulk&pair=linkedin_profile__email'
        };
        var slug = location.pathname.replace(/^\/+|\.html$|\/+$/g, '');
        var APP = /^(app|sign-up|signup|login|lead-search|insta-[a-z-]+|account|auth[a-z-]*|redeem[a-z-]*|talk-to-sales)$/;
        var dest = D[slug] || (document.body && document.body.getAttribute('data-lf-dest')) || null;
        if (dest && /^\/(insta-exports|insta-finder|lead-search|app)(\?[A-Za-z0-9=&%._-]*)?$/.test(dest)) {
            localStorage.setItem('lf_dest', JSON.stringify({ url: dest, ts: Date.now(), from: slug }));
            var signedIn = !!(localStorage.getItem('linkFinderToken') || localStorage.getItem('lf_token_backup'));
            if (!signedIn && !localStorage.getItem('lf_intent')) localStorage.setItem('lf_intent', 'dest');
            if (signedIn) {
                var fix = function () {
                    var a = document.querySelectorAll('a[href*="/sign-up"]');
                    for (var i = 0; i < a.length; i++) a[i].setAttribute('href', dest);
                };
                if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fix); else fix();
            }
        } else if (!APP.test(slug)) {
            // A page with no tool of its own: forget an older page's destination, unless a signup is under way.
            var o = JSON.parse(localStorage.getItem('lf_dest') || 'null');
            if (o && Date.now() - (o.ts || 0) > 10 * 60 * 1000) localStorage.removeItem('lf_dest');
        }
    } catch (e) {}
})();

// Used by app.html right after signup: the remembered tool page, or null.
window.lfTakeDest = function () {
    try {
        var o = JSON.parse(localStorage.getItem('lf_dest') || 'null');
        localStorage.removeItem('lf_dest');
        if (o && o.url && Date.now() - (o.ts || 0) < 2 * 3600 * 1000 &&
            /^\/(insta-exports|insta-finder|lead-search|app)(\?[A-Za-z0-9=&%._-]*)?$/.test(o.url)) return o;
    } catch (e) {}
    return null;
};
