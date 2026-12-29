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
