// Billing helpers (owner, 1 Jan 2027). docs/billing-recovery.md.
//
// Public actions (auth = the app token, like lead-search):
//   quote    {credits}                     -> {credits, usd}
//   checkout {token, credits, reason}      -> {checkout_url}   custom-size credit pack (Dodo pay-what-you-want
//                                                             product, amount fixed by us, minimum $29 in Dodo)
//   confirm  {token}                       -> {granted}        grant any paid custom pack (return page)
//   status   {token}                       -> {card_failed, checkout_failed, fix_card_possible}
//   fix_card {token}                       -> {url} | {route:'plans'}   Dodo update-payment-method link for an
//                                                             on_hold subscription (recent ones only)
// Cron actions (header x-run-token = billing_config.run_token):
//   setup        -> creates the pay-what-you-want product once, stores its id in billing_config
//   grant        -> grants every paid custom pack not granted yet (idempotent, custom_credit_grants)
//
// Credits are granted ONLY for a payment whose checkout_session_id is a session this function created
// (custom_credit_orders): the credits come from our table, never from payment metadata, so a hand-made
// Dodo link with metadata cannot buy 100,000 credits for $29. n8n "upgrade dodo" maps product ids it knows
// and ignores this product, so it never grants these packs twice.

import { priceFor, roundCredits } from './pricing.js';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
// billing-test (supabase/functions/billing-test) sets __BILLING_TEST before importing this file: Dodo test mode,
// its own product (config keys suffixed _test), no PostHog events. Same code path as live otherwise.
const TEST = (globalThis as any).__BILLING_TEST === true;
const DODO_KEY = Deno.env.get(TEST ? 'DODO_TEST_API_KEY' : 'DODO_API_KEY') ?? '';
const DODO = TEST ? 'https://test.dodopayments.com' : (Deno.env.get('DODO_API_BASE') ?? 'https://live.dodopayments.com');
const K = (k: string) => (TEST ? k + '_test' : k);
const SITE = 'https://linkfinderai.com';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, x-run-token', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json', ...CORS } });
const db = (path: string, init: RequestInit = {}) => fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
  ...init, headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, ...(init.headers ?? {}) },
});
const dodo = async (path: string, init: RequestInit = {}) => {
  const r = await fetch(DODO + path, { ...init, headers: { Authorization: `Bearer ${DODO_KEY}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`dodo ${path} ${r.status}: ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : {};
};
const cfg = async (key: string) => (await (await db(`billing_config?key=eq.${key}&select=value`)).json())?.[0]?.value ?? null;

async function userByToken(token: string) {
  if (!token || token.length < 8) return null;
  const r = await db(`linkfinderai_users?token=eq.${encodeURIComponent(token)}&select=token,email,first_name,last_name`);
  return (await r.json())?.[0] ?? null;
}

async function setup() {
  const have = await cfg(K('custom_pack_product_id'));
  if (have) return { product_id: have, existed: true };
  const p = await dodo('/products', { method: 'POST', body: JSON.stringify({
    name: 'LinkFinder AI — Credits (custom amount)',
    description: 'One-time credit pack sized to your list. Credits never expire.',
    tax_category: 'saas',
    price: { type: 'one_time_price', currency: 'USD', price: 2900, discount: 0, purchasing_power_parity: false,
             pay_what_you_want: true, suggested_price: 2900, tax_inclusive: false },
  }) });
  const id = p.product_id;
  await db('billing_config', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ key: K('custom_pack_product_id'), value: id }) });
  return { product_id: id, existed: false };
}

// Where Dodo sends the buyer back. Only our own app pages (1 Jan 2027: InstaFinder exports unlock a list and come back
// to it). Anything else falls back to /app. Crediting does not depend on this page: billing-grant-5min grants anyway.
export const RETURN_PATHS = new Set(['/app', '/insta-exports', '/insta-finder', '/lead-search']);
export function returnPath(p: unknown) { const v = String(p ?? ''); return RETURN_PATHS.has(v) ? v : '/app'; }

async function checkout(body: any) {
  const u = await userByToken(body.token);
  if (!u) return json({ error: 'sign in first' }, 401);
  const product = await cfg(K('custom_pack_product_id'));
  if (!product) return json({ error: 'not set up' }, 503);
  const credits = roundCredits(body.credits);
  const usd = priceFor(credits);
  const reason = String(body.reason ?? 'slider').slice(0, 40);
  const s = await dodo('/checkouts', { method: 'POST', body: JSON.stringify({
    product_cart: [{ product_id: product, quantity: 1, amount: usd * 100 }],
    customer: { email: u.email, name: [u.first_name, u.last_name].filter(Boolean).join(" ") || u.email },
    return_url: `${SITE}${returnPath(body.return_path)}?credits_paid=1${TEST ? '&billing_test=1' : ''}`,
    metadata: { user_token: u.token, product: 'custom_credits', credits: String(credits), reason },
  }) });
  await db('custom_credit_orders', { method: 'POST', body: JSON.stringify({ session_id: s.session_id, user_token: u.token, credits, amount_cents: usd * 100, reason }) });
  return json({ checkout_url: s.checkout_url, credits, usd });
}

async function grantPaid(onlyToken?: string) {
  const product = await cfg(K('custom_pack_product_id'));
  if (!product) return { granted: 0 };
  let granted = 0;
  const why: Record<string, number | string> = { seen: 0 }; // counts of skipped payments, returned for debugging
  const skip = (k: string) => { why[k] = (Number(why[k]) || 0) + 1; };
  // No status / created_at_gte query filters: tested 1 Jan 2027, Dodo returned an empty list with them.
  // The list comes newest first; we filter here and stop at payments older than 14 days.
  const since = Date.now() - 14 * 864e5;
  let old = false;
  for (let page = 0; page < 5 && !old; page++) {
    const res = await dodo(`/payments?page_size=100&page_number=${page}`);
    const items = res.items ?? [];
    for (const p of items) {
      why.seen = Number(why.seen) + 1;
      if (new Date(p.created_at).getTime() < since) { old = true; skip('older_than_14d'); continue; }
      if (p.status !== 'succeeded') { skip('not_succeeded'); continue; }
      if (p.metadata?.product !== 'custom_credits' || !p.checkout_session_id) { skip('not_custom'); continue; }
      const o = (await (await db(`custom_credit_orders?session_id=eq.${encodeURIComponent(p.checkout_session_id)}&select=*`)).json())?.[0];
      if (!o) { skip('no_order'); continue; }
      if (onlyToken && o.user_token !== onlyToken) { skip('other_user'); continue; }
      if (p.currency === 'USD' && Number(p.total_amount) < o.amount_cents) { skip('underpaid'); continue; } // paid less than quoted
      const r = await db('rpc/grant_custom_credits', { method: 'POST', body: JSON.stringify({ p_payment_id: p.payment_id, p_token: o.user_token, p_credits: o.credits, p_amount: p.total_amount }) });
      const rt = await r.text();
      if (!r.ok) { why.rpc_error = `${r.status} ${rt.slice(0, 160)}`; continue; }
      if (rt.trim() !== 'true') { skip('already_granted'); continue; }
      {
        granted++;
        if (!TEST) await fetch('https://us.i.posthog.com/capture/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
          api_key: 'phc_HqgzMyWAMtzH7K5j9CLw0dijB0I9W1VjPkkyzg9KOFG', event: 'payg_credits_purchased', distinct_id: o.user_token,
          properties: { credits: o.credits, amount: o.amount_cents / 100, pack: 'custom', reason: o.reason, source: 'billing_fn' } }) }).catch(() => {});
      }
    }
    if (items.length < 100) break;
  }
  return { granted, why };
}

async function subsFor(email: string) {
  const r = await db(`dodo_subscriptions?email=ilike.${encodeURIComponent(email)}&select=subscription_id,status,next_billing_date,created_at&order=created_at.desc`);
  return (await r.json()) ?? [];
}

async function status(body: any) {
  const u = await userByToken(body.token);
  if (!u) return json({ error: 'sign in first' }, 401);
  const subs = await subsFor(u.email);
  const active = subs.some((s: any) => s.status === 'active');
  const hold = !active ? subs.find((s: any) => s.status === 'on_hold') : null;
  const pays = await (await db(`dodo_payments?email=ilike.${encodeURIComponent(u.email)}&select=status,created_at,raw->>charge_type&order=created_at.desc&limit=10`)).json();
  const lastOk = pays.find((p: any) => p.status === 'succeeded');
  const lastKo = pays.find((p: any) => p.status !== 'succeeded' && p.charge_type !== 'renewal');
  const checkoutFailed = !!lastKo && (!lastOk || new Date(lastOk.created_at) < new Date(lastKo.created_at))
    && Date.now() - new Date(lastKo.created_at).getTime() < 30 * 864e5;
  // One-time purchases so far (Dodo packs + custom packs): the app offers a plan from the 2nd one on.
  const oneOff = await (await db(`dodo_payments?email=ilike.${encodeURIComponent(u.email)}&status=eq.succeeded&subscription_id=is.null&select=payment_id`)).json();
  const custom = await (await db(`custom_credit_grants?user_token=eq.${encodeURIComponent(u.token)}&select=payment_id`)).json();
  const ids = new Set([...(oneOff ?? []), ...(custom ?? [])].map((x: any) => x.payment_id));
  return json({ card_failed: !!hold, fix_card_possible: !!hold && isRecent(hold), checkout_failed: checkoutFailed,
    packs_bought: ids.size, subscribed: active });
}
const isRecent = (s: any) => s.next_billing_date && Date.now() - new Date(s.next_billing_date).getTime() < 45 * 864e5;

async function fixCard(body: any) {
  const u = await userByToken(body.token);
  if (!u) return json({ error: 'sign in first' }, 401);
  const hold = (await subsFor(u.email)).find((s: any) => s.status === 'on_hold');
  // Older holds would be charged months of arrears on reactivation: send those to a fresh plan instead.
  if (!hold || !isRecent(hold)) return json({ route: 'plans' });
  const r = await dodo(`/subscriptions/${hold.subscription_id}/update-payment-method`, { method: 'POST',
    body: JSON.stringify({ type: 'new', return_url: `${SITE}/app?card_updated=1` }) });
  const url = r.payment_link ?? r.url ?? r.checkout_url ?? null;
  return url ? json({ url }) : json({ route: 'plans' });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  if (!DODO_KEY) return json({ error: 'not configured' }, 500);
  let body: any = {};
  try { body = await req.json(); } catch { /* empty */ }
  try {
    const runTok = req.headers.get('x-run-token');
    if (runTok) {
      if (runTok !== await cfg('run_token')) return json({ error: 'unauthorized' }, 401);
      if (body.action === 'setup') return json(await setup());
      if (body.action === 'grant') return json(await grantPaid());
      if (body.action === 'peek') { // run-token only: the fields grantPaid matches on, for the last payments (no emails)
        const r = await dodo(`/payments?page_size=5&page_number=0`);
        return json((r.items ?? []).map((p: any) => ({ payment_id: p.payment_id, status: p.status, currency: p.currency, total_amount: p.total_amount,
          checkout_session_id: p.checkout_session_id ?? null, metadata: p.metadata ?? null, created_at: p.created_at, keys: Object.keys(p) })));
      }
      return json({ error: 'unknown action' }, 400);
    }
    switch (body.action) {
      case 'quote': { const c = roundCredits(body.credits); return json({ credits: c, usd: priceFor(c) }); }
      case 'checkout': return await checkout(body);
      case 'confirm': { const u = await userByToken(body.token); if (!u) return json({ error: 'sign in first' }, 401); return json(await grantPaid(u.token)); }
      case 'status': return await status(body);
      case 'fix_card': return await fixCard(body);
    }
    return json({ error: 'unknown action' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: 'billing error' }, 502);
  }
});
