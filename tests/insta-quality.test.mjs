// Pins the Insta Finder AI quality layer (supabase/functions/insta-finder/index.ts):
// junk emails dropped, obfuscated bios read, phones normalised, and the name backup
// search never picks the wrong person. docs/insta-finder.md "Quality".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

globalThis.Deno = { env: { get: () => 'x' }, serve: () => {} };
const out = join(mkdtempSync(join(tmpdir(), 'igq-')), 'f.mjs');
writeFileSync(out, stripTypeScriptTypes(readFileSync('supabase/functions/insta-finder/index.ts', 'utf8')));
const m = await import(out);

test('obfuscated bio emails are read', () => {
    assert.deepEqual(m.emailsIn('collabs: jane [at] gmail [dot] com'), ['jane@gmail.com']);
    assert.deepEqual(m.emailsIn('jane (at) studio.co'), ['jane@studio.co']);
    assert.deepEqual(m.emailsIn('email me: jane at gmail dot com'), ['jane@gmail.com']);
});

test('junk addresses are dropped', () => {
    assert.deepEqual(m.cleanEmails(['logo@2x.png', 'you@example.com', 'noreply@shop.com', 'a@sentry.io', 'Hello@Brand.com.']), ['hello@brand.com']);
});

test('phones are normalised and fakes refused', () => {
    assert.equal(m.cleanPhone('+1 (415) 555-0134'), '+14155550134');
    assert.equal(m.cleanPhone('0000000'), null);
    assert.equal(m.cleanPhone('12'), null);
});

test('backup search needs first and last name, company breaks ties', () => {
    const rows = [
        { username: 'janedoe_art', fullName: 'Jane Doe', biography: 'painter', followersCount: 900 },
        { username: 'jane.doe', fullName: 'Jane Doe', biography: 'Head of growth at Acme', followersCount: 300 },
        { username: 'janet', fullName: 'Janet Doering', followersCount: 50000 },
    ];
    assert.equal(m.pickPerson(rows, 'Jane', 'Doe', 'Acme'), 'jane.doe');
    assert.equal(m.pickPerson(rows, 'Jane', 'Doe', 'Globex'), null, 'company given, two matches, none mention it');
    assert.equal(m.pickPerson([rows[0]], 'Jane', 'Doe', 'Globex'), 'janedoe_art', 'single unambiguous match');
    assert.equal(m.pickPerson(rows, 'Janet', 'Smith', ''), null);
});

test('a look-alike account from the first search is refused', () => {
    assert.equal(m.matchesPerson({ username: 'nobody.zxcz', fullName: 'nobody' }, 'Zzqq', 'Nobodyxx', ''), false);
    assert.equal(m.matchesPerson({ username: 'garyvee', fullName: 'Gary Vaynerchuk' }, 'Gary', 'Vaynerchuk', ''), true);
    assert.equal(m.matchesPerson({ username: 'nourishmovelove', fullName: 'Nourish Move Love', biography: 'Lindsey Bomgren, NASM CPT' }, 'Lindsey', 'Bomgren', 'Nourish Move Love'), true);
    assert.equal(m.matchesPerson({ username: 'nourishmovelove', fullName: 'Nourish Move Love', biography: 'workouts' }, 'Lindsey', 'Bomgren', 'Nourish Move Love'), false);
});

test('hyphenated display names still match', () => {
    assert.equal(m.matchesPerson({ username: 'garyvee', fullName: 'Gary Vay-Ner-Chuk' }, 'Gary', 'Vaynerchuk', ''), true);
    assert.equal(m.pickPerson([
        { username: 'garyvaynerchuk', fullName: 'Gary Vaynerchuk Fan', followersCount: 2000 },
        { username: 'garyvee', fullName: 'Gary Vay-Ner-Chuk', verified: true, followersCount: 12568265 },
    ], 'Gary', 'Vaynerchuk', ''), 'garyvee');
});

// Public API (30 Dec 2026): the key shown in the app decodes to the account token.
test('API key decodes like lfApiKey() in app.html', () => {
    const enc = (t) => [...t].map((c) => (c.charCodeAt(0) + 7).toString(16).padStart(2, '0')).join('Z');
    assert.equal(m.apiKeyToToken(enc('AbC-12_xyz')), 'AbC-12_xyz');
    assert.equal(m.apiKeyToToken('not-a-key'), '');
    assert.equal(m.apiKeyToToken(''), '');
});

test('API types cover every Instagram lookup and export', () => {
    for (const t of ['instagram_profile_to_email', 'instagram_profile_to_phone', 'lead_full_name_to_instagram_url', 'instagram_profile_to_followers',
        'instagram_profile_to_following', 'instagram_post_to_likers', 'instagram_post_to_commenters', 'instagram_hashtag_to_accounts',
        'instagram_keyword_to_accounts', 'instagram_export_status']) assert.ok(m.INSTA_API_TYPES[t], t);
    for (const [t, s] of Object.entries(m.INSTA_API_TYPES)) if (s.kind) assert.ok(m.KINDS[s.kind], t);
    assert.deepEqual(m.splitName('Gary  Vee Chuk'), { first: 'Gary', last: 'Vee Chuk' });
});

test('API worker forwards exactly the edge function Instagram types', () => {
    const w = readFileSync('workers/api-worker/worker.js', 'utf8');
    const list = w.match(/const INSTA_API_TYPES = \[([\s\S]*?)\];/)[1].match(/'([a-z_]+)'/g).map((x) => x.slice(1, -1));
    assert.deepEqual(list.sort(), Object.keys(m.INSTA_API_TYPES).sort());
});

// Phones (30 Dec 2026 audit, docs/insta-quality-audit-2026-12.md): real cases from the 50-account set.
test('phones go out in international format, with the country taken from the account', () => {
    assert.equal(m.toE164('3057545081', m.countryHint('littlestarsdentistry Little Stars Dentistry Miami, FL', ['http://littlestarsdentistry.com/'])), '+13057545081');
    assert.equal(m.toE164('4165881480', m.countryHint('mayahairsalon.toronto Maya Hair Salon', [null])), '+14165881480');
    assert.equal(m.toE164('087 260 68 90', m.countryHint('weddingsindublin', ['http://www.weddingsindublin.com/'], ['+353872606890'])), '+353872606890');
    assert.equal(m.toE164('+44 7815 187632', null), '+447815187632');
    assert.equal(m.toE164('0044 7815 187632', null), '+447815187632');
    assert.equal(m.toE164('1-888-208-0797', null), '+18882080797');
});

test('a number that cannot be right is dropped, never guessed', () => {
    assert.equal(m.toE164('+3469292197', null), null);          // Spain needs 9 digits after +34
    assert.equal(m.toE164('9625976071', null), null);           // no country clue: not assumed North American
    assert.equal(m.toE164('2010.188528', '1'), null);
    assert.equal(m.toE164('0000000', null), null);
    assert.equal(m.countryHint('cyolena skincare', ['https://amzn.in/d/x']), '91');
});

test('phones are read from tel:, WhatsApp links and +numbers on a page', () => {
    const html = '<a href="tel:+375296956858">Call me</a> <a href="https://wa.me/48662893438">WA</a> <p>Phone: +48 662 893 438</p> <p>(416) 901-8187</p> <script>var x="+11111111111"</script>';
    const p = m.phonesIn(html);
    assert.ok(p.includes('+375296956858') && p.includes('+48662893438') && p.includes('(416) 901-8187'));
    assert.ok(!p.some((x) => x.includes('11111111111')));
});

test('a +number from a country missing from the length table is kept', () => {
    assert.equal(m.toE164('+675 7123 4567', null), '+67571234567');   // Papua New Guinea, not in NSN
});

test('ordinary words are not read as a North American clue', () => {
    assert.equal(m.countryHint('Coach based on la côte, ca va', [null]), null);
    assert.equal(m.countryHint('Bakery in Brooklyn', [null]), '1');
});

// Exports (30 Dec 2026 export audit, docs/insta-quality-audit-2026-12.md).
test('hashtag and commenters ask the provider for more rows than accounts wanted', () => {
    assert.equal(m.buildInput('hashtag', '#veganbakery', 100).fetch, 200);
    const c = m.buildInput('commenters', 'https://www.instagram.com/p/Dgp3MQnAf_d/', 200);
    assert.equal(c.fetch, 400); assert.equal(c.input.includeNestedComments, true);
    assert.equal(m.buildInput('followers', 'nike', 300).fetch, undefined);
    assert.equal(m.KINDS.likers.max, 100);
});

test('a short export says why, an empty one never looks like success', () => {
    assert.match(m.exportNote({ status: 'done', kind: 'followers', items_count: 44, max_items: 300 }), /very large accounts/);
    assert.match(m.exportNote({ status: 'done', kind: 'likers', items_count: 100, max_items: 200 }), /100 likers/);
    assert.equal(m.exportNote({ status: 'done', kind: 'followers', items_count: 100, max_items: 100 }), undefined);
});
