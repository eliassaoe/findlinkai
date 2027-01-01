// Pins the 1 Jan 2027 Instagram monetization work (docs/instagram-monetization-plan-2027-01.md):
// free previews capped per day, influencer search and Reel scraper kinds, 70% margin at Professional,
// and billing's return page whitelist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

globalThis.Deno = { env: { get: () => 'x' }, serve: () => {} };
const load = async (f) => {
    const out = join(mkdtempSync(join(tmpdir(), 'igm-')), 'f.mjs');
    writeFileSync(out, stripTypeScriptTypes(readFileSync(f, 'utf8')));
    return import(out);
};
const m = await load('supabase/functions/insta-finder/index.ts');
const PRO = 99 / 20000; // $ per credit at Professional

test('every export keeps at least 70% margin at Professional where the actor cost is known', () => {
    for (const [k, K] of Object.entries(m.KINDS)) {
        if (!K.usd) continue;
        const margin = 1 - K.usd / (K.per * PRO);
        assert.ok(margin >= 0.7, `${k}: ${(margin * 100).toFixed(0)}%`);
    }
    assert.equal(m.KINDS.influencers.per, 15);
    assert.equal(m.KINDS.reels.per, 2);
});

test('influencer input: niche or hashtag, filters, email required by default', () => {
    const a = m.buildInput('influencers', 'fitness coach paris', 50, { min_followers: 5000, max_followers: 200000 });
    assert.equal(a.input.searchQueries[0], 'fitness coach paris');
    assert.ok(a.input.searchHashtags.includes('fitnesscoachparis'));
    assert.equal(a.input.contactInfoType, 'emailOnly');
    assert.equal(a.input.minFollowers, 5000);
    assert.equal(a.input.maxCountDiscovery, 750);
    const b = m.buildInput('influencers', '#VeganRecipes', 10, { email: false, language: 'French' });
    assert.deepEqual(b.input.searchHashtags, ['veganrecipes']);
    assert.equal(b.input.contactInfoType, 'any');
    assert.equal(b.input.profileLanguage, 'French');
    assert.ok('error' in m.buildInput('influencers', 'x', 10));
});

test('influencer and reel rows are mapped; the free-plan placeholder rows are dropped', () => {
    const r = m.mapRow('influencers', { Account: 'https://instagram.com/itsmycoach', 'Full Name': 'Cedric', 'Followers Count': 21782, Email: 'contact@itsmycoach.fr', 'Median ER': '0.28%', Phone: 'N/A' });
    assert.equal(r.username, 'itsmycoach');
    assert.equal(r.email, 'contact@itsmycoach.fr');
    assert.equal(r.phone, undefined);
    assert.equal(m.mapRow('influencers', { Account: 'N/A', Source: 'Free plan limit' }), null);
    const v = m.mapRow('reels', { ownerUsername: 'Nike', url: 'https://www.instagram.com/reel/ABC/', videoPlayCount: 1200, likesCount: 40 });
    assert.equal(v.username, 'nike');
    assert.equal(v.views, 1200);
    assert.ok(m.buildInput('reels', 'instagram.com/nike', 20).input.username[0] === 'nike');
});

test('previews are free, small and capped at ~$2 a day', () => {
    const src = readFileSync('supabase/functions/insta-finder/index.ts', 'utf8');
    assert.match(src, /const PREVIEW_DAILY_USD = 2;/);
    assert.match(src, /const PREVIEW_PER_USER = 3;/);
    assert.match(src, /const reserve = preview \? 0 :/);
    assert.match(src, /body\.action === 'preview'/);
    assert.ok(m.PREVIEW_ROWS.influencers <= 5 && m.PREVIEW_DEFAULT_ROWS <= 5);
});

test('billing sends the buyer back only to our own pages', async () => {
    const src = readFileSync('supabase/functions/billing/core.ts', 'utf8');
    assert.match(src, /RETURN_PATHS = new Set\(\['\/app', '\/insta-exports', '\/insta-finder', '\/lead-search'\]\)/);
    assert.match(src, /\$\{returnPath\(body\.return_path\)\}\?credits_paid=1/);
});

test('the exports page offers a free preview and an exact-list unlock', () => {
    const h = readFileSync('insta-exports.html', 'utf8');
    assert.match(h, /action:'preview'/);
    assert.match(h, /return_path:'\/insta-exports'/);
    assert.match(h, /run:'influencers'/);
    assert.match(h, /run:'reels'/);
});

test('the start-screen examples work with 0 credits (credit check after the demo check)', () => {
    const src = readFileSync('supabase/functions/insta-finder/index.ts', 'utf8');
    const nl = src.slice(src.indexOf('async function nameLookup'));
    assert.ok(nl.indexOf('isDemoName(first, last)') < nl.indexOf('< NAME_COST'));
    assert.match(src, /!DEMO_HANDLES\.has\(h\.toLowerCase\(\)\) && \(Number\(user\.credits\) \|\| 0\) < CONTACT_COST/);
    assert.match(src, /!DEMO_PHONES\.has\(digits\) && \(Number\(user\.credits\) \|\| 0\) < PHONE_COST/);
});

test('a niche is searched as shorter phrases and hashtags too', () => {
    const a = m.influencerSeeds('skincare creator london', '');
    assert.deepEqual(a.queries, ['skincare creator london', 'skincare creator', 'skincare london', 'skincare']);
    assert.deepEqual(a.hashtags, ['skincarecreatorlondon', 'skincarelondon', 'skincarecreator', 'skincare']);
    const b = m.influencerSeeds('', 'veganrecipes');
    assert.deepEqual(b.hashtags, ['veganrecipes']);
    assert.deepEqual(m.influencerSeeds('travel blogger', '').queries, ['travel blogger', 'travel']);
});
