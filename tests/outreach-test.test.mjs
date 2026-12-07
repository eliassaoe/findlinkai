// Outreach demand test (21 Nov 2026) ended 8 Dec 2026 by owner decision: the Outreach tab and the
// "Reach them on LinkedIn" route after a list are gone. Affiliates left the menu the same day and is
// offered once in a corner card (lfAffiliateCard). docs/outreach-test.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
test('no Outreach or Affiliates tab in the app menu', () => {
  const nav = app.slice(app.indexOf('<nav class="nav-menu">'), app.indexOf('</nav>', app.indexOf('<nav class="nav-menu">')));
  assert.doesNotMatch(nav, /data-page="outreach"/);
  assert.doesNotMatch(nav, /data-page="affiliates"/);
  assert.match(nav, /nav-tab nav-tab-next" data-page="api"/);
});
test('the finished-list panel no longer offers outreach', () => {
  assert.doesNotMatch(app, /openOutreach\(\\'bulk_panel\\'\)/);
});
test('affiliate card is shown once, after real use', () => {
  assert.match(app, /if \(n >= 5\) \{ try \{ lfAffiliateCard\(\); \}/);
  assert.match(app, /localStorage\.getItem\('lf_aff_card_shown'\)/);
});
