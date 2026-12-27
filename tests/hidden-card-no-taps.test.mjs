// 27 Dec 2026: the founder-call corner card (#reviewNotification) sat at opacity 0 over the bottom of the
// screen and swallowed taps on "Enrich Data" on phones. The owner then removed the card altogether
// (no bookings, no-shows). It must not come back as a hidden overlay.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
test('founder-call corner card is gone', () => {
  assert.doesNotMatch(html, /<div id="reviewNotification"/);
  assert.match(html, /function showCallPrompt\(variantName, leadOverride\)\{\n    return;/);
});
