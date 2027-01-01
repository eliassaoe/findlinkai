// Dodo mirror (owner, 1 Jan 2027). READ-ONLY by design: this function only sends GET requests to Dodo,
// even though DODO_API_KEY can refund and charge. Never add a POST/PATCH/DELETE to Dodo here.
// Copies every subscription and payment into dodo_subscriptions / dodo_payments.
// POST {} with header x-run-token = dodo_sync_config.run_token. Returns counts only (no emails).

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const DODO_KEY = Deno.env.get('DODO_API_KEY') ?? '';
const DODO = Deno.env.get('DODO_API_BASE') ?? 'https://live.dodopayments.com';

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
const db = (path: string, init: RequestInit = {}) => fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
  ...init, headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, ...(init.headers ?? {}) },
});

async function dodoList(path: string): Promise<any[]> {
  const out: any[] = [];
  for (let page = 0; page < 50; page++) {
    const r = await fetch(`${DODO}${path}?page_size=100&page_number=${page}`, {
      method: 'GET', headers: { Authorization: `Bearer ${DODO_KEY}` },
    });
    if (!r.ok) throw new Error(`dodo ${path} ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const items = (await r.json())?.items ?? [];
    out.push(...items);
    if (items.length < 100) break;
  }
  return out;
}

const iso = (v: any) => (v ? new Date(v).toISOString() : null);

async function upsert(table: string, rows: any[]) {
  for (let i = 0; i < rows.length; i += 200) {
    const r = await db(`${table}`, {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(rows.slice(i, i + 200)),
    });
    if (!r.ok) throw new Error(`${table} upsert ${r.status}: ${(await r.text()).slice(0, 200)}`);
  }
}

// Billing recovery events (owner, 1 Jan 2027; docs/billing-recovery.md). Each fires once per key
// (billing_events_log) to PostHog, where workflows "Card failed" and "Payment didn't go through" send the emails.
//   billing_card_failed      a subscription is on_hold (renewal card declined) and the person has no active plan
//   billing_checkout_failed  a first payment failed / was abandoned in the last 3 days, >30 min ago, nothing paid since
const PH_KEY = 'phc_HqgzMyWAMtzH7K5j9CLw0dijB0I9W1VjPkkyzg9KOFG'; // public project token (in every page)
async function tokenFor(email: string | null) {
  if (!email) return null;
  const r = await db(`linkfinderai_users?email=ilike.${encodeURIComponent(email)}&select=token&limit=1`);
  return (await r.json())?.[0]?.token ?? null;
}
async function fireOnce(key: string, event: string, token: string, props: Record<string, unknown>) {
  const ins = await db('billing_events_log', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ key, event, user_token: token }) });
  if (!ins.ok) return false; // already fired (primary key)
  await fetch('https://us.i.posthog.com/capture/', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: PH_KEY, event, distinct_id: token, properties: props }) });
  return true;
}
// Off until the owner publishes the two PostHog workflows: an event fired before its workflow exists is logged
// as sent and never sent again. Switch: dodo_sync_config key 'events' = 'on'. When off, only counts.
async function billingEvents(subs: any[], pays: any[]) {
  const on = (await (await db('dodo_sync_config?key=eq.events&select=value')).json())?.[0]?.value === 'on';
  let card = 0, checkout = 0;
  const fire = on ? fireOnce : async (..._a: unknown[]) => true;
  const activeEmails = new Set(subs.filter((s) => s.status === 'active').map((s) => String(s.customer?.email ?? '').toLowerCase()));
  for (const s of subs) {
    const email = String(s.customer?.email ?? '').toLowerCase();
    if (s.status !== 'on_hold' || activeEmails.has(email)) continue;
    const token = await tokenFor(email);
    if (!token) continue;
    const recent = s.next_billing_date && Date.now() - new Date(s.next_billing_date).getTime() < 45 * 864e5;
    if (await fire(`hold:${s.subscription_id}:${s.next_billing_date}`, 'billing_card_failed', token, {
      plan_amount: (s.recurring_pre_tax_amount ?? 0) / 100, fix_card_possible: !!recent, source: 'dodo_sync', $set: { email },
    })) card++;
  }
  const now = Date.now();
  const okAfter = (email: string, t: number) => pays.some((p) => p.status === 'succeeded' && String(p.customer?.email ?? '').toLowerCase() === email && new Date(p.created_at).getTime() >= t);
  for (const p of pays) {
    if (p.status === 'succeeded' || p.charge_type === 'renewal') continue;
    const t = new Date(p.created_at).getTime();
    if (now - t < 30 * 60e3 || now - t > 3 * 864e5) continue;
    const email = String(p.customer?.email ?? '').toLowerCase();
    if (okAfter(email, t)) continue;
    const token = await tokenFor(email);
    if (!token) continue;
    if (await fire(`ko:${email}:${new Date(t).toISOString().slice(0, 10)}`, 'billing_checkout_failed', token, {
      amount: (p.total_amount ?? 0) / 100, currency: p.currency, card_type: p.card_type ?? null,
      is_subscription: !!p.subscription_id, source: 'dodo_sync', $set: { email },
    })) checkout++;
  }
  return { live: on, card_failed: card, checkout_failed: checkout };
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const tok = req.headers.get('x-run-token') ?? '';
  const cfg = await (await db('dodo_sync_config?key=eq.run_token&select=value')).json();
  if (!tok || tok !== cfg?.[0]?.value) return json({ error: 'unauthorized' }, 401);
  if (!DODO_KEY) return json({ error: 'DODO_API_KEY missing' }, 500);
  try {
    const subs = await dodoList('/subscriptions');
    const pays = await dodoList('/payments');
    await upsert('dodo_subscriptions', subs.map((s) => ({
      subscription_id: s.subscription_id, status: s.status,
      customer_id: s.customer?.customer_id ?? null, email: s.customer?.email ?? null,
      product_id: s.product_id ?? null,
      amount_cents: s.recurring_pre_tax_amount ?? null, currency: s.currency ?? null,
      interval: s.payment_frequency_interval ?? null,
      created_at: iso(s.created_at), cancelled_at: iso(s.cancelled_at), next_billing_date: iso(s.next_billing_date),
      raw: s, synced_at: new Date().toISOString(),
    })));
    await upsert('dodo_payments', pays.map((p) => ({
      payment_id: p.payment_id, status: p.status,
      customer_id: p.customer?.customer_id ?? null, email: p.customer?.email ?? null,
      subscription_id: p.subscription_id ?? null,
      product_ids: (p.product_cart ?? []).map((x: any) => x.product_id),
      total_cents: p.total_amount ?? null, currency: p.currency ?? null,
      created_at: iso(p.created_at), raw: p, synced_at: new Date().toISOString(),
    })));
    const byStatus: Record<string, number> = {};
    for (const s of subs) byStatus[s.status] = (byStatus[s.status] ?? 0) + 1;
    const events = await billingEvents(subs, pays);
    return json({ ok: true, subscriptions: subs.length, payments: pays.length, subscription_status: byStatus, events });
  } catch (e) {
    return json({ ok: false, error: String(e) }, 502);
  }
});
