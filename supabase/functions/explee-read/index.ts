// Read-only window on the Explee AutoGTM API for analysis from SQL (owner, 8 Dec 2026: find the profile of the people
// who reply, per campaign, and retarget campaigns at them to cut the cost per reply / hot lead).
// GET only, and only under /public/api/v1/autogtm/ or /public/api/v1/billing/. Email addresses are masked in every
// response. Key from Supabase -> Edge Functions -> Secrets: EXPLEE_API_KEY.
//
// POST {"path":"/public/api/v1/autogtm/projects/37293/analytics","params":{"period":"30d"}}
// Gated by public.ab_isb_runs('explee-read').armed: the anon key is public, so this stays off between analyses.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
async function armed(id: string) {
  const r = await fetch(`${SB}/rest/v1/ab_isb_runs?id=eq.${id}&select=armed`, { headers: { apikey: SR, Authorization: "Bearer " + SR } });
  return !!(await r.json())[0]?.armed;
}
const mask = (t: string) => t.replace(/[\w.+-]+@([\w-]+\.[\w.]+)/g, "<email@$1>");

Deno.serve(async (req) => {
  try {
    if (!(await armed("explee-read"))) return json({ error: "not armed" }, 403);
    const b = await req.json().catch(() => ({}));
    const path = String(b.path ?? "");
    if (!/^\/public\/api\/v1\/(autogtm|billing)\/[\w\/.-]*$/.test(path)) return json({ error: "path not allowed" }, 400);
    const u = new URL("https://api.explee.com" + path);
    for (const [k, v] of Object.entries(b.params ?? {})) if (v !== null && v !== undefined) u.searchParams.set(k, String(v));
    const r = await fetch(u, { headers: { "X-API-Key": Deno.env.get("EXPLEE_API_KEY") ?? "", "User-Agent": "explee-read/1.0" } });
    const t = await r.text();
    return new Response(mask(t), { status: r.status, headers: { "Content-Type": "application/json" } });
  } catch (e) {
    return json({ error: String((e as Error).message).slice(0, 300) }, 500);
  }
});
