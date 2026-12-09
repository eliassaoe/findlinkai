/**
 * The public API worker (workers/api-worker/worker.js, live name "linkedfinderapiaccess").
 *
 * Pins the two 9 Dec 2026 fixes:
 *   1. A key n8n refuses (401/403: bad key, out of credits) reaches the caller
 *      with n8n's own status and body — not 500 "text is not defined".
 *   2. The async profile lookup writes that refusal to the job record instead of
 *      leaving the job "processing" until it expires.
 *   3. An out-of-credits refusal carries `upgrade_url`; a wrong key does not.
 *
 * Run: node --test tests/api-worker.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert';
import worker from '../workers/api-worker/worker.js';

function kv() {
  const m = new Map();
  return { m, get: async k => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); } };
}
function env() {
  return {
    jobs_kv: kv(),
    RATE_LIMITER: { limit: async () => ({ success: true }) },
    GLOBAL_RATE_LIMITER: { limit: async () => ({ success: true }) },
  };
}
function ctx() {
  const waits = [];
  return { waits, waitUntil: p => waits.push(p) };
}
function call(type, e, c) {
  return worker.fetch(new Request('https://api.linkfinderai.com/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test_key_abcd' },
    body: JSON.stringify({ type, input_data: 'Tesla' }),
  }), e, c);
}
const refused = { code: 403, message: 'Insufficient credits' };

test('sync: a refused key returns n8n\'s 403 and message', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(refused), { status: 403 }));
  t.mock.method(console, 'error', () => {});
  const res = await call('company_name_to_website', env(), ctx());
  assert.strictEqual(res.status, 403);
  assert.deepStrictEqual(await res.json(), { ...refused, upgrade_url: 'https://linkfinderai.com/app?action=upgrade' });
});

test('sync: a wrong key gets n8n\'s 403 and no upgrade link', async (t) => {
  const badKey = { code: 403, message: 'Enter a valid API key' }; // n8n's real answer, checked 9 Dec 2026
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(badKey), { status: 403 }));
  t.mock.method(console, 'error', () => {});
  const res = await call('company_name_to_website', env(), ctx());
  assert.strictEqual(res.status, 403);
  assert.deepStrictEqual(await res.json(), badKey);
});

test('sync: a normal answer still passes straight through', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ result: 'tesla.com' }), { status: 200 }));
  const res = await call('company_name_to_website', env(), ctx());
  assert.strictEqual(res.status, 200);
  assert.strictEqual((await res.json()).result, 'tesla.com');
});

test('async: a refused hand-off ends the job with the reason', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(refused), { status: 403 }));
  t.mock.method(console, 'error', () => {});
  const e = env(), c = ctx();
  const res = await call('linkedin_profile_to_linkedin_info', e, c);
  assert.strictEqual(res.status, 202);
  const { job_id } = await res.json();
  await Promise.all(c.waits);
  const rec = JSON.parse(e.jobs_kv.m.get(job_id));
  assert.strictEqual(rec.status, 'error');
  assert.strictEqual(rec.http_status, 403);
  assert.strictEqual(rec.message, 'Insufficient credits');
  assert.strictEqual(rec.data.upgrade_url, 'https://linkfinderai.com/app?action=upgrade');
});

test('async: an accepted hand-off stays "processing" for the callback', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 200 }));
  const e = env(), c = ctx();
  const { job_id } = await (await call('linkedin_profile_to_linkedin_info', e, c)).json();
  await Promise.all(c.waits);
  assert.strictEqual(JSON.parse(e.jobs_kv.m.get(job_id)).status, 'processing');
});
