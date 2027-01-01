// Credit packs of any size (owner, 1 Jan 2027; docs/billing-recovery.md).
// The app shows a price (LF_CREDIT_ANCHORS in app.html); the billing edge function charges one
// (supabase/functions/billing/pricing.js). They must never differ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { priceFor, roundCredits, offerForNeed, ANCHORS } from '../supabase/functions/billing/pricing.js';

const app = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
const start = app.indexOf('const LF_CREDIT_ANCHORS');
const end = app.indexOf('function lfCreditSliderValue');
const appCode = app.slice(start, end);
const appFns = new Function(appCode + '; return { lfCreditPrice, lfRoundCredits, lfCreditOffer, LF_CREDIT_ANCHORS };')();

test('app and server use the same anchors', () => {
  assert.deepEqual(appFns.LF_CREDIT_ANCHORS, ANCHORS);
});

test('same price for every step of the slider', () => {
  for (let c = 1000; c <= 100000; c += 1000) assert.equal(appFns.lfCreditPrice(c), priceFor(c), `credits ${c}`);
  for (const n of [1, 900, 2600, 9001, 14000, 99999, 250000]) assert.deepEqual(appFns.lfCreditOffer(n), offerForNeed(n));
});

test('degressive, and always dearer per credit than a subscription', () => {
  let lastTotal = 0, lastPer = Infinity;
  for (let c = 1000; c <= 100000; c += 1000) {
    const p = priceFor(c), per = p / c * 1000;
    assert.ok(p >= lastTotal, `total never drops at ${c}`);
    assert.ok(per <= lastPer + 0.01, `per-credit never rises at ${c}`);
    assert.ok(per > 9.8, `dearer than Starter ($9.80 / 1,000) at ${c}`);
    lastTotal = p; lastPer = per;
  }
});

test('existing packs keep their prices; rounding is up to the next 1,000', () => {
  assert.equal(priceFor(2000), 50); assert.equal(priceFor(5000), 100); assert.equal(priceFor(15000), 250);
  assert.equal(roundCredits(900), 1000); assert.equal(roundCredits(2001), 3000); assert.equal(roundCredits(0), 1000);
  assert.equal(roundCredits(500000), 100000);
});

test('the list banner leads with the one-time pack for exactly the list', () => {
  assert.match(app, /lf-gate-custom[^\n]*Finish this list/);
  assert.match(app, /choice === 'custom' \|\| choice === 'upsell'/);
});

test('billing function grants credits from our order table, not from payment metadata', () => {
  const fn = readFileSync(new URL('../supabase/functions/billing/index.ts', import.meta.url), 'utf8');
  assert.match(fn, /custom_credit_orders\?session_id=eq\./);
  assert.match(fn, /p_credits: o\.credits/);
  assert.doesNotMatch(fn, /p_credits: Number\(p\.metadata/);
});

test('dodo-sync never writes to Dodo', () => {
  const fn = readFileSync(new URL('../supabase/functions/dodo-sync/index.ts', import.meta.url), 'utf8');
  const calls = fn.split('fetch(`${DODO}').slice(1).map(c => c.slice(0, 160));
  assert.ok(calls.length >= 1);
  for (const c of calls) assert.match(c, /method: 'GET'/);
});
