// Instagram results audit, 1 Jan 2027 (first real users from the Instagram pages). docs/insta-finder.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fn = readFileSync(new URL('../supabase/functions/insta-finder/index.ts', import.meta.url), 'utf8');
const app = readFileSync(new URL('../insta-finder.html', import.meta.url), 'utf8');

test('phone -> Instagram only trusts sites whose page shows the number', () => {
  assert.match(fn, /verified\.push\(u\)/);
  assert.match(fn, /profileMatches\(p, digits, verified\)/);
  assert.match(fn, /profileMatches\(\{ \.\.\.it, username: it\.username \}, digits, verified\)/);
  assert.doesNotMatch(fn, /profileMatches\(p, digits, sites\)/);
});

test('the start-screen examples are free', () => {
  for (const h of ['glossier', 'playstudio_miami', 'garyvee']) {
    assert.ok(app.includes(`instagram.com/${h}/`), `example ${h} still on the start screen`);
    assert.match(fn, new RegExp(`DEMO_HANDLES = new Set\\(\\[[^\\]]*'${h}'`));
  }
  assert.ok(app.includes("example: ['Gary Vaynerchuk', 'VaynerMedia']"));
  assert.match(fn, /'gary vaynerchuk'/);
  assert.ok(app.includes("example: ['+1 212 254 2246']"));
  assert.match(fn, /DEMO_PHONES = new Set\(\['12122542246'\]\)/);
  assert.match(fn, /if \(!demo\) left = \(await addCredits\(token, -CONTACT_COST\)\)/);
});
