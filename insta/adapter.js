// InstaFinder AI adapter (29 Dec 2026). Loaded first on the pages built by
// insta/build.py from the LinkFinder AI app. The app code is unchanged: it still
// posts {type, input_data, token, is_bulk} to the linkfinderapp worker. This file
// intercepts those calls and answers them with Instagram data, in the shapes the
// app already renders:
//
//   lead_full_name_to_linkedin_url    -> name + company -> Instagram URL      (edge fn insta-finder, action name, 6 credits if found)
//   linkedin_profile_to_email         -> username -> email (contact button,   (edge fn, action contact, 7 credits if found)
//                                        bio, Linktree, website)
//   linkedin_profile_to_phone         -> username -> phone                    (edge fn, action contact, 7 credits if found)
//   linkedin_profile_to_linkedin_info -> username -> profile card            (n8n instagram_profile_to_instagram_info, 1 credit)
//   company_name_to_linkedin_url      -> business phone number -> Instagram  (edge fn, action phone, 10 credits if found)
//
// The pair keys stay the LinkedIn ones on purpose: that reuses the app's forms,
// CSV column mapping and result tables as they are. docs/insta-finder.md.
(function () {
    'use strict';
    var APP_WORKER = 'https://linkfinderapp.hamoureliasse.workers.dev/';
    var FN = 'https://snxhsboboatjywgwdeds.supabase.co/functions/v1/insta-finder';
    var realFetch = window.fetch.bind(window);
    window.LF_PRODUCT = 'insta';

    function handleOf(v) {
        v = String(v || '').trim();
        var m = v.match(/instagram\.com\/(?!p\/|reel\/|stories\/|explore\/)([A-Za-z0-9._]{1,30})/i);
        if (m) return m[1].toLowerCase();
        v = v.replace(/^@/, '').replace(/\/+$/, '');
        return /^[A-Za-z0-9._]{1,30}$/.test(v) ? v.toLowerCase() : '';
    }
    window.lfIgHandle = handleOf;
    function respond(status, body) {
        return Promise.resolve(new Response(JSON.stringify(body), { status: status, headers: { 'Content-Type': 'application/json' } }));
    }
    function fn(body) {
        return realFetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
            .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, data: d }; }); });
    }
    function credits403() { return respond(403, { code: 403, message: 'Not enough credits' }); }

    // "Name · Company · City · Title" (lfLiNameInput) or "First Last Company".
    function nameParts(p) {
        var raw = String(p.input_data || '');
        var parts = raw.indexOf('·') >= 0 ? raw.split('·').map(function (s) { return s.trim(); }) : [raw.trim()];
        var full = (parts[0] || '').trim(), company = parts[1] || '', city = parts[2] || '';
        var first = p.first_name || '', last = p.last_name || '';
        if (!first && !last) {
            var w = full.split(/\s+/);
            first = w.shift() || '';
            if (!company && w.length > 1) { last = w.shift() || ''; company = w.join(' '); } else { last = w.join(' '); }
        }
        return { first: first, last: last, company: company, location: city };
    }

    // Instagram profile -> the fields buildLinkedInPersonCardHTML shows.
    function asCard(o, h) {
        var bio = String(o.biography || '');
        var posts = (o.latestPosts || []).filter(function (x) { return x && x.likesCount >= 0; });
        var rate = '';
        if (posts.length && o.followersCount) {
            var t = 0; posts.forEach(function (x) { t += (x.likesCount || 0) + (x.commentsCount || 0); });
            rate = (t / posts.length / o.followersCount * 100).toFixed(2) + '%';
        }
        return {
            name: o.fullName || o.username,
            headline: bio.split('\n')[0] || (o.businessCategoryName || ''),
            about: bio + (rate ? '\n\nEngagement rate: ' + rate + ' over the last ' + posts.length + ' posts' : '') + (o.postsCount != null ? '\nPosts: ' + o.postsCount : '') + (o.id ? '\nInstagram ID: ' + o.id : ''),
            profilePic: o.profilePicUrlHD || o.profilePicUrl || '',
            followers: o.followersCount,
            connections: o.followsCount,
            industry: o.businessCategoryName || '',
            website: o.externalUrl || '',
            linkedinUrl: 'https://www.instagram.com/' + (o.username || h) + '/',
            idPremium: !!o.verified,
            jobTitle: o.isBusinessAccount ? 'Business account' : '',
            experiences: [], education: [],
            instagram_id: o.id || '', posts: o.postsCount, engagement_rate: rate, is_private: !!o.private, is_business: !!o.isBusinessAccount
        };
    }

    function handle(p) {
        var type = p.type;
        if (type === 'lead_full_name_to_linkedin_url') {
            var n = nameParts(p);
            return fn({ action: 'name', token: p.token, first_name: n.first, last_name: n.last, company: n.company, location: n.location }).then(function (x) {
                if (x.status === 402) return credits403();
                var url = x.data && x.data.instagram_url;
                return url ? respond(200, { result: url }) : respond(200, { result: '' });
            });
        }
        if (type === 'company_name_to_linkedin_url') {
            return fn({ action: 'phone', token: p.token, phone: String(p.input_data || '') }).then(function (x) {
                if (x.status === 402) return credits403();
                var url = x.data && x.data.instagram_url;
                return respond(200, url ? { result: url, website: x.data.website || '' } : { result: '' });
            });
        }
        if (type === 'linkedin_profile_to_email' || type === 'linkedin_profile_to_phone') {
            var h = handleOf(p.input_data);
            if (!h) return respond(200, { result: '' });
            var want = type === 'linkedin_profile_to_phone' ? 'phone' : 'email';
            return fn({ action: 'contact', token: p.token, username: h, want: want }).then(function (x) {
                if (x.status === 402) return credits403();
                var d = x.data || {};
                var v = want === 'phone' ? d.phone : d.email;
                return respond(200, v ? { result: v, all: want === 'phone' ? d.phones : d.emails, source: d.email_source, phone: d.phone, email: d.email } : { result: '' });
            });
        }
        if (type === 'linkedin_profile_to_linkedin_info') {
            var hh = handleOf(p.input_data);
            if (!hh) return respond(200, { result: '' });
            return realFetch(APP_WORKER, { method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: 'instagram_profile_to_instagram_info', input_data: 'https://www.instagram.com/' + hh + '/', output_type: 'instagram_info', token: p.token, is_bulk: !!p.is_bulk }) })
                .then(function (r) {
                    if (r.status === 403) return credits403();
                    return r.json().catch(function () { return null; }).then(function (d) {
                        var o = Array.isArray(d) ? d[0] : d; if (o && o.data && !o.username) o = o.data;
                        return o && o.username ? respond(200, asCard(o, hh)) : respond(200, { result: '' });
                    });
                });
        }
        return respond(200, { result: '', message: 'Not available in InstaFinder AI' });
    }

    // Deep links from the Instagram pages: /insta-finder?tool=email|phone|profile|name&q=<handle>
    // (js/lf-ig-widget.js, instagram-email-finder.html) open that search pre-filled.
    try {
        var qp = new URLSearchParams(location.search), tool = qp.get('tool'), q = qp.get('q');
        var pairs = { email: ['linkedin_profile', 'email'], phone: ['linkedin_profile', 'phone'], profile: ['linkedin_profile', 'linkedin_info'], name: ['lead_full_name', 'linkedin_url'], by_phone: ['company_name', 'linkedin_url'] };
        if (tool && /^(followers|following|likers|likes|commenters|comments|hashtag|keyword|search|export|influencers|influencer|reels|reel)$/.test(tool)) location.replace('/insta-exports' + location.search);
        else if (tool && pairs[tool]) {
            var tries = 0, t = setInterval(function () {
                if (typeof window.quickStart === 'function' && document.readyState === 'complete') {
                    clearInterval(t);
                    var h = tool === 'by_phone' ? '' : handleOf(q);
                    window.quickStart(pairs[tool][0], pairs[tool][1], tool === 'by_phone' ? (q || undefined) : (h ? 'https://www.instagram.com/' + h + '/' : undefined), undefined, false);
                } else if (++tries > 40) clearInterval(t);
            }, 250);
        }
    } catch (e) { /* no deep link */ }

    window.fetch = function (input, init) {
        try {
            var url = typeof input === 'string' ? input : (input && input.url) || '';
            if (url.indexOf(APP_WORKER) === 0 && init && init.body) {
                var p = JSON.parse(init.body);
                if (p && p.type && p.type.indexOf('instagram_') !== 0) return handle(p);
            }
        } catch (e) { /* fall through to the real request */ }
        return realFetch(input, init);
    };
})();
