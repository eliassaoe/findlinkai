/**
 * billing-portal-worker — live name in Cloudflare: `billing-portal-worker`
 * (https://billing-portal-worker.hamoureliasse.workers.dev/). This file is the master copy;
 * the Cloudflare connector cannot deploy, so a change goes live by pasting it into the
 * dashboard editor (Workers → billing-portal-worker → Edit code → Deploy).
 *
 * POST {token, email?}                          → {url}   one-time Dodo Customer Portal link (unchanged)
 * POST {token, action:"history"}                → {payments:[…]}  billing history shown on /account (13 Dec 2026)
 * POST {token, action:"invoice", payment_id}    → the invoice PDF of that payment, only if it belongs to this user
 *
 * The user is found by app token in linkfinderai_users (customer_id, email). Dodo can hold several
 * customers for one email (each guest checkout may create one), so history and invoice checks look at
 * every Dodo customer with that email, plus the stored customer_id.
 *
 * Secrets: DODO_PAYMENTS_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (already set on the live worker).
 */

const DODO_API_BASE = 'https://live.dodopayments.com';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': 'https://linkfinderai.com',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS });
    if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

    let body;
    try { body = await request.json(); } catch (e) { return json({ error: 'invalid_json' }, 400); }

    const { token, email, action, payment_id } = body || {};
    if (!token) return json({ error: 'missing_token' }, 400);

    const user = await lookupUser(token, env);

    if (action === 'history') {
      if (!user.found) return json({ error: 'unknown_user' }, 404);
      const ids = await customerIdsFor(user, env);
      const payments = await paymentsFor(ids, token, env);
      return json({ payments });
    }

    if (action === 'invoice') {
      if (!user.found || !payment_id) return json({ error: 'bad_request' }, 400);
      const ids = await customerIdsFor(user, env);
      const p = await dodo(`/payments/${encodeURIComponent(payment_id)}`, env);
      const mine = p && ((p.customer && ids.includes(p.customer.customer_id)) || (p.metadata && p.metadata.user_token === token));
      if (!mine) return json({ error: 'not_found' }, 404);
      const r = await fetch(`${DODO_API_BASE}/invoices/payments/${encodeURIComponent(payment_id)}`, {
        headers: { Authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}` },
      });
      if (!r.ok) return json({ error: 'invoice_unavailable' }, 502);
      return new Response(r.body, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="linkfinderai-invoice-${payment_id}.pdf"`,
        },
      });
    }

    // Default: Customer Portal session (behaviour unchanged).
    let customerId = user.customerId;
    const effectiveEmail = user.email || email || null;
    if (!customerId && effectiveEmail) customerId = (await customersByEmail(effectiveEmail, env))[0] || null;
    if (!customerId) return json({ error: 'no_customer' }, 200);

    try {
      const resp = await fetch(`${DODO_API_BASE}/customers/${customerId}/customer-portal/session`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ return_url: 'https://linkfinderai.com/account' }),
      });
      if (!resp.ok) {
        console.error('Dodo portal session error:', resp.status, await resp.text());
        return json({ error: 'dodo_error' }, 502);
      }
      const data = await resp.json();
      return json({ url: data.link });
    } catch (e) {
      console.error('Billing portal worker error:', e);
      return json({ error: 'server_error' }, 500);
    }
  },
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } });
}

async function dodo(path, env) {
  const r = await fetch(`${DODO_API_BASE}${path}`, { headers: { Authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}` } });
  if (!r.ok) { console.error('Dodo', path, r.status); return null; }
  return r.json();
}

async function lookupUser(token, env) {
  const url = `${env.SUPABASE_URL}/rest/v1/linkfinderai_users?token=eq.${encodeURIComponent(token)}&select=customer_id,email`;
  const resp = await fetch(url, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
  });
  if (!resp.ok) { console.error('Supabase lookup failed:', resp.status); return { found: false }; }
  const rows = await resp.json();
  if (!rows.length) return { found: false };
  return { found: true, customerId: rows[0].customer_id || null, email: rows[0].email || null };
}

async function customersByEmail(email, env) {
  const data = await dodo(`/customers?email=${encodeURIComponent(email)}&page_size=100`, env);
  const want = String(email).trim().toLowerCase();
  return ((data && data.items) || [])
    .filter((c) => String(c.email || '').trim().toLowerCase() === want)
    .map((c) => c.customer_id);
}

async function customerIdsFor(user, env) {
  const ids = new Set();
  if (user.customerId) ids.add(user.customerId);
  if (user.email) for (const id of await customersByEmail(user.email, env)) ids.add(id);
  return [...ids];
}

async function paymentsFor(ids, token, env) {
  // A buyer can pay with another email than the account's (13 Dec 2026: a customer's two packs were under a
  // personal Gmail). So read every payment (few hundred in all, 100 per page, at most 20 pages) and keep those
  // of this account's Dodo customers or carrying this account's token in their metadata (set by dodo-checkout).
  const want = new Set(ids);
  const out = [];
  for (let page = 0; page < 20; page++) {
    const data = await dodo(`/payments?page_size=100&page_number=${page}`, env);
    const items = (data && data.items) || [];
    for (const p of items) {
      const mine = (p.customer && want.has(p.customer.customer_id)) || (p.metadata && p.metadata.user_token === token);
      if (!mine) continue;
      if (p.status !== 'succeeded' && !p.refund_status) continue;
      out.push({
        payment_id: p.payment_id,
        date: p.created_at,
        amount: (Number(p.total_amount) || 0) / 100,
        currency: p.currency || 'USD',
        status: p.refund_status ? 'refunded' : p.status,
        kind: p.subscription_id ? 'Subscription' : 'Credit pack / one-time',
      });
    }
    if (items.length < 100) break;
  }
  out.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return out;
}
