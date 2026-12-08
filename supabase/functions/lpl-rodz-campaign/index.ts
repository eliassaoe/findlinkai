// Le P'tit Logiciel (Samuel): the Rodz intent leads ("job offers that mention Excel", docs/rodz.md) emailed from
// Instantly with the same copy, follow-ups and schedule as the active Explee campaign of project 39965.
// Owner, 8 Dec 2026. Keys from Supabase -> Edge Functions -> Secrets: EXPLEE_API_KEY, INSTANTLY_API_KEY.
// Gated by public.ab_isb_runs('lpl-rodz').armed for anything that writes. Responses carry counters and ids only.
//
// POST {"action":"explee_read"}              -> the Explee campaigns of project 39965 and the active one's settings
// POST {"action":"create", "copy":{...}}     -> creates the Instantly campaign (paused), stores its id   (armed)
// POST {"action":"add_leads","leads":[...]}  -> adds leads {email, first_name, last_name, company_name, website,
//                                               job_title, hook} to the campaign, skipping duplicates   (armed)
// POST {"action":"activate"} / {"action":"pause"}                                                      (armed)
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const RUN_ID = "lpl-rodz";
const PROJECT = 39965;
const IN = "https://api.instantly.ai";
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });

async function ins(method: string, path: string, body?: unknown) {
  const key = (Deno.env.get("INSTANTLY_API_KEY") ?? "").trim().replace(/^bearer\s+/i, "");
  const r = await fetch(IN + path, { method, headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`instantly ${method} ${path.split("?")[0]} -> ${r.status}: ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : {};
}
async function explee(path: string) {
  const r = await fetch("https://api.explee.com" + path, { headers: { "X-API-Key": Deno.env.get("EXPLEE_API_KEY") ?? "", "User-Agent": "lpl-rodz/1.0" } });
  const t = await r.text();
  if (!r.ok) throw new Error(`explee ${path.split("?")[0]} -> ${r.status}: ${t.slice(0, 200)}`);
  return JSON.parse(t);
}
async function getRow() {
  const r = await fetch(`${SB}/rest/v1/ab_isb_runs?id=eq.${RUN_ID}&select=*`, { headers: { apikey: SR, Authorization: "Bearer " + SR } });
  return (await r.json())[0];
}
async function saveState(state: unknown) {
  await fetch(`${SB}/rest/v1/ab_isb_runs?id=eq.${RUN_ID}`, {
    method: "PATCH",
    headers: { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ state, updated_at: new Date().toISOString() }),
  });
}

// Campaign-level settings only (no lead data): every scalar field, long texts kept whole.
async function exploreRead(id?: number) {
  const list = await explee(`/public/api/v1/autogtm/campaigns?project_id=${PROJECT}`);
  const items: any[] = list.items ?? list.campaigns ?? list.data ?? (Array.isArray(list) ? list : []);
  const summary = items.map((c) => ({ id: c.id, name: c.name, status: c.status }));
  const active = id ? { id } : (items.find((c) => /outreach|active|running/i.test(String(c.status))) ?? items[0]);
  const d = active ? await explee(`/public/api/v1/autogtm/campaigns/${active.id}`) : {};
  const settings: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(d)) {
    if (v === null) continue;
    if (typeof v === "object") { settings[k] = JSON.stringify(v).slice(0, 3000); continue; }
    settings[k] = v;
  }
  return { campaigns: summary, active_id: active?.id, settings };
}

// Same five pre-warmed mailboxes as the ISB arm B (only ones in the workspace); the owner decides.
const MAILBOXES = ["adam", "david", "diana", "howard", "jeffrey"].map((p) => `${p}@knitemboldennook.com`);

async function create(s: any, copy: any) {
  if (s.campaign_id) return { exists: s.campaign_id };
  const body = {
    name: "LPL - Rodz offres Excel (comme Explee)",
    campaign_schedule: copy.schedule,
    sequences: [{ steps: copy.steps }],
    email_list: copy.mailboxes ?? MAILBOXES,
    daily_limit: copy.daily_limit ?? 10,
    stop_on_reply: true,
    stop_on_auto_reply: false,
    link_tracking: false,
    open_tracking: false,
    text_only: true,
  };
  const c = await ins("POST", "/api/v2/campaigns", body);
  await saveState({ ...s, campaign_id: c.id });
  return { created: c.id, steps: copy.steps.length };
}

async function addLeads(s: any, leads: any[]) {
  if (!s.campaign_id) return { error: "create first" };
  const rows = leads.filter((l) => l.email).map((l) => ({
    email: l.email, first_name: l.first_name, last_name: l.last_name, company_name: l.company_name, website: l.website,
    custom_variables: { job_title: l.job_title ?? "", hook: l.hook ?? "", source: "rodz" },
  }));
  let added = 0;
  for (let i = 0; i < rows.length; i += 100) {
    const r = await ins("POST", "/api/v2/leads/add", { campaign_id: s.campaign_id, skip_if_in_campaign: true, skip_if_in_workspace: true, leads: rows.slice(i, i + 100) });
    added += r.leads_uploaded ?? 0;
  }
  return { sent: rows.length, added };
}

// Owner, 8 Dec: if sending from the ISB mailboxes is awkward, send from Explee instead, as a new campaign in the
// project, with the same instructions and follow-ups as the active campaign (copied from it at import time).
async function expleeImport(s: any, from: number, name: string, leads: any[]) {
  if (s.explee_task) return { exists: s.explee_task };
  const d = await explee(`/public/api/v1/autogtm/campaigns/${from}`);
  const rows = leads.filter((l) => l.email && l.first_name && l.last_name).map((l) => ({
    email: l.email, first_name: l.first_name, last_name: l.last_name,
    company_domain: l.company_domain || String(l.email).split("@")[1], job_title: l.job_title || "Dirigeant", linkedin_url: "",
  }));
  const r = await fetch("https://api.explee.com/public/api/v1/autogtm/campaigns/import", {
    method: "POST",
    headers: { "X-API-Key": Deno.env.get("EXPLEE_API_KEY") ?? "", "User-Agent": "lpl-rodz/1.0", "Content-Type": "application/json" },
    body: JSON.stringify({ project_id: PROJECT, name, leads: rows, instructions: d.instructions, followup_instructions: d.followup_instructions, language: "fr" }),
  });
  const t = await r.text();
  if (!r.ok) return { error: `import ${r.status}: ${t.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "<email>").slice(0, 600)}` };
  const j = JSON.parse(t);
  await saveState({ ...s, explee_task: j.task_id ?? j.id ?? null, explee_import: { name, rows: rows.length } });
  return { submitted: rows.length, task: j.task_id ?? j.id ?? null };
}
async function expleeImportStatus(s: any) {
  if (!s.explee_task) return { error: "no import" };
  const t = await explee(`/public/api/v1/autogtm/campaigns/import/${s.explee_task}`);
  return { status: JSON.stringify(t).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "<email>").slice(0, 1500) };
}

Deno.serve(async (req) => {
  try {
    const b = await req.json().catch(() => ({}));
    if (b.action === "explee_read") return json(await exploreRead(Number(b.id) || undefined));
    const row = await getRow();
    if (!row || !row.armed) return json({ error: "not armed" }, 403);
    const s = row.state ?? {};
    if (b.action === "create") return json(await create(s, b.copy));
    if (b.action === "add_leads") return json(await addLeads(s, b.leads ?? []));
    if (b.action === "activate") return json(await ins("POST", `/api/v2/campaigns/${s.campaign_id}/activate`, {}));
    if (b.action === "pause") return json(await ins("POST", `/api/v2/campaigns/${s.campaign_id}/pause`, {}));
    if (b.action === "explee_import") return json(await expleeImport(s, Number(b.from) || 278496, String(b.name), b.leads ?? []));
    if (b.action === "explee_import_status") return json(await expleeImportStatus(s));
    if (b.action === "get") { const c = await ins("GET", `/api/v2/campaigns/${s.campaign_id}`); return json({ status: c.status, steps: c.sequences?.[0]?.steps?.length, schedule: c.campaign_schedule }); }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message).slice(0, 400) }, 500);
  }
});
