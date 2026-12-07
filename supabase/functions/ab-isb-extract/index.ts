// A/B test ISB, step 2: fresh leads for arm B, same ICP as the Explee "PME industrielles" campaign (322338),
// straight from Explee to an Instantly lead list. Nothing is emailed. See workers/ab-isb/README.md.
//
// Keys come from Supabase -> Edge Functions -> Secrets: EXPLEE_API_KEY, INSTANTLY_API_KEY.
// Spending is gated by the row in public.ab_isb_runs: the function only spends while budget_credits > 0,
// and that row is only writable with the service role (RLS on, no policy). Anyone calling the URL without
// an armed budget gets "not armed". Responses carry counters only, never a name or an email.
//
// POST {"action":"prepare"}  -> dedup list of everyone Explee already emailed, filters, Instantly list
// Never pays twice for a person: each batch's people go into a dedup list excluded from every later search.
// POST {"action":"batch","max":N} -> starts or finishes one find-and-enrich run (<= N, max 250 contacts), pushes to Instantly
// POST {"action":"refresh_explee_dedup"} -> excludes everyone in Explee's campaign today (run before new batches)
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const RUN_ID = "pme-industrielles";
const CAMPAIGN = 322338;
const EX = "https://api.explee.com";
const IN = "https://api.instantly.ai";
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });

async function ex(method: string, path: string, body?: unknown) {
  const r = await fetch(EX + path, {
    method,
    headers: { "X-API-Key": Deno.env.get("EXPLEE_API_KEY") ?? "", "Content-Type": "application/json", "User-Agent": "ab-isb/1.0" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`explee ${method} ${path.split("?")[0]} -> ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : {};
}

async function ins(method: string, path: string, body?: unknown) {
  const key = (Deno.env.get("INSTANTLY_API_KEY") ?? "").trim().replace(/^bearer\s+/i, "");
  const r = await fetch(IN + path, {
    method,
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`instantly ${method} ${path} -> ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : {};
}

async function getRun() {
  const r = await fetch(`${SB}/rest/v1/ab_isb_runs?id=eq.${RUN_ID}&select=*`, { headers: { apikey: SR, Authorization: "Bearer " + SR } });
  return (await r.json())[0];
}

async function saveRun(patch: Record<string, unknown>) {
  await fetch(`${SB}/rest/v1/ab_isb_runs?id=eq.${RUN_ID}`, {
    method: "PATCH",
    headers: { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }),
  });
}

const items = (o: any) => o?.items ?? o?.leads ?? o?.data ?? o?.campaigns ?? [];

async function prepare(run: any) {
  const d = await ex("GET", `/public/api/v1/autogtm/campaigns/${CAMPAIGN}`);
  const people: any[] = [];
  for (let off = 0; ; off += 1000) {
    const rows = items(await ex("GET", `/public/api/v1/autogtm/campaigns/${CAMPAIGN}/leads?limit=1000&offset=${off}`));
    for (const r of rows) people.push({ first_name: r.first_name, last_name: r.last_name, company_domain: r.company_domain, email: r.email, linkedin_url: r.linkedin_url });
    if (rows.length < 1000) break;
  }
  const dl = await ex("POST", "/public/api/v1/dedup/people", { name: `ab-isb-pme-${Date.now()}`, people });
  const q = `Rôles : ${d.target_role}. Pays : ${d.target_geography}. Taille : ${d.target_company_size}. Critères : ${(d.positive_criteria ?? []).join("; ")}. Exclure : ${(d.negative_criteria ?? []).join("; ")}.`.slice(0, 3500);
  const f = await ex("POST", "/public/api/v1/search/nl-to-filters", { query: q });
  const pf = f.people_filters ?? {};
  delete pf.criteria; // AI criteria cost +0.1 credit per person each
  const cf = f.companies_filters ?? {};
  if (!cf.definition) cf.definition = d.keywords ?? d.offer;
  const lst = await ins("POST", "/api/v2/lead-lists", { name: "AB ISB - PME industrielles - arm B" });
  const state = { dedup_id: dl.id, people_filters: pf, company_filters: cf, list_id: lst.id, cursor: null, task_id: null, found: 0, added: 0, credits: 0, statuses: {} };
  await saveRun({ state });
  return { prepared: true, already_emailed: people.length, dedup_kept: dl.total, people_filters: Object.keys(pf), company_filters: Object.keys(cf) };
}

async function pushToInstantly(listId: string, contacts: any[]) {
  const leads = contacts.filter((c) => c.email).map((c) => ({
    email: c.email, first_name: c.first_name, last_name: c.last_name, company_name: c.company_name, website: c.company_domain,
    custom_variables: { title: c.title ?? "", linkedin: c.linkedin_url ?? "", email_status: c.email_status ?? "" },
  }));
  let added = 0;
  for (let i = 0; i < leads.length; i += 100) {
    const chunk = leads.slice(i, i + 100);
    try {
      const r = await ins("POST", "/api/v2/leads/add", { list_id: listId, leads: chunk });
      added += r.leads_uploaded ?? r.created_leads?.length ?? chunk.length;
    } catch (_) {
      for (const l of chunk) {
        try { await ins("POST", "/api/v2/leads", { list_id: listId, ...l }); added++; } catch (_) { /* skip */ }
      }
    }
  }
  return added;
}

// One-off: put everyone already in the Instantly list into an Explee dedup list (leads extracted before the rule).
async function seedOwnDedup(run: any) {
  const s = run.state ?? {};
  const people: any[] = [];
  let after: string | undefined;
  for (let i = 0; i < 50; i++) {
    const page = await ins("POST", "/api/v2/leads/list", { list_id: s.list_id, limit: 100, ...(after ? { starting_after: after } : {}) });
    for (const l of page.items ?? []) people.push({ first_name: l.first_name, last_name: l.last_name, company_domain: l.website, email: l.email, linkedin_url: l.payload?.linkedin ?? l.custom_variables?.linkedin });
    after = page.next_starting_after;
    if (!after || !(page.items ?? []).length) break;
  }
  if (!people.length) return { seeded: 0 };
  const dl = await ex("POST", "/public/api/v1/dedup/people", { name: `ab-isb-own-seed-${Date.now()}`, people });
  await saveRun({ state: { ...s, own_dedup_ids: [...(s.own_dedup_ids ?? []), dl.id] } });
  return { seeded: people.length, dedup_kept: dl.total };
}

// Before any new extraction: everyone Explee's campaign has in it TODAY (it keeps emailing new people after
// `prepare`) goes into a fresh dedup list excluded from every later search, so nobody already bought is paid again.
async function refreshExpleeDedup(run: any) {
  const s = run.state ?? {};
  const people: any[] = [];
  for (let off = 0; ; off += 1000) {
    const rows = items(await ex("GET", `/public/api/v1/autogtm/campaigns/${CAMPAIGN}/leads?limit=1000&offset=${off}`));
    for (const r of rows) people.push({ first_name: r.first_name, last_name: r.last_name, company_domain: r.company_domain, email: r.email, linkedin_url: r.linkedin_url });
    if (rows.length < 1000) break;
  }
  const dl = await ex("POST", "/public/api/v1/dedup/people", { name: `ab-isb-explee-refresh-${Date.now()}`, people });
  await saveRun({ state: { ...s, own_dedup_ids: [...(s.own_dedup_ids ?? []), dl.id] } });
  return { explee_people: people.length, dedup_kept: dl.total };
}

async function batch(run: any, max = 250) {
  const s = run.state ?? {};
  if (!s.list_id) return { error: "run prepare first" };
  if (!s.task_id) {
    if (Number(run.budget_credits) <= 0) return { done: true, reason: "budget used", found: s.found, added: s.added, credits: s.credits };
    const body: any = { people_filters: s.people_filters, company_filters: s.company_filters, max_contacts: Math.max(1, Math.min(250, Number(max) || 250)), preset: "basic", exclude_lists: [s.dedup_id, ...(s.own_dedup_ids ?? [])] };
    // No cursor: Explee ties it to the exclude lists, which grow after every batch. Excluded people are skipped and
    // not charged, so each run starts from page 1 and only new people come back.
    const t = await ex("POST", "/public/api/v1/find-and-enrich", body);
    await saveRun({ state: { ...s, task_id: t.task_id } });
    return { started: true };
  }
  const res = await ex("GET", `/public/api/v1/find-and-enrich/${s.task_id}`);
  const meta = res.meta ?? {};
  if (!["completed", "failed"].includes(meta.status)) {
    const m: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(meta)) if (typeof v !== "object") m[k] = v;
    return { waiting: meta.status, meta: m, contacts_so_far: (res.contacts ?? []).length };
  }
  const contacts = res.contacts ?? [];
  const credits = Number(meta.credits_charged ?? 0);
  const statuses = { ...(s.statuses ?? {}) };
  for (const c of contacts) statuses[String(c.email_status)] = (statuses[String(c.email_status)] ?? 0) + 1;
  const added = meta.status === "completed" ? await pushToInstantly(s.list_id, contacts) : 0;
  // RULE (owner, 4 Dec 2026): never pay twice for the same person. Everyone already extracted goes into a dedup list
  // that every later search excludes, including after filters change or the cursor is reset.
  const ownIds = [...(s.own_dedup_ids ?? [])];
  if (contacts.length) {
    const dl = await ex("POST", "/public/api/v1/dedup/people", {
      name: `ab-isb-own-${Date.now()}`,
      people: contacts.map((c: any) => ({ first_name: c.first_name, last_name: c.last_name, company_domain: c.company_domain, email: c.email, linkedin_url: c.linkedin_url })),
    });
    ownIds.push(dl.id);
  }
  const ns = { ...s, own_dedup_ids: ownIds, task_id: null, cursor: meta.has_more ? meta.next_cursor : null, found: s.found + contacts.length, added: s.added + added, credits: s.credits + credits, statuses, exhausted: !meta.has_more };
  await saveRun({ state: ns, budget_credits: Number(run.budget_credits) - credits - (meta.has_more ? 0 : Number(run.budget_credits)) });
  return { batch: meta.status, contacts: contacts.length, with_linkedin: contacts.filter((c: any) => c.linkedin_url).length, added, credits_batch: credits, totals: { found: ns.found, added: ns.added, credits: ns.credits, statuses } };
}

Deno.serve(async (req) => {
  try {
    const { action, max } = await req.json().catch(() => ({}));
    const run = await getRun();
    if (!run || !run.armed) return json({ error: "not armed" }, 403);
    if (action === "prepare") return json(await prepare(run));
    if (action === "batch") return json(await batch(run, max));
    if (action === "seed_own_dedup") return json(await seedOwnDedup(run));
    if (action === "refresh_explee_dedup") return json(await refreshExpleeDedup(run));
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message).slice(0, 300) }, 500);
  }
});
