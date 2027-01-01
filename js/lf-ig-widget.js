// Instagram lookup widget for the InstaFinder AI page cluster (29 Dec 2026).
//
// One widget, several jobs, so every Instagram page offers a real tool instead of
// a link: <div data-lf-ig data-mode="details|id|email|analyzer"></div>.
// It reads the public profile through the free-tools worker (type
// instagram_profile_to_instagram_info, the same Apify-backed branch the app and
// API use), gives one free lookup per browser, then sends the visitor to sign up
// with intent=insta, which app.html routes to /insta-finder. Signed-in visitors
// go straight to /insta-finder with the username filled in.
//
// Needs /js/lf-tools-key.js (window.LF_API_KEY) loaded first.
(function () {
    'use strict';
    var FREE = 'https://linkfinder-free-tools.hamoureliasse.workers.dev/';
    var FREE_KEY = 'lf_ig_free_used';
    var G = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
    var SOCIAL = /linktr\.ee|instagram\.com|facebook\.com|tiktok\.com|youtube\.com|beacons\.ai|bio\.link|lnk\.bio|linkin\.bio|taplink/i;

    try { localStorage.setItem('lf_intent', 'insta'); } catch (e) {}

    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function num(n) { return n == null || isNaN(Number(n)) ? '-' : Number(n).toLocaleString('en-US'); }
    function track(e, p) { try { window.posthog && posthog.capture(e, Object.assign({ tool: 'instagram_widget' }, p || {})); } catch (x) {} }

    function handleOf(v) {
        v = String(v || '').trim();
        var m = v.match(/instagram\.com\/(?!p\/|reel\/|stories\/|explore\/)([A-Za-z0-9._]{1,30})/i);
        if (m) return m[1].toLowerCase();
        v = v.replace(/^@/, '');
        return /^[A-Za-z0-9._]{1,30}$/.test(v) ? v.toLowerCase() : '';
    }
    function emailsIn(t) {
        var out = [];
        (String(t || '').match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).forEach(function (e) {
            e = e.replace(/\.$/, '').toLowerCase(); if (out.indexOf(e) < 0) out.push(e);
        });
        return out;
    }
    // Engagement from the latest posts the profile returns (usually 12).
    function engagement(p) {
        var posts = (p.latestPosts || []).filter(function (x) { return x && x.likesCount != null && x.likesCount >= 0; });
        if (!posts.length || !p.followersCount) return null;
        var likes = 0, comments = 0;
        posts.forEach(function (x) { likes += x.likesCount || 0; comments += x.commentsCount || 0; });
        var avgL = likes / posts.length, avgC = comments / posts.length;
        var days = null;
        var ts = posts.map(function (x) { return Date.parse(x.timestamp); }).filter(function (t) { return !isNaN(t); }).sort();
        if (ts.length > 1) days = (ts[ts.length - 1] - ts[0]) / 864e5 / (ts.length - 1);
        return { posts: posts.length, avgLikes: avgL, avgComments: avgC, rate: (avgL + avgC) / p.followersCount * 100, daysBetween: days };
    }
    function call(body) {
        return fetch(FREE, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-API-Secret': window.LF_API_KEY }, body: JSON.stringify(body) })
            .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { status: r.status, data: d }; }); });
    }

    var COPY = {
        details: { ph: 'Instagram username or profile URL, e.g. nike', btn: 'Search', tool: 'profile' },
        id: { ph: 'Instagram username, e.g. nike', btn: 'Find Instagram ID', tool: 'profile' },
        email: { ph: 'Instagram username or profile URL', btn: 'Find email', tool: 'email' },
        analyzer: { ph: 'Instagram username, e.g. glossier', btn: 'Analyze account', tool: 'profile' }
    };

    function mount(el) {
        var mode = COPY[el.getAttribute('data-mode')] ? el.getAttribute('data-mode') : 'details';
        var c = COPY[mode];
        el.innerHTML =
            '<style>.lfig{font-family:Inter,-apple-system,BlinkMacSystemFont,sans-serif;background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:1.1rem;box-shadow:0 4px 18px rgba(0,0,0,.05);max-width:720px;margin:1.25rem auto 0;text-align:left}' +
            '.lfig__go{display:flex;gap:.6rem}.lfig input{flex:1;border:1px solid #d1d5db;border-radius:10px;padding:.8rem .95rem;font:400 1rem Inter,sans-serif;min-width:0}' +
            '.lfig button{border:0;border-radius:10px;padding:.8rem 1.15rem;font:600 1rem Inter,sans-serif;color:#fff;cursor:pointer;white-space:nowrap;background:linear-gradient(135deg,#f58529,#dd2a7b 50%,#8134af)}.lfig button:disabled{opacity:.6}' +
            '.lfig__note{font-size:.8rem;color:#6b7280;margin:.5rem 0 0}.lfig__out{margin-top:.9rem;font-size:.93rem;line-height:1.5;color:#111827}' +
            '.lfig__box{border-radius:12px;padding:.9rem 1rem;background:#f9fafb}.lfig__box--no{background:#fef2f2;color:#7f1d1d}' +
            '.lfig dl{display:grid;grid-template-columns:150px 1fr;gap:.3rem .8rem;margin:.5rem 0 0}.lfig dt{color:#6b7280}.lfig dd{margin:0;word-break:break-word}' +
            '.lfig__cta{display:inline-block;margin-top:.8rem;padding:.6rem 1rem;border-radius:10px;background:#111827;color:#fff!important;text-decoration:none;font-weight:600}' +
            '.lfig__box--gate{background:#fff;border:1px solid #e5e7eb;text-align:center;padding:1.3rem}.lfig__gh{font-size:1.25rem;font-weight:700;color:#111827;margin-bottom:.4rem}.lfig__box--gate p{color:#4b5563;margin:0 0 1rem}' +
            '.lfig__next{margin:1rem 0 .7rem;padding-top:.8rem;border-top:1px solid #e5e7eb;color:#374151}' +
            '.lfig__google{display:flex;align-items:center;justify-content:center;gap:.6rem;background:#2563eb;color:#fff!important;padding:.9rem;border-radius:8px;font-weight:600;text-decoration:none;max-width:360px;margin:0 auto .6rem}' +
            '.lfig__g{display:inline-flex;background:#fff;border-radius:4px;padding:3px}.lfig__email{display:block;text-align:center;color:#2563eb;font-weight:500;font-size:.9rem;text-decoration:none}.lfig__fine{font-size:.75rem!important;color:#9ca3af!important;margin:.6rem 0 0!important}' +
            '@media(max-width:600px){.lfig__go{flex-direction:column}.lfig dl{grid-template-columns:1fr}}</style>' +
            '<div class="lfig"><div class="lfig__go"><input type="text" aria-label="Instagram username" placeholder="' + esc(c.ph) + '"><button type="button">' + esc(c.btn) + '</button></div>' +
            '<p class="lfig__note">Public data only. 1 free lookup, then a free <a href="/insta-finder">InstaFinder AI</a> account.</p><div class="lfig__out"></div></div>';
        var input = el.querySelector('input'), btn = el.querySelector('button'), out = el.querySelector('.lfig__out');
        function show(html, bad, gate) { out.innerHTML = '<div class="lfig__box' + (bad ? ' lfig__box--no' : '') + (gate ? ' lfig__box--gate' : '') + '">' + html + '</div>'; }
        // Same gate as the LinkFinder tool pages (docs/gate-google-first.md): Google first, one click to the account
        // picker, email one link below. intent=insta sends the new account to /insta-finder.
        function googleBtn(where) {
            return '<a class="lfig__google" href="/sign-up?google=1&source=gate&intent=insta" onclick="try{posthog.capture(\'' + (where === 'gate' ? 'widget_gate_signup_clicked' : 'widget_result_cta_clicked') + '\',{tool:\'instagram_widget\',method:\'google\'})}catch(e){}">' +
                '<span class="lfig__g">' + G + '</span>Continue with Google</a>';
        }
        function gateHtml() {
            return '<div class="lfig__gh">That one was on us</div><p>Create a free account to keep going: credits to spend straight away, whole lists at once, ' +
                'followers, likers and hashtag exports, emails and phone numbers. No card needed.</p>' + googleBtn('gate') +
                '<a class="lfig__email" href="/sign-up?intent=insta" onclick="try{posthog.capture(\'widget_gate_signup_clicked\',{tool:\'instagram_widget\',method:\'email\'})}catch(e){}">or sign up with email</a>' +
                '<p class="lfig__fine">Free to start · No credit card required</p>';
        }

        function run() {
            var h = handleOf(input.value);
            if (!h) { show('Enter an Instagram username like <b>nike</b>, or a profile URL.', true); return; }
            var signed = false; try { signed = !!localStorage.getItem('linkFinderToken'); } catch (e) {}
            if (signed) { location.href = '/insta-finder?tool=' + c.tool + '&q=' + encodeURIComponent(h); return; }
            var used = 0; try { used = parseInt(localStorage.getItem(FREE_KEY) || '0', 10) || 0; } catch (e) {}
            if (used >= (window.LF_FREE_LOOKUPS || 1)) {
                track('widget_gate_shown', { mode: mode });
                show(gateHtml(), false, true);
                return;
            }
            btn.disabled = true; show('Reading @' + esc(h) + '…');
            track('widget_cta_clicked', { mode: mode });
            call({ type: 'instagram_profile_to_instagram_info', input_data: 'https://www.instagram.com/' + h + '/' }).then(function (r) {
                if (r.status === 429) { show('Too many searches in a row. Wait a minute and try again.', true); return; }
                var p = Array.isArray(r.data) ? r.data[0] : r.data;
                if (p && p.data && !p.username) p = p.data;
                if (!p || !p.username) { show('No public Instagram account found for @' + esc(h) + '. Check the spelling.', true); track('widget_result_shown', { mode: mode, found: false }); return; }
                try { localStorage.setItem(FREE_KEY, String(used + 1)); } catch (e) {}
                var site = p.externalUrl || '';
                var emails = emailsIn(p.biography).map(function (e) { return [e, 'bio']; });
                var needSite = mode === 'email' && !emails.length && site && !SOCIAL.test(site);
                return (needSite ? call({ type: 'website_email_extractor', website_url: site }).then(function (w) {
                    var d = w.data || {};
                    [].concat(d.email || [], d.emails || []).filter(Boolean).forEach(function (e) { e = String(e).toLowerCase(); if (!emails.some(function (x) { return x[0] === e; })) emails.push([e, 'website']); });
                }).catch(function () {}) : Promise.resolve()).then(function () {
                    var eg = engagement(p);
                    var rows = '<dt>Account</dt><dd><a href="https://www.instagram.com/' + esc(p.username) + '/" target="_blank" rel="noopener">@' + esc(p.username) + '</a>' + (p.fullName ? ' · ' + esc(p.fullName) : '') + (p.verified ? ' · verified' : '') + (p.private ? ' · private' : '') + '</dd>';
                    if (mode === 'id' || mode === 'details') rows += '<dt>Instagram ID</dt><dd><b>' + esc(p.id || '-') + '</b></dd>';
                    rows += '<dt>Followers</dt><dd>' + num(p.followersCount) + ' (following ' + num(p.followsCount) + ', ' + num(p.postsCount) + ' posts)</dd>';
                    if (mode === 'analyzer' && eg) {
                        rows += '<dt>Engagement rate</dt><dd><b>' + eg.rate.toFixed(2) + '%</b> over the last ' + eg.posts + ' posts</dd>' +
                            '<dt>Average per post</dt><dd>' + num(Math.round(eg.avgLikes)) + ' likes, ' + num(Math.round(eg.avgComments)) + ' comments</dd>' +
                            (eg.daysBetween != null ? '<dt>Posting rhythm</dt><dd>about one post every ' + (eg.daysBetween < 1 ? 'day or more often' : Math.round(eg.daysBetween) + ' day' + (Math.round(eg.daysBetween) === 1 ? '' : 's')) + '</dd>' : '');
                    }
                    rows += '<dt>Business account</dt><dd>' + (p.isBusinessAccount ? 'yes' + (p.businessCategoryName ? ' (' + esc(p.businessCategoryName) + ')' : '') : 'no') + '</dd>';
                    if (site) rows += '<dt>Website</dt><dd>' + esc(site) + '</dd>';
                    if (mode === 'email') rows += '<dt>Email</dt><dd>' + (emails.length ? emails.map(function (x) { return '<b>' + esc(x[0]) + '</b> (' + x[1] + ')'; }).join('<br>') : 'no public email in the bio' + (needSite ? ' or on the website' : '')) + '</dd>';
                    if (p.biography && mode !== 'id') rows += '<dt>Bio</dt><dd>' + esc(p.biography).replace(/\n/g, '<br>') + '</dd>';
                    show('<dl>' + rows + '</dl><div class="lfig__next"><b>Want this for a whole list?</b> InstaFinder AI runs hundreds of accounts at once, exports followers, likers and hashtags, and finds emails and phone numbers.</div>' + googleBtn('result') + '<a class="lfig__email" href="/sign-up?intent=insta" onclick="try{posthog.capture(\'widget_result_cta_clicked\',{tool:\'instagram_widget\',method:\'email\'})}catch(e){}">or sign up with email</a>');
                    track('widget_result_shown', { mode: mode, found: true, email_found: mode === 'email' ? emails.length > 0 : undefined });
                });
            }).catch(function () { show('Something went wrong. Try again in a moment.', true); }).then(function () { btn.disabled = false; });
        }
        btn.addEventListener('click', run);
        input.addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
    }

    function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-lf-ig]'), mount); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
