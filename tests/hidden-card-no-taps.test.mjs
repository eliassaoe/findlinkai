// 27 Dec 2026: the founder-call corner card (#reviewNotification) sat at opacity 0 over the bottom of the
// screen and swallowed taps on "Enrich Data" on phones ("nothing happens when I click Enrich Data").
// While hidden it must not take pointer events; only .show does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
test('hidden review card ignores taps', () => {
  assert.match(html, /\.review-notification\{pointer-events:none;visibility:hidden;\}/);
  assert.match(html, /\.review-notification\.show\{[^}]*pointer-events:auto;visibility:visible;\}/);
});
