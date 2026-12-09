// Own email finding for outbound (owner, 9 Dec 2026): Explee finds the leads (free search), LinkFinder AI's own
// n8n finds the email (Filtrat + Apify actors behind `linkedin_profile_to_email`), Explee's email only as fallback.
//
// This function measures it on the arm-B test leads before anything depends on it: for leads that already have an
// Explee email and a LinkedIn URL, it asks LinkFinder's n8n for the email and records found / same-as-Explee.
// The call goes straight to the n8n webhook (no API worker, no API account). n8n still needs a LinkFinder account
// token to bill: it is read from the database by the account email in ab_isb_runs('findmail').state.account_email
// and never leaves this function.
//
// Gated: ab_isb_runs('findmail').armed must be true. Responses and the table hold counts and booleans only.
//
// POST {"action":"sample", "n": 8}    -> starts up to 24 lookups in the background, skips measured ones
// POST {"action":"totals"}            -> totals so far
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const N8N = "https://webhook-processor-production-a61c.up.railway.app/webhook/linkfinderapp";
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });

const db = (path: string, init: RequestInit = {}) => fetch(`${SB}/rest/v1/${path}`, {
  ...init, headers: { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json", ...(init.headers ?? {}) },
});
async function ins(method: string, path: string, body?: unknown) {
  const key = (Deno.env.get("INSTANTLY_API_KEY") ?? "").trim().replace(/^bearer\s+/i, "");
  const r = await fetch("https://api.instantly.ai" + path, {
    method,
    headers: body === undefined ? { Authorization: "Bearer " + key } : { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`instantly ${method} ${path} -> ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : {};
}
async function run(id: string) {
  return (await (await db(`ab_isb_runs?id=eq.${id}&select=*`)).json())[0];
}

// Email out of any n8n answer shape: first string that looks like an address.
export function pickEmail(data: unknown): string | null {
  const seen = new Set<unknown>();
  const walk = (v: unknown): string | null => {
    if (typeof v === "string") return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()) ? v.trim().toLowerCase() : null;
    if (!v || typeof v !== "object" || seen.has(v)) return null;
    seen.add(v);
    const o = v as Record<string, unknown>;
    for (const k of ["email", "work_email", "professional_email", "result"]) { const e = walk(o[k]); if (e) return e; }
    for (const x of Object.values(o)) { const e = walk(x); if (e) return e; }
    return null;
  };
  return walk(data);
}

async function sample(n: number) {
  const fm = await run("findmail");
  const isb = await run("pme-industrielles");
  const email = fm?.state?.account_email;
  if (!email) throw new Error("set ab_isb_runs('findmail').state.account_email");
  const acc = (await (await db(`linkfinderai_users?email=eq.${encodeURIComponent(email)}&select=token,credits`)).json())[0];
  if (!acc?.token) throw new Error("account not found");

  const done = new Set(((await (await db(`ab_isb_findmail?select=lead_id`)).json()) as any[]).map((r) => r.lead_id));
  const leads: any[] = [];
  let after: string | undefined;
  for (let i = 0; i < 30 && leads.length < n; i++) {
    const page = await ins("POST", "/api/v2/leads/list", { campaign: isb.state.campaign_id, limit: 100, ...(after ? { starting_after: after } : {}) });
    for (const l of page.items ?? []) {
      const li = l.payload?.linkedin;
      if (l.email && typeof li === "string" && /linkedin\.com\/in\//i.test(li) && !done.has(l.id)) leads.push(l);
    }
    after = page.next_starting_after;
    if (!after || !(page.items ?? []).length) break;
  }
  const batch = leads.slice(0, n);
  const rows: any[] = [];
  let shape: string[] | null = null; // key names of one n8n answer, to check pickEmail reads the right field
  const one = async (l: any) => {
    const t0 = Date.now();
    let found: string | null = null, http = 0;
    try {
      const r = await fetch(N8N, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "linkedin_profile_to_email", input_data: l.payload.linkedin, token: acc.token, source: "ab-isb-findmail" }),
        signal: AbortSignal.timeout(90000),
      });
      http = r.status;
      const body = await r.json().catch(() => null);
      if (!shape && body && typeof body === "object") shape = Object.keys(Array.isArray(body) ? (body[0] ?? {}) : body);
      found = pickEmail(body);
    } catch (_) { http = -1; }
    const row = { lead_id: l.id, http, found: !!found, same_as_explee: !!found && found === String(l.email).toLowerCase(),
      same_domain: !!found && found.split("@")[1] === String(l.email).toLowerCase().split("@")[1], ms: Date.now() - t0 };
    rows.push(row);
    // Saved one by one: a lookup takes ~40 s, so a batch can outlive the request.
    await db("ab_isb_findmail", { method: "POST", headers: { Prefer: "return=minimal,resolution=ignore-duplicates" }, body: JSON.stringify([row]) });
  };
  for (let i = 0; i < batch.length; i += 4) await Promise.all(batch.slice(i, i + 4).map(one));
  return { ran: rows.length, shape, ...(await totals()) };
}

async function totals() {
  const all: any[] = await (await db("ab_isb_findmail?select=http,found,same_as_explee,same_domain")).json();
  const n = all.length, f = all.filter((r) => r.found).length;
  return {
    measured: n, found: f, find_rate: n ? +(f / n).toFixed(3) : null,
    same_as_explee: all.filter((r) => r.same_as_explee).length,
    same_domain: all.filter((r) => r.same_domain).length,
    errors: all.filter((r) => r.http !== 200).length,
  };
}

Deno.serve(async (req) => {
  try {
    const { action, n } = await req.json().catch(() => ({}));
    const fm = await run("findmail");
    if (!fm || !fm.armed) return json({ error: "not armed" }, 403);
    if (action === "sample") {
      // Runs in the background: the gateway drops a request idle for 150 s, lookups take ~40 s each.
      // @ts-ignore EdgeRuntime is provided by Supabase
      EdgeRuntime.waitUntil(sample(Math.min(Math.max(1, Number(n) || 8), 24)).catch((e) => console.error("findmail", e)));
      return json({ started: true });
    }
    if (action === "totals") return json(await totals());
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message).slice(0, 400) }, 500);
  }
});
