// Pins the phone -> Instagram lookup (supabase/functions/insta-finder/index.ts, action "phone"):
// the business website from Google comes first, directories are skipped, post/reel links are
// never taken for a profile, and the price stays 10 credits on a hit. docs/insta-finder.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

globalThis.Deno = { env: { get: () => 'x' }, serve: () => {} };
const src = readFileSync('supabase/functions/insta-finder/index.ts', 'utf8');
const out = join(mkdtempSync(join(tmpdir(), 'igp-')), 'f.mjs');
writeFileSync(out, stripTypeScriptTypes(src));
const m = await import(out);

test('the business website beats directories and Instagram posts', () => {
    // Shape of the real Google results for Katz's Delicatessen's number (31 Dec 2026).
    const r = m.pickFromSerp([
        { url: 'https://www.instagram.com/reel/DZEDOl7RxcF/' },
        { url: 'https://maps.google.com/maps/search/katz' },
        { url: 'https://katzsdelicatessen.com/?srsltid=abc' },
        { url: 'https://www.nyctourism.com/restaurants/katzs-delicatessen/' },
        { url: 'https://www.instagram.com/katzsdeli/' },
    ]);
    assert.equal(r.site, 'https://katzsdelicatessen.com/');
    assert.deepEqual(r.sites, ['https://katzsdelicatessen.com/']);
    assert.equal(r.direct, 'katzsdeli');
    assert.deepEqual(m.pickFromSerp([{ url: 'https://www.facebook.com/katzsdeli/?locale=it_IT' }, { url: 'https://www.facebook.com/pages/x' }]).handles, ['katzsdeli']);
});

test('post, reel and popular pages are never a profile', () => {
    assert.deepEqual(m.igHandlesIn('instagram.com/p/ABC/ instagram.com/reel/X/ instagram.com/popular/katz/ instagram.com/explore/tags/a'), []);
    assert.deepEqual(m.igHandlesIn('<a href="https://www.instagram.com/katzsdeli/">IG</a> <a href="https://instagram.com/katzsdeli?hl=en">'), ['katzsdeli']);
});

test('phone digits are cleaned', () => {
    assert.equal(m.phoneDigits('+1 (212) 254-2246'), '+12122542246');
});

test('phone forms cover how sites write numbers', () => {
    assert.deepEqual(m.phoneForms('+1 212-254-2246'), ['+1 212-254-2246', '212-254-2246', '(212) 254-2246']);
    assert.deepEqual(m.phoneForms('+33 1 42 72 73 86'), ['+33 1 42 72 73 86', '+33 142727386', '01 42 72 73 86', '0142727386']);
});

test('the search uses the usual written form', () => {
    assert.equal(m.phoneQuery('+1 212-254-2246'), '(212) 254-2246');
    assert.equal(m.phoneQuery('+33 1 42 72 73 86'), '01 42 72 73 86');
});

test('an account counts only if it shows the number or links the same site', () => {
    assert.equal(m.profileMatches({ username: 'katzsdeli', externalUrl: 'https://www.katzsdelicatessen.com/menu' }, '12122542246', ['https://katzsdelicatessen.com/']), true);
    assert.equal(m.profileMatches({ username: 'x', biography: 'Call 212.254.2246' }, '12122542246', []), true);
    assert.equal(m.profileMatches({ username: 'sabitravel', externalUrl: 'https://sabi.travel' }, '12122542246', ['https://katzsdelicatessen.com/']), false);
});

test('the Google country follows the calling code', () => {
    assert.equal(m.phoneCountry('+33 1 42 72 73 86'), 'fr');
    assert.equal(m.phoneCountry('(212) 254-2246'), 'us');
});

test('business name from the site title', () => {
    assert.equal(m.nameFromTitle("Katz's Delicatessen - Since 1888 - NYC's oldest deli"), 'Katzs Delicatessen');
    assert.equal(m.nameFromTitle('Home | Blue Bottle Coffee'), '');
});

test('price and routing', () => {
    assert.match(src, /const PHONE_COST = 10;/);
    assert.match(src, /action === 'phone'\) return await phoneLookup/);
    assert.match(src, /phone_to_instagram_url: \{ cost: '10 credits when found, 0 on a miss'/);
    // Nothing is charged on a miss.
    assert.match(src, /if \(!h\) return json\(\{ instagram_url: null/);
});
