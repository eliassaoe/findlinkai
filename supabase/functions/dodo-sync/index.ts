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
    return json({ ok: true, subscriptions: subs.length, payments: pays.length, subscription_status: byStatus });
  } catch (e) {
    return json({ ok: false, error: String(e) }, 502);
  }
});
