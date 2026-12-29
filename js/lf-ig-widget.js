// Instagram lookup widget for the Insta Finder AI page cluster (29 Dec 2026).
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
            '@media(max-width:600px){.lfig__go{flex-direction:column}.lfig dl{grid-template-columns:1fr}}</style>' +
            '<div class="lfig"><div class="lfig__go"><input type="text" aria-label="Instagram username" placeholder="' + esc(c.ph) + '"><button type="button">' + esc(c.btn) + '</button></div>' +
            '<p class="lfig__note">Public data only. 1 free lookup, then a free <a href="/insta-finder">Insta Finder AI</a> account.</p><div class="lfig__out"></div></div>';
        var input = el.querySelector('input'), btn = el.querySelector('button'), out = el.querySelector('.lfig__out');
        function show(html, bad) { out.innerHTML = '<div class="lfig__box' + (bad ? ' lfig__box--no' : '') + '">' + html + '</div>'; }

        function run() {
            var h = handleOf(input.value);
            if (!h) { show('Enter an Instagram username like <b>nike</b>, or a profile URL.', true); return; }
            var signed = false; try { signed = !!localStorage.getItem('linkFinderToken'); } catch (e) {}
            if (signed) { location.href = '/insta-finder?tool=' + c.tool + '&q=' + encodeURIComponent(h); return; }
            var used = 0; try { used = parseInt(localStorage.getItem(FREE_KEY) || '0', 10) || 0; } catch (e) {}
            if (used >= (window.LF_FREE_LOOKUPS || 1)) {
                track('widget_gate_shown', { mode: mode });
                show('That one was on us. Create a free account to keep going, with credits to spend straight away and bulk lists.<br><a class="lfig__cta" href="/sign-up?intent=insta" onclick="try{posthog.capture(\'widget_gate_signup_clicked\',{tool:\'instagram_widget\'})}catch(e){}">Create a free account</a>');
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
                    show('<dl>' + rows + '</dl><a class="lfig__cta" href="/sign-up?intent=insta" onclick="try{posthog.capture(\'widget_result_cta_clicked\',{tool:\'instagram_widget\'})}catch(e){}">Run a whole list in Insta Finder AI →</a>');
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
