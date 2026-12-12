// Change the targeting of an Explee AutoGTM campaign (owner, 8 Dec 2026: retarget each campaign at the profile of the
// people who reply, to cut the cost per reply / hot lead). PATCH /autogtm/campaigns/{id} with targeting fields only.
// Gated by public.ab_isb_runs('explee-patch').armed (the anon key is public). Returns the fields after the change.
// daily_limit_usd added 12 Dec 2026 (owner: move Omlod budget from TISAX/HDS to NIS2).
// Key from Supabase -> Edge Functions -> Secrets: EXPLEE_API_KEY.
//
// POST {"campaign":187263,"fields":{"positive_criteria":[...],"negative_criteria":[...],"target_role":"..."}}
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ALLOWED = ["positive_criteria", "negative_criteria", "target_role", "target_company_size", "target_geography", "example_clients", "offer", "customer_problem", "instructions", "followup_instructions", "target_url", "language", "reply_instructions", "daily_limit_usd", "keywords"];
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });

async function armed(id: string) {
  const r = await fetch(`${SB}/rest/v1/ab_isb_runs?id=eq.${id}&select=armed`, { headers: { apikey: SR, Authorization: "Bearer " + SR } });
  return !!(await r.json())[0]?.armed;
}

Deno.serve(async (req) => {
  try {
    if (!(await armed("explee-patch"))) return json({ error: "not armed" }, 403);
    const b = await req.json().catch(() => ({}));
    const id = Number(b.campaign);
    const fields: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(b.fields ?? {})) if (ALLOWED.includes(k)) fields[k] = v;
    if (!id || !Object.keys(fields).length) return json({ error: "campaign and fields required" }, 400);
    const h = { "X-API-Key": Deno.env.get("EXPLEE_API_KEY") ?? "", "User-Agent": "explee-patch/1.0", "Content-Type": "application/json" };
    const r = await fetch(`https://api.explee.com/public/api/v1/autogtm/campaigns/${id}`, { method: "PATCH", headers: h, body: JSON.stringify(fields) });
    const t = await r.text();
    if (!r.ok) return json({ error: `patch ${r.status}: ${t.slice(0, 400)}` }, 502);
    const g = await (await fetch(`https://api.explee.com/public/api/v1/autogtm/campaigns/${id}`, { headers: h })).json();
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(fields)) out[k] = g[k];
    return json({ ok: true, status: g.status, after: out });
  } catch (e) {
    return json({ error: String((e as Error).message).slice(0, 300) }, 500);
  }
});
