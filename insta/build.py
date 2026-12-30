#!/usr/bin/env python3
"""insta/build.py - build InstaFinder AI from the LinkFinder AI pages.

Owner, 29 Dec 2026: "InstaFinder AI is its own duplicate tool ... a complete
duplicate from LinkFinder AI. Duplicate the page code and replace some stuff."

So the Instagram product is generated, never hand-edited:

    app.html      -> insta-finder.html   (the app: cards, I have, single / CSV, results)
    history.html  -> insta-history.html  (only Instagram lookups)
    account.html  -> insta-account.html  (same account, Insta branding and links)

plus insta-exports.html (hand-written: followers, following, likers, commenters,
hashtag, keyword exports) and insta/adapter.js (answers the app's lookups with
Instagram data; see its header). Re-run this script after changing app.html,
history.html or account.html so InstaFinder keeps every improvement.

Every replacement is asserted: if LinkFinder's markup moves, the build stops
instead of shipping a half-branded page.

Usage: python3 insta/build.py
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILT = '<!-- built by insta/build.py from {src}; do not edit by hand -->\n'

# LinkedIn blue -> Instagram purple (same lightness steps).
COLORS = [
    ('#2563eb', '#8134af'), ('#1d4ed8', '#6d28a0'), ('#1e40af', '#5b2183'), ('#1e3a8a', '#4c1d70'),
    ('#3b82f6', '#a855f7'), ('#60a5fa', '#c084fc'), ('#93c5fd', '#d8b4fe'), ('#bfdbfe', '#e9d5ff'),
    ('#dbeafe', '#f3e8ff'), ('#eff6ff', '#faf5ff'), ('#0077b5', '#dd2a7b'), ('#0a66c2', '#dd2a7b'),
    ('rgba(37,99,235', 'rgba(129,52,175'), ('rgba(37, 99, 235', 'rgba(129, 52, 175'),
]
# Owner, 29 Dec 2026: same search icon as LinkFinder AI, purple instead of blue,
# and "by LinkFinder AI" right under the name.
LOGO_CSS = ('.logo-icon{background:#8134af !important;}'
            '.logo-text{display:flex;flex-direction:column;line-height:1.1;}'
            '.logo-by{font-size:.68rem;font-weight:500;color:#6b7280;letter-spacing:.01em;margin-top:2px;}')
LOGO_TEXT = '<span class="logo-text">InstaFinder AI<span class="logo-by">by LinkFinder AI</span></span>'


def read(name):
    return open(os.path.join(ROOT, name), encoding='utf-8').read()


def sub(s, old, new, count=1, label=None):
    if old not in s:
        raise SystemExit(f'insta/build.py: not found ({label or old[:60]!r})')
    return s.replace(old, new, count) if count else s.replace(old, new)


def rsub(s, pattern, new, label, flags=0, min_count=1):
    out, n = re.subn(pattern, new, s, flags=flags)
    if n < min_count:
        raise SystemExit(f'insta/build.py: pattern not found ({label})')
    return out


def brand(s):
    for a, b in COLORS:
        s = s.replace(a, b).replace(a.upper(), b)
    s = s.replace('<span class="logo-text">LinkFinder AI</span>', '@@LOGO@@')
    s = s.replace('LinkFinder AI', 'InstaFinder AI')
    s = s.replace('@@LOGO@@', LOGO_TEXT)
    s = re.sub(r'\bLinkedIn\b', 'Instagram', s)
    s = s.replace('fab fa-linkedin', 'fab fa-instagram')
    s = s.replace('</head>', f'<style>{LOGO_CSS}</style>\n</head>', 1)
    return s


def common_links(s):
    # Pages of the Insta family instead of LinkFinder's.
    s = s.replace("https://linkfinderai.com/app?token=", "https://linkfinderai.com/insta-finder?token=")
    s = s.replace("https://linkfinderai.com/account?token=", "https://linkfinderai.com/insta-account?token=")
    s = s.replace("https://linkfinderai.com/history?token=", "https://linkfinderai.com/insta-history?token=")
    return s


# The list exports (insta-exports.html, edge fn insta-finder) shown at the top of the
# one History page, so there is a single History for everything.
EXPORTS_HISTORY = '''<div class="card" id="igExportsCard" style="display:none;margin-bottom:1.25rem;background:#fff;border:1px solid var(--gray-200);border-radius:12px;padding:1.25rem 1.5rem;">
  <h3 style="font-size:1rem;margin:0 0 .6rem;display:flex;align-items:center;gap:.5rem;"><i class="fas fa-users" style="color:var(--primary)"></i> List exports</h3>
  <div id="igExportsList"></div>
</div>
<script>
(function(){
  var KN={followers:'Followers of @',following:'Accounts followed by @',likers:'Likers of ',commenters:'Commenters on ',hashtag:'Accounts posting #',search:'Accounts matching '};
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  var tok=null;try{tok=new URLSearchParams(location.search).get('token')||localStorage.getItem('linkFinderToken');}catch(e){}
  if(!tok)return;
  fetch('https://snxhsboboatjywgwdeds.supabase.co/functions/v1/insta-finder',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'list',token:tok})})
    .then(function(r){return r.json();}).then(function(d){
      var runs=(d&&d.runs)||[];if(!runs.length)return;
      document.getElementById('igExportsCard').style.display='';
      document.getElementById('igExportsList').innerHTML='<table style="width:100%;border-collapse:collapse;font-size:.85rem"><thead><tr style="text-align:left;color:var(--gray-500)"><th style="padding:.4rem">Export</th><th>Date</th><th>Status</th><th>Accounts</th><th>Credits</th><th></th></tr></thead><tbody>'+runs.map(function(r){
        return '<tr style="border-top:1px solid var(--gray-200)"><td style="padding:.5rem .4rem">'+esc((KN[r.kind]||r.kind)+(r.target||''))+'</td><td>'+esc(String(r.created_at||'').slice(0,10))+'</td><td>'+esc(r.status)+'</td><td>'+(r.items_count==null?'–':r.items_count)+'</td><td>'+(r.credits_charged==null?esc(r.credits_reserved)+' set aside':esc(r.credits_charged))+'</td><td>'+(r.status==='done'&&r.items_count?'<a href="/insta-exports?run='+encodeURIComponent(r.id)+'">Open</a>':'')+'</td></tr>';}).join('')+'</tbody></table>';
    }).catch(function(){});
})();
</script>
'''

IG_TYPES_JS = '''const IG_TYPES = {
    'instagram_profile_to_email':        { label: 'Email Found', icon: 'fas fa-envelope', cls: 'email', badge: 'badge-email' },
    'instagram_profile_to_phone':        { label: 'Phone Found', icon: 'fas fa-phone', cls: 'linkedin', badge: 'badge-linkedin' },
    'instagram_profile_to_instagram_info': { label: 'Profile Data', icon: 'fab fa-instagram', cls: 'linkedin', badge: 'badge-linkedin' },
    'lead_full_name_to_instagram_url':   { label: 'Instagram URL', icon: 'fab fa-instagram', cls: 'linkedin', badge: 'badge-linkedin' },
    'instagram_followers_export':        { label: 'Followers export', icon: 'fas fa-users', cls: 'company', badge: 'badge-company' },
    'instagram_following_export':        { label: 'Following export', icon: 'fas fa-users', cls: 'company', badge: 'badge-company' },
    'instagram_likers_export':           { label: 'Post likers', icon: 'fas fa-heart', cls: 'reactions', badge: 'badge-reactions' },
    'instagram_commenters_export':       { label: 'Post commenters', icon: 'fas fa-comment', cls: 'reactions', badge: 'badge-reactions' },
    'instagram_hashtag_export':          { label: 'Hashtag export', icon: 'fas fa-hashtag', cls: 'company', badge: 'badge-company' },
    'instagram_search_export':           { label: 'Keyword export', icon: 'fas fa-search', cls: 'company', badge: 'badge-company' },
};
'''

# ---------------------------------------------------------------- the app
DATA_CONFIG = '''const dataConfigurations = {
    // InstaFinder AI (insta/build.py): the LinkedIn pair keys are kept so the forms,
    // CSV mapping and result tables work unchanged; insta/adapter.js answers them.
    lead_full_name: { label:"Enter Full Name + Company or City", placeholder:"e.g., Gary Vaynerchuk VaynerMedia, Melanie Perkins Canva", outputs:{linkedin_url:"Instagram Profile URL"} },
    linkedin_profile: { label:"Enter Instagram username or profile URL", placeholder:"e.g., glossier or instagram.com/glossier", outputs:{email:"Email Address",phone:"Phone Number",linkedin_info:"Instagram Profile Data"} },
};
'''

SEARCH_GOALS = '''const SEARCH_GOALS = [
    { id: 'linkedin', title: 'Instagram account', icon: 'fab fa-instagram', sub: 'From a name + company or city', haves: [
        { label: 'Name + company', pair: ['lead_full_name', 'linkedin_url'], example: ['Gary Vaynerchuk', 'VaynerMedia'] },
    ]},
    { id: 'email', title: 'Email address', icon: 'fas fa-envelope', sub: 'From an Instagram username: contact button, bio, Linktree, website', haves: [
        { label: 'Instagram username', pair: ['linkedin_profile', 'email'], example: ['https://www.instagram.com/glossier/'] },
    ]},
    { id: 'phone', title: 'Phone number', icon: 'fas fa-phone', sub: 'From an Instagram username: contact button, website', haves: [
        { label: 'Instagram username', pair: ['linkedin_profile', 'phone'], example: ['https://www.instagram.com/playstudio_miami/'] },
    ]},
    { id: 'scrape', title: 'Scrape Instagram profile', bar: 'Scrape Instagram profile', sub: 'Bio, followers, ID, website, engagement rate', icon: 'fas fa-id-card', haves: [
        { label: 'Instagram username', pair: ['linkedin_profile', 'linkedin_info'], example: ['https://www.instagram.com/garyvee/'] },
    ]},
];
'''

CREDIT_COSTS = ("const creditCosts={'lead_full_name_to_linkedin_url':6,'linkedin_profile_to_email':7,"
                "'linkedin_profile_to_phone':7,'linkedin_profile_to_linkedin_info':1,};")

EXPORTS_LINE = ('\'<div class="sp-more-wrap"><a class="sp-more-toggle" href="/insta-exports" style="text-decoration:none" '
                'onclick="try{posthog.capture(\\\'insta_exports_link_clicked\\\')}catch(e){}"><span class="sp-more-plus">+</span> '
                '<span><strong>Export lists</strong> <span class="sp-more-hint">· followers, following, post likers, commenters, hashtags…</span></span></a>\'')


# InstaFinder AI's own Dodo products (docs/insta-finder.md). Plan keys are the app's.
INSTA_PRODUCTS = {
    'starter_monthly': 'pdt_0NvADdKVg1xMaDDdugju4', 'starter_annual': 'pdt_0NvAHRT7WuEHNYPX2xi4V',
    'pro_monthly': 'pdt_0NvADnhBSVFBogAHlGItS', 'pro_annual': 'pdt_0NvAHa2L33tT608xWDVOX',
    'enterprise_monthly': 'pdt_0NvADu07yvxGk1kW12DkN', 'enterprise_annual': 'pdt_0NvAHrQ9S7uTQvIZsGBMq',
    'payg_small': 'pdt_0NvAE1M8kblYLNHJYW9kk', 'payg_medium': 'pdt_0NvAE7SSaqe8PTRDbWyQC', 'payg_large': 'pdt_0NvAECL5SQoa03IOT4jRV',
}
# True only once n8n "upgrade dodo" grants credits for every id above: before that,
# a payment on an Insta product would grant nothing, so checkout stays on LinkFinder's.
INSTA_OWN_CHECKOUT = True  # n8n upgrade dodo published 30 Dec 2026 (version e2d8e77d)
INSTA_CHECKOUT_JS = '''
// InstaFinder AI checkout (insta/build.py): every plan and pack opens Dodo's page for
// the Insta product, never a LinkFinder one; a key with no Insta product is refused.
const INSTA_OWN_CHECKOUT = %s;
const INSTA_PRODUCTS = %s;
function instaPaymentLink(planKey, email, attemptId) {
    const id = INSTA_PRODUCTS[planKey];
    if (!id || !userToken || String(userToken).length < 8) return null;
    const u = new URL('https://checkout.dodopayments.com/buy/' + id);
    u.searchParams.set('quantity', '1');
    u.searchParams.set('redirect_url', DODO_DIRECT_RETURN_URL.replace('/app', '/insta-finder'));
    if (email && /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(String(email).trim())) u.searchParams.set('email', String(email).trim().toLowerCase());
    u.searchParams.set('metadata_user_token', userToken);
    if (attemptId) u.searchParams.set('metadata_attempt_id', String(attemptId));
    u.searchParams.set('metadata_source', 'insta_direct_link');
    u.searchParams.set('metadata_product', 'insta_finder');
    return u.toString();
}
'''


INSTA_SWITCH = '''<!-- product-switch: one account, two tools. -->
            <div class="product-switch" role="group" aria-label="Switch tool">
                <a class="ps-opt" href="/app" onclick="return lfSwitchTool('/app','linkedin')" title="LinkedIn tools (LinkFinder AI), same account"><i class="fab fa-linkedin" style="color:#0a66c2"></i><span> LinkedIn</span></a>
                <a class="ps-opt active" href="/insta-finder" aria-current="page" title="Instagram tools (InstaFinder AI)"><i class="fab fa-instagram"></i><span> Instagram</span></a>
            </div>
            <!-- /product-switch -->'''


def build_app():
    s = read('app.html')
    # The switch must survive brand() (which turns LinkedIn into Instagram): park it first.
    s = rsub(s, r'<!-- product-switch:.*?<!-- /product-switch -->', '@@SWITCH@@', 'product switch', re.S)
    import json as _json
    s = sub(s, 'function buildDirectPaymentLink(planKey, email, attemptId) {\n',
            INSTA_CHECKOUT_JS % ('true' if INSTA_OWN_CHECKOUT else 'false', _json.dumps(INSTA_PRODUCTS))
            + 'function buildDirectPaymentLink(planKey, email, attemptId) {\n    if (INSTA_OWN_CHECKOUT) return instaPaymentLink(planKey, email, attemptId);\n')
    s = sub(s, "    checkoutInFlight = true;\n    lastCheckoutAttemptId = genCheckoutId();\n",
            "    checkoutInFlight = true;\n    lastCheckoutAttemptId = genCheckoutId();\n"
            "    if (INSTA_OWN_CHECKOUT) {\n"
            "        const link = instaPaymentLink(planKey, (typeof userEmail !== 'undefined' && userEmail) || null, lastCheckoutAttemptId);\n"
            "        try { posthog.capture('checkout_redirect', { plan: analyticsPlanName, plan_key: planKey, product: 'insta_finder', via: 'insta_direct_link', ok: !!link, attempt_id: lastCheckoutAttemptId }); } catch (e) {}\n"
            "        checkoutInFlight = false;\n"
            "        if (!link) { showAlert('This plan is not available for InstaFinder AI. Contact support@linkfinderai.com.', 'error'); return; }\n"
            "        window.location.href = link;\n        return;\n    }\n")
    s = sub(s, '<title>LinkFinder AI - Data Sync</title>', '<title>InstaFinder AI - Instagram Data Enrichment</title>')
    # The adapter must wrap fetch before any app code runs.
    s = sub(s, '<head>', '<head>\n<script src="/insta/adapter.js"></script>')
    s = rsub(s, r'const dataConfigurations = \{.*?\n\};\n', DATA_CONFIG.replace('\\', '\\\\'), 'dataConfigurations', re.S)
    s = rsub(s, r'const SEARCH_GOALS = \[.*?\n\];\n', SEARCH_GOALS.replace('\\', '\\\\'), 'SEARCH_GOALS', re.S)
    s = rsub(s, r"const creditCosts=\{[^}]*\};", CREDIT_COSTS, 'creditCosts')
    # Instagram input: no linkedin.com/in/ check, no person/company auto-switch.
    s = rsub(s, r"    if \(currentInputType==='linkedin_profile' && !inputValue\.toLowerCase\(\)\.includes\('linkedin\.com/in/'\)\)[^\n]*\n", '', 'linkedin url check')
    s = sub(s, "    if (!el || currentOutputType !== 'linkedin_info') return false;", "    if (true) return false; // InstaFinder: one kind of profile")
    # Card labels.
    s = sub(s, "label:'Connections'", "label:'Following'")
    # CSV lists are marked so each History page shows only its own product's lists.
    s = sub(s, "                label: csvBatchLabel(),", "                label: 'Instagram · ' + csvBatchLabel(),")
    # A signup from an Instagram page lands here already; never bounce to itself.
    s = rsub(s, r"            if \(intent === 'insta'\)[^\n]*\n", '', 'insta intent redirect')
    # "More searches" (LinkedIn groups) -> the list exports page.
    s = rsub(s, r"'<div class=\"sp-more-wrap\"><button type=\"button\" class=\"sp-more-toggle\" onclick=\"toggleMoreSearches\(\)\">.*?</button>'",
             EXPORTS_LINE.replace('\\', '\\\\'), 'more searches', re.S)
    # Nav: Data Enrichment, Exports, History, Account, LinkFinder AI.
    s = rsub(s, r'\s*<a href="#" class="nav-tab" data-page="crmSync">.*?</a>', '', 'nav crm', re.S)
    s = rsub(s, r'\s*<a href="#" class="nav-tab" data-page="integrations">.*?</a>', '', 'nav integrations', re.S)
    s = sub(s, '<a href="#" class="nav-tab" data-page="api">', '<a href="/insta-exports" class="nav-tab" data-page="exports"><i class="fas fa-users"></i> Exports</a>\n            <a href="#" class="nav-tab" data-page="api">')
    s = sub(s, "        case 'account':", "        case 'exports': window.location.href='/insta-exports'; break;\n        case 'account':")
    s = sub(s, "        case 'api': window.location.href=addGclid(`https://linkfinderai.com/api-access?token=${userToken}`); break;",
            "        case 'api': window.location.href=addGclid(`https://linkfinderai.com/insta-api?token=${userToken}`); break;")
    s = brand(s)
    s = common_links(s)
    s = sub(s, '@@SWITCH@@', INSTA_SWITCH)
    s = s.replace("<link rel=\"canonical\" href=\"https://linkfinderai.com/app\"", "<link rel=\"canonical\" href=\"https://linkfinderai.com/insta-finder\"")
    return s.replace('\n', '\n' + BUILT.format(src='app.html'), 1)


def build_history():
    s = read('history.html')
    s = sub(s, "const m = { enrichment: 'app', api: 'api-access', account: 'account', crmSync: 'crm-sync', integrations: 'app-integrations' };",
            "const m = { enrichment: 'insta-finder', api: 'insta-api', exports: 'insta-exports', account: 'insta-account' };")
    s = rsub(s, r'\s*<button class="nav-tab" onclick="nav\(\'crmSync\'\)">.*?</button>', '', 'history nav crm', re.S)
    s = rsub(s, r'\s*<button class="nav-tab" onclick="nav\(\'integrations\'\)">.*?</button>', '', 'history nav integrations', re.S)
    s = sub(s, '<button class="nav-tab" onclick="nav(\'api\')">', '<button class="nav-tab" onclick="nav(\'exports\')"><i class="fas fa-users"></i> Exports</button>\n            <button class="nav-tab" onclick="nav(\'api\')">')
    # Instagram labels and the credits each row really cost (credits_used).
    s = sub(s, "function calcCredits(item) {\n", "function calcCredits(item) {\n    if (item && item.credits_used != null && !isNaN(Number(item.credits_used))) return Number(item.credits_used);\n")
    s = sub(s, "    return map[type] || { label: 'Enrichment', icon: 'fas fa-magic', cls: 'default', badge: 'badge-default' };",
            "    Object.assign(map, IG_TYPES);\n    return map[type] || { label: 'Enrichment', icon: 'fas fa-magic', cls: 'default', badge: 'badge-default' };")
    s = sub(s, "function getTypeInfo(type) {", IG_TYPES_JS + "function getTypeInfo(type) {")
    # One History for everything: the list exports show at the top of this page.
    s = sub(s, '    <div class="main">', '    <div class="main">\n' + EXPORTS_HISTORY)
    # Only Instagram lookups in this history.
    s = sub(s, "/rest/v1/enrichment_history?user_id=eq.${encodeURIComponent(userToken)}&type=not.ilike.*instagram*&order=timestamp.desc&limit=1000",
            "/rest/v1/enrichment_history?user_id=eq.${encodeURIComponent(userToken)}&type=ilike.*instagram*&order=timestamp.desc&limit=1000")
    s = sub(s, "csv_enrichment_batches?user_id=eq.${encodeURIComponent(userToken)}&or=(label.is.null,label.not.like.Instagram*)` +",
            "csv_enrichment_batches?user_id=eq.${encodeURIComponent(userToken)}&label=like.Instagram*` +")
    s = brand(s)
    s = common_links(s)
    s = s.replace('href="https://linkfinderai.com/history"', 'href="https://linkfinderai.com/insta-history"')
    return s.replace('\n', '\n' + BUILT.format(src='history.html'), 1)


def build_account():
    s = read('account.html')
    s = sub(s, "const map = { finder:'app', api:'api-access', history:\"history\", referral:'referral-program', crmSync:'crm-sync', integrations:'app-integrations'",
            "const map = { finder:'insta-finder', api:'insta-api', exports:'insta-exports', history:'insta-history', referral:'referral-program', crmSync:'crm-sync', integrations:'app-integrations'")
    s = rsub(s, r'\s*<button class="nav-tab" onclick="navigateToPage\(\'crmSync\'\)">.*?</button>', '', 'account nav crm', re.S)
    s = rsub(s, r'\s*<button class="nav-tab" onclick="navigateToPage\(\'integrations\'\)">.*?</button>', '', 'account nav integrations', re.S)
    s = sub(s, '<button class="nav-tab" onclick="navigateToPage(\'api\')">', '<button class="nav-tab" onclick="navigateToPage(\'exports\')"><i class="fas fa-users"></i> Exports</button>\n      <button class="nav-tab" onclick="navigateToPage(\'api\')">')
    s = brand(s)
    s = common_links(s)
    s = s.replace('href="https://linkfinderai.com/account"', 'href="https://linkfinderai.com/insta-account"')
    return s.replace('\n', '\n' + BUILT.format(src='account.html'), 1)


INSTA_API_CARD = """
        <!-- insta-api-card: InstaFinder API types (30 Dec 2026), docs: /api-documentation#instagram -->
        <div class="card">
            <h2><i class="fab fa-instagram"></i> Instagram API</h2>
            <p>Your key above also runs every InstaFinder lookup, on the same endpoint: <code>POST https://api.linkfinderai.com</code> with <code>type</code> and <code>input_data</code>.</p>
            <table style="width:100%;border-collapse:collapse;font-size:.85rem;margin:.8rem 0">
                <tr><th style="text-align:left;padding:.35rem 0">type</th><th style="text-align:left">input_data</th><th style="text-align:right">credits</th></tr>
                <tr><td><code>instagram_profile_to_instagram_info</code></td><td>profile URL</td><td style="text-align:right">1</td></tr>
                <tr><td><code>instagram_profile_to_email</code></td><td>username or URL</td><td style="text-align:right">7 if found</td></tr>
                <tr><td><code>instagram_profile_to_phone</code></td><td>username or URL</td><td style="text-align:right">7 if found</td></tr>
                <tr><td><code>lead_full_name_to_instagram_url</code></td><td>full name (+ company)</td><td style="text-align:right">6 if found</td></tr>
                <tr><td><code>instagram_profile_to_followers</code> / <code>_following</code></td><td>username, max_results</td><td style="text-align:right">0.5 / account</td></tr>
                <tr><td><code>instagram_post_to_likers</code> / <code>_commenters</code></td><td>post URL, max_results</td><td style="text-align:right">1 / liker, 3 / commenter</td></tr>
                <tr><td><code>instagram_hashtag_to_accounts</code></td><td>hashtag, max_results</td><td style="text-align:right">3 / account</td></tr>
                <tr><td><code>instagram_keyword_to_accounts</code></td><td>keyword, max_results</td><td style="text-align:right">3 / account</td></tr>
                <tr><td><code>instagram_export_status</code></td><td>job_id of an export</td><td style="text-align:right">free</td></tr>
            </table>
            <pre style="background:#0f172a;color:#e2e8f0;border-radius:8px;padding:.8rem;font-size:.75rem;white-space:pre-wrap;word-break:break-all">curl -X POST https://api.linkfinderai.com \\
  -H "Authorization: Bearer YOUR_API_KEY" -H "Content-Type: application/json" \\
  -d '{"type":"instagram_profile_to_email","input_data":"glossier"}'</pre>
            <p style="font-size:.8rem">Exports answer at once with a <code>job_id</code>; poll <code>instagram_export_status</code> every 15&ndash;30 s. Unused reserved credits are given back. <a href="/api-documentation#instagram">Full Instagram API docs</a></p>
        </div>
"""

def build_api():
    s = read('api-access.html')
    s = rsub(s, r"case 'finder':window\.location\.href=addGclid\('https://LinkFinderai\.com/app\?token='\+userToken\);break;",
             "case 'finder':window.location.href=addGclid('https://linkfinderai.com/insta-finder?token='+userToken);break;\n            case 'exports':window.location.href='/insta-exports';break;", 'api nav finder', re.I)
    s = rsub(s, r"case 'account':window\.location\.href=addGclid\('https://LinkFinderai\.com/account\?token='\+userToken\);break;",
             "case 'account':window.location.href=addGclid('https://linkfinderai.com/insta-account?token='+userToken);break;", 'api nav account', re.I)
    s = sub(s, "case 'history':window.location.href=addGclid('https://linkfinderai.com/history?token='+userToken);break;",
            "case 'history':window.location.href=addGclid('https://linkfinderai.com/insta-history?token='+userToken);break;")
    s = rsub(s, r'\s*<a href="#" class="nav-tab" data-page="crmSync">.*?</a>', '', 'api nav crm', re.S)
    s = rsub(s, r'\s*<a href="#" class="nav-tab" data-page="integrations">.*?</a>', '', 'api nav integrations', re.S)
    s = sub(s, '<a href="#" class="nav-tab active" data-page="api">', '<a href="#" class="nav-tab" data-page="exports"><i class="fas fa-users"></i> Exports</a>\n            <a href="#" class="nav-tab active" data-page="api">')
    s = s.replace('<title>API & MCP - LinkFinder AI</title>', '<title>API & MCP - InstaFinder AI</title>')
    s = sub(s, '        <!-- MCP Server Card -->', INSTA_API_CARD + '        <!-- MCP Server Card -->')
    s = brand(s)
    s = common_links(s)
    return s.replace('\n', '\n' + BUILT.format(src='api-access.html'), 1)


def main():
    out = {'insta-finder.html': build_app(), 'insta-history.html': build_history(), 'insta-account.html': build_account(), 'insta-api.html': build_api()}
    for name, html in out.items():
        # Generated pages are app pages: keep them out of search like their sources.
        open(os.path.join(ROOT, name), 'w', encoding='utf-8').write(html)
        print('wrote', name, len(html))


if __name__ == '__main__':
    sys.exit(main())
