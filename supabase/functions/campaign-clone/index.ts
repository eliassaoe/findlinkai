// Campaign clone (owner, 10 Dec 2026): run a proven Explee AutoGTM campaign on our own machine.
// Explee finds the people (its search API with the campaign's own targeting); LinkFinder AI's n8n finds the emails;
// BounceVerify (Apify) verifies; an LLM writes email 1 per lead from the campaign's own instructions; 4 approved
// follow-ups; sending from our Instantly mailboxes. See workers/campaign-clone/README.md.
//
// Secrets (Supabase -> Edge Functions -> Secrets): EXPLEE_API_KEY, INSTANTLY_API_KEY, APIFY_TOKEN, OPENROUTER_API_KEY.
// Rows: public.clone_campaigns (one per cloned campaign, gate + budget + state), public.clone_leads (the people).
// Every paid action needs clone_campaigns.armed = true and stays within budget_credits (Explee search credits).
// Nothing is sent: the Instantly campaign is created paused and only the owner activates it.
// Responses carry counts, except `preview` (company + subject + body, first name replaced by [prénom]).
//
// POST {"id":"isb-pme","action":"prepare","explee_campaign_id":322338,"client":"ISB"}   free
// POST {"id":..,"action":"search","n":100}            Explee people search (paid, armed, budget)
// POST {"id":..,"action":"find","n":12}               LinkFinder email lookups in the background (armed)
// POST {"id":..,"action":"verify_start"} / "verify_apply"   BounceVerify (armed)
// POST {"id":..,"action":"preview","n":5}             writes n emails, saves nothing (armed)
// POST {"id":..,"action":"write","n":20}              writes email 1 for verified leads (armed)
// POST {"id":..,"action":"followups_draft"}           4 follow-ups from followup_instructions -> state.followups_draft (armed)
// POST {"id":..,"action":"followups_approve","followups":[..]?}   owner's go: draft (or given texts) -> state.followups
// POST {"id":..,"action":"instantly_create","mailboxes":[..]}     paused Instantly campaign (armed)
// POST {"id":..,"action":"push","n":200}              written leads into the Instantly campaign (armed)
// POST {"id":..,"action":"status"}                    counts per stage, budget, settings
// POST {"action":"tick"}                              cron: one pass over every armed clone
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const EX = "https://api.explee.com/public/api/v1";
const N8N = "https://webhook-processor-production-a61c.up.railway.app/webhook/linkfinderapp";
const VERIFY_ACTOR = "bounceverify~bounceverify-email-verifier";
const DEFAULT_MODEL = "openai/gpt-4.1-mini";
const FOLLOWUP_DELAYS = [3, 4, 5, 7, 0]; // Instantly: a step's delay is the wait AFTER it
const SCHEDULE = { schedules: [{ name: "Jours ouvrés", timing: { from: "08:00", to: "17:00" },
  days: { "1": true, "2": true, "3": true, "4": true, "5": true, "0": false, "6": false }, timezone: "Europe/Belgrade" }] };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });

// ---------- plumbing --------------------------------------------------------------------------------------------
async function db(path: string, init: RequestInit = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { ...init, headers: { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json", ...(init.headers ?? {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`db ${path.split("?")[0]} -> ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
}
async function ex(method: string, path: string, body?: unknown) {
  const r = await fetch(EX + path, { method, headers: { "X-API-Key": Deno.env.get("EXPLEE_API_KEY") ?? "", "Content-Type": "application/json", "User-Agent": "campaign-clone/1.0" },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`explee ${method} ${path.split("?")[0]} -> ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : {};
}
async function ins(method: string, path: string, body?: unknown) {
  const key = (Deno.env.get("INSTANTLY_API_KEY") ?? "").trim().replace(/^bearer\s+/i, "");
  const r = await fetch("https://api.instantly.ai" + path, { method,
    headers: body === undefined ? { Authorization: "Bearer " + key } : { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`instantly ${method} ${path.split("?")[0]} -> ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : {};
}
async function apify(path: string, init: RequestInit = {}) {
  const r = await fetch("https://api.apify.com/v2" + path, { ...init, headers: { Authorization: `Bearer ${Deno.env.get("APIFY_TOKEN")}`, "Content-Type": "application/json", ...(init.headers ?? {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`apify ${path.split("?")[0]} -> ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
}
async function llm(model: string, system: string, user: string, maxTokens = 600) {
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", { method: "POST",
    headers: { Authorization: "Bearer " + (Deno.env.get("OPENROUTER_API_KEY") ?? ""), "Content-Type": "application/json" },
    body: JSON.stringify({ model, temperature: 0.3, max_tokens: maxTokens, response_format: { type: "json_object" },
      messages: [{ role: "system", content: system }, { role: "user", content: user }] }) });
  const t = await r.json();
  if (!r.ok) throw new Error("openrouter " + r.status + ": " + JSON.stringify(t).slice(0, 200));
  return { text: String(t.choices?.[0]?.message?.content ?? ""), cost: Number(t.usage?.cost ?? 0) };
}
const items = (o: any) => o?.items ?? o?.people ?? o?.results ?? o?.leads ?? o?.data ?? [];

async function getClone(id: string) { return (await db(`clone_campaigns?id=eq.${encodeURIComponent(id)}&select=*`))[0]; }
async function saveClone(id: string, patch: Record<string, unknown>) {
  await db(`clone_campaigns?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }) });
}
async function setStage(ids: string[], patch: Record<string, unknown>) {
  for (let i = 0; i < ids.length; i += 150) {
    await db(`clone_leads?id=in.(${ids.slice(i, i + 150).join(",")})`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }) });
  }
}

// ---------- pure helpers (exported for tests) --------------------------------------------------------------------
export const slug = (u: unknown) => { const m = String(u ?? "").toLowerCase().match(/linkedin\.com\/in\/([^/?#]+)/); return m ? decodeURIComponent(m[1]).replace(/\/$/, "") : ""; };
export const dom = (d: unknown) => String(d ?? "").toLowerCase().trim().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
const fold = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");
export function personKey(p: any): string | null {
  const li = slug(p.linkedin_url);
  if (li) return "li:" + li;
  const d = dom(p.company_domain);
  if (fold(p.first_name) && fold(p.last_name) && d) return "nd:" + fold(p.first_name) + "|" + fold(p.last_name) + "|" + d;
  return null;
}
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
// BounceVerify row -> ok only when the mailbox is confirmed and the domain is not catch-all.
export function verdict(row: any): "ok" | "bad" {
  const s = String(row?.status ?? "").toLowerCase();
  if (row?.is_disposable || row?.is_spamtrap || row?.is_catch_all) return "bad";
  return s === "valid" ? "ok" : "bad";
}
// The model's email, checked against the campaign's hard rules; null when it breaks one.
export function checkEmail(subject: string, body: string, paragraphs: number, maxWords: number, banned: string[]): string | null {
  const s = subject.trim(), b = body.replace(/\r/g, "").trim();
  if (!s || s.length > 70 || /https?:|www\.|@/.test(s + " " + b)) return "link or empty subject";
  const paras = b.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  if (paras.length !== paragraphs) return `paragraphs ${paras.length} != ${paragraphs}`;
  const words = paras.join(" ").split(/\s+/).filter(Boolean).length;
  if (words > maxWords) return `too long (${words} words)`;
  const low = " " + (s + " " + b).toLowerCase() + " ";
  // Whole words only ("PAC" must not match "espace"); punctuation like "!" is matched as is.
  const hit = banned.find((w) => {
    const x = String(w ?? "").toLowerCase().trim();
    if (!x) return false;
    if (!/\p{L}/u.test(x)) return low.includes(x);
    return new RegExp(`(^|[^\\p{L}\\d])${x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}\\d])`, "u").test(low);
  });
  if (hit) return "banned word: " + hit;
  return null;
}
// The model sometimes adds the greeting or a signature inside the paragraphs: drop them (we add both ourselves).
export function cleanParas(paras: string[]): string[] {
  const out = paras.map((x) => String(x).trim()).filter(Boolean);
  while (out.length && /^(bonjour|hello|hi|dear|madame|monsieur)\b/i.test(out[0]) && out[0].split(/\s+/).length <= 4) out.shift();
  while (out.length && (/^\[?(prénom|signature|first ?name)\]?$/i.test(out[out.length - 1]) ||
    (out[out.length - 1].split(/\s+/).length <= 3 && !/[.?!:]$/.test(out[out.length - 1])))) out.pop();
  return out;
}
const htmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const paraHtml = (n: number) => Array.from({ length: n }, (_, i) => `<div>{{l${i + 1}}}</div><div><br></div>`).join("");

// ---------- website text for personalisation ---------------------------------------------------------------------
async function siteText(domain: string) {
  if (!domain) return "";
  const base = "https://" + dom(domain);
  const get = async (u: string) => {
    try {
      const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (compatible; CloneBot/1.0)" }, signal: AbortSignal.timeout(8000), redirect: "follow" });
      return r.ok ? (await r.text()).slice(0, 400000) : "";
    } catch (_) { return ""; }
  };
  const html = await get(base);
  const strip = (h: string) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/\s+/g, " ").trim();
  return strip(html).slice(0, 3000);
}

// ---------- 1. prepare ----------------------------------------------------------------------------------------
async function contactedPeople(campaignId: number) {
  const people: any[] = [];
  for (let off = 0; ; off += 5000) {
    const rows = items(await ex("GET", `/autogtm/campaigns/${campaignId}/leads?limit=5000&offset=${off}`));
    for (const r of rows) people.push({ first_name: r.first_name, last_name: r.last_name, company_domain: r.company_domain, email: r.email, linkedin_url: r.linkedin_url });
    if (rows.length < 5000) break;
  }
  return people;
}
async function dedupList(name: string, people: any[]) {
  const d = await ex("POST", "/dedup/people", { name, people });
  return { id: d.id ?? d.list_id, total: d.total ?? people.length };
}
async function prepare(id: string, b: any) {
  const existing = await getClone(id);
  const cid = Number(b.explee_campaign_id ?? existing?.explee_campaign_id);
  if (!cid) return { error: "explee_campaign_id needed" };
  const d = await ex("GET", `/autogtm/campaigns/${cid}`);
  const q = `Rôles : ${d.target_role}. Pays : ${d.target_geography}. Taille : ${d.target_company_size}. Critères : ${(d.positive_criteria ?? []).join("; ")}. Exclure : ${(d.negative_criteria ?? []).join("; ")}.`.slice(0, 2400);
  const f = await ex("POST", "/search/nl-to-filters", { query: q });
  const people_filters = { ...(f.people_filters ?? {}) }; delete people_filters.criteria; // +0.1 credit per person each
  // nl-to-filters sometimes returns all roles as one "A / B / C" title: split, and ask again on the roles alone if few.
  let titles: string[] = (people_filters.job_titles ?? []).flatMap((t: string) => String(t).split(/\s*[\/;]\s*/)).map((t: string) => t.trim()).filter(Boolean);
  if (titles.length < 5) {
    const g = await ex("POST", "/search/nl-to-filters", { query: `Postes ciblés (titres de poste séparés) : ${d.target_role}`.slice(0, 2400) });
    titles = [...titles, ...(g.people_filters?.job_titles ?? []).flatMap((t: string) => String(t).split(/\s*[\/;]\s*/))].map((t) => t.trim()).filter(Boolean);
  }
  if (Array.isArray(b.job_titles) && b.job_titles.length) titles = b.job_titles;
  people_filters.job_titles = [...new Set(titles)].slice(0, 20);
  const company_filters = { ...(f.companies_filters ?? f.company_filters ?? {}) };
  if (Array.isArray(company_filters.criteria)) company_filters.criteria = company_filters.criteria.slice(0, 3);
  // Exclude everyone ANY campaign of the same Explee project already emailed (a new segment of a client must not
  // re-contact people from its older campaigns), not only this campaign's own leads.
  const lst = await ex("GET", `/autogtm/campaigns`);
  const all = lst?.campaigns ?? items(lst);
  const sibling = all.filter((x: any) => Number(x.project_id) === Number(d.project_id)).map((x: any) => Number(x.id));
  const contacted: any[] = [];
  for (const sid of [...new Set([cid, ...sibling])]) contacted.push(...(await contactedPeople(sid)));
  const dl = contacted.length ? await dedupList(`clone-${id}-explee-${Date.now()}`, contacted) : { id: null, total: 0 };
  const state = {
    ...(existing?.state ?? {}),
    brief: { name: d.name, language: d.language ?? "fr", offer: d.offer, customer_problem: d.customer_problem, instructions: d.instructions,
      followup_instructions: d.followup_instructions, reply_instructions: d.reply_instructions },
    people_filters, company_filters,
    explee_dedup_id: dl.id, explee_contacted: contacted.length, own_dedup_ids: existing?.state?.own_dedup_ids ?? [],
    paragraphs: existing?.state?.paragraphs ?? Number(b.paragraphs ?? 4),
    max_words: existing?.state?.max_words ?? Number(b.max_words ?? 60),
    banned: existing?.state?.banned ?? (b.banned ?? []),
    model: existing?.state?.model ?? DEFAULT_MODEL,
    prepared_at: new Date().toISOString(),
  };
  if (existing) await saveClone(id, { explee_campaign_id: cid, client: b.client ?? existing.client, state });
  else await db("clone_campaigns", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ id, explee_campaign_id: cid, client: b.client ?? null, state }) });
  return { prepared: id, campaign: d.name, explee_contacted_excluded: contacted.length, people_filter_keys: Object.keys(people_filters).filter((k) => people_filters[k] != null),
    company_criteria: company_filters.criteria?.length ?? 0, job_titles: people_filters.job_titles?.length ?? 0 };
}

// ---------- 2. search ---------------------------------------------------------------------------------------------
async function search(c: any, n: number) {
  const s = c.state;
  const perPerson = 1 + 0.1 * (s.company_filters?.criteria?.length ?? 0);
  n = Math.min(n, 1000, Math.floor(Number(c.budget_credits) / perPerson));
  if (n < 1) return { error: "budget" };
  let own: string[] = s.own_dedup_ids ?? [];
  if (own.length > 90) { // Explee takes 100 lists per request: fold ours into one
    const all = await db(`clone_leads?clone_id=eq.${encodeURIComponent(c.id)}&select=first_name,last_name,company_domain,linkedin_url`);
    own = [(await dedupList(`clone-${c.id}-own-merged-${Date.now()}`, all)).id];
  }
  const got = items(await ex("POST", "/search/people", { people_filters: s.people_filters, company_filters: s.company_filters, page: 1, page_size: n,
    exclude_lists: [s.explee_dedup_id, ...own].filter(Boolean) }));
  const rows: any[] = []; const seen = new Set<string>();
  // Companies the brief excludes by name (e.g. national groups): Explee's filters let some through, so drop them here.
  const ex_names: string[] = (s.exclude_companies ?? []).map((x: string) => fold(x)).filter(Boolean);
  let excluded = 0;
  for (const p of got) {
    const k = personKey(p);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    const cn = fold(p.company_name) + " " + fold(dom(p.company_domain).split(".")[0]);
    if (ex_names.some((x) => cn.includes(x))) { excluded++; continue; }
    rows.push({ clone_id: c.id, person_key: k, explee_person_id: p.person_id ?? p.id ?? null, first_name: p.first_name ?? null, last_name: p.last_name ?? null,
      title: p.title ?? null, linkedin_url: p.linkedin_url ?? null, company_name: p.company_name ?? null, company_domain: dom(p.company_domain) || null,
      company_city: p.company_city ?? null, stage: slug(p.linkedin_url) ? "new" : "no_linkedin" });
  }
  if (rows.length) await db("clone_leads?on_conflict=clone_id,person_key", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(rows) });
  // Never pay twice: everyone returned (even duplicates) joins an exclusion list used by every later search.
  if (got.length) own = [...own, (await dedupList(`clone-${c.id}-${Date.now()}`, got.map((p: any) => ({ first_name: p.first_name, last_name: p.last_name,
    company_domain: p.company_domain, linkedin_url: p.linkedin_url })))).id];
  const spent = got.length * perPerson;
  await saveClone(c.id, { budget_credits: Math.max(0, Number(c.budget_credits) - spent), state: { ...s, own_dedup_ids: own, searched: (s.searched ?? 0) + got.length } });
  return { returned: got.length, new_leads: rows.length, excluded_companies: excluded, with_linkedin: rows.filter((r) => r.stage === "new").length, credits_est: Math.round(spent * 10) / 10 };
}

// ---------- 2b. find-and-enrich (1 Jan 2027, owner) ------------------------------------------------------------------
// Explee searches for free and charges 1.5 credits only per email found. Tried first; any error, an empty batch or a
// job stuck 30 min turns it off for 6 h and the normal search (2.) takes over, so it can never cost volume.
// Off for good on a clone with state.fae = false.
async function faeOff(c: any, why: string) {
  await saveClone(c.id, { state: { ...c.state, fae_task: null, fae_off_until: new Date(Date.now() + 6 * 3600e3).toISOString(), fae_last_error: why } });
  return { fae: "off", why };
}
async function faeStart(c: any, n: number) {
  const s = c.state;
  if (s.fae === false || (s.fae_off_until && Date.parse(s.fae_off_until) > Date.now())) return null;
  n = Math.min(n, 500, Math.floor(Number(c.budget_credits) / 1.5));
  if (n < 1) return null;
  let own: string[] = s.own_dedup_ids ?? [];
  if (own.length > 90) {
    const all = await db(`clone_leads?clone_id=eq.${encodeURIComponent(c.id)}&select=first_name,last_name,company_domain,linkedin_url`);
    own = [(await dedupList(`clone-${c.id}-own-merged-${Date.now()}`, all)).id];
  }
  try {
    const r = await ex("POST", "/find-and-enrich", { people_filters: s.people_filters, company_filters: s.company_filters, max_contacts: n, preset: "basic",
      exclude_lists: [s.explee_dedup_id, ...own].filter(Boolean) });
    if (!r?.task_id) { await faeOff(c, "no task_id"); return null; }
    await saveClone(c.id, { state: { ...s, own_dedup_ids: own, fae_task: { id: r.task_id, at: new Date().toISOString(), n } } });
    return { fae: "started", n };
  } catch (e) { await faeOff(c, "start: " + String((e as Error).message).slice(0, 150)); return null; }
}
async function faePoll(c: any) {
  const s = c.state, t = s.fae_task;
  if (!t) return null;
  let r: any;
  try { r = await ex("GET", `/find-and-enrich/${t.id}`); } catch (e) { return await faeOff(c, "poll: " + String((e as Error).message).slice(0, 150)); }
  const st = r?.meta?.status;
  if (st === "pending") return Date.now() - Date.parse(t.at) > 30 * 60000 ? await faeOff(c, "stuck") : { fae: "pending" };
  if (st !== "completed") return await faeOff(c, "failed: " + JSON.stringify(r?.meta?.error ?? st).slice(0, 150));
  const got: any[] = r.contacts ?? [];
  const rows: any[] = []; const seen = new Set<string>();
  const ex_names: string[] = (s.exclude_companies ?? []).map((x: string) => fold(x)).filter(Boolean);
  let excluded = 0;
  for (const p of got) {
    const k = personKey(p);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    const cn = fold(p.company_name) + " " + fold(dom(p.company_domain).split(".")[0]);
    if (ex_names.some((x) => cn.includes(x))) { excluded++; continue; }
    const email = typeof p.email === "string" && /@/.test(p.email) ? p.email.trim().toLowerCase() : null;
    rows.push({ clone_id: c.id, person_key: k, explee_person_id: null, first_name: p.first_name ?? null, last_name: p.last_name ?? null,
      title: p.title ?? null, linkedin_url: p.linkedin_url ?? null, company_name: p.company_name ?? null, company_domain: dom(p.company_domain) || null,
      company_city: null, email, stage: email ? "email_found" : (slug(p.linkedin_url) ? "new" : "no_linkedin") });
  }
  if (rows.length) await db("clone_leads?on_conflict=clone_id,person_key", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(rows) });
  let own: string[] = s.own_dedup_ids ?? [];
  if (got.length) own = [...own, (await dedupList(`clone-${c.id}-fae-${Date.now()}`, got.map((p: any) => ({ first_name: p.first_name, last_name: p.last_name,
    company_domain: p.company_domain, linkedin_url: p.linkedin_url })))).id];
  const charged = Number(r?.meta?.credits_charged ?? got.length * 1.5);
  await saveClone(c.id, { budget_credits: Math.max(0, Number(c.budget_credits) - charged), state: { ...s, fae_task: null, own_dedup_ids: own,
    searched: (s.searched ?? 0) + got.length, fae_found: (s.fae_found ?? 0) + rows.length,
    ...(got.length ? {} : { fae_off_until: new Date(Date.now() + 6 * 3600e3).toISOString(), fae_last_error: "empty batch" }) } });
  return { fae: "completed", found: got.length, new_leads: rows.length, excluded_companies: excluded, credits: charged };
}

// ---------- 3. find (LinkFinder's own n8n) ------------------------------------------------------------------------
async function find(c: any, n: number) {
  const accEmail = c.state.account_email ?? (await db("ab_isb_runs?id=eq.findmail&select=state"))[0]?.state?.account_email;
  if (!accEmail) throw new Error("set clone_campaigns.state.account_email");
  const acc = (await db(`linkfinderai_users?email=eq.${encodeURIComponent(accEmail)}&select=token`))[0];
  if (!acc?.token) throw new Error("account not found");
  // Leads with a LinkedIn URL first; then people Explee gave without one: name + company -> LinkedIn (1 credit) -> email.
  let batch: any[] = await db(`clone_leads?clone_id=eq.${encodeURIComponent(c.id)}&stage=eq.new&select=id,linkedin_url,first_name,last_name,company_name,company_domain&order=created_at&limit=${n}`);
  if (!batch.length) batch = await db(`clone_leads?clone_id=eq.${encodeURIComponent(c.id)}&stage=eq.no_linkedin&company_name=not.is.null&select=id,first_name,last_name,company_name,company_domain&order=created_at&limit=${n}`);
  if (!batch.length) return { picked: 0 };
  await setStage(batch.map((l) => l.id), { stage: "finding" });
  const call = async (type: string, input: string) => {
    const r = await fetch(N8N, { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(110000),
      body: JSON.stringify({ type, input_data: input, token: acc.token, source: "campaign-clone" }) });
    if (!r.ok) throw new Error("http " + r.status);
    return await r.json().catch(() => null);
  };
  const one = async (l: any) => {
    let email: string | null = null, err: string | null = null, li: string | null = l.linkedin_url ?? null;
    try {
      if (!li) {
        const m = JSON.stringify(await call("lead_full_name_to_linkedin_url", `${l.first_name ?? ""} ${l.last_name ?? ""} ${l.company_name ?? ""}`.trim()))
          .match(/https?:\/\/[a-z]{0,3}\.?linkedin\.com\/in\/[^"\\\s?#]+/i);
        li = m ? m[0] : null;
        if (li) await setStage([l.id], { linkedin_url: li });
      }
      if (li) email = pickEmail(await call("linkedin_profile_to_email", li));
    } catch (e) { err = String((e as Error).message).slice(0, 80); }
    // Fallback (1 Jan 2027): LinkFinder found nothing -> Explee basic email from name + company domain,
    // 1.5 credits charged only when found (~50% of the misses). Off with state.explee_email_fallback = false.
    if (!email && c.state.explee_email_fallback !== false && l.first_name && l.last_name && l.company_domain) {
      try {
        const r = await ex("POST", "/enrich/email", { first_name: l.first_name, last_name: l.last_name, company_domain: l.company_domain, preset: "basic" });
        if (r?.email && /@/.test(r.email)) { email = String(r.email).toLowerCase(); err = null; }
      } catch (_) { /* keep LinkFinder's result */ }
    }
    await setStage([l.id], email ? { stage: "email_found", email, error: null } : { stage: err ? "find_error" : (li ? "no_email" : "no_linkedin_found"), error: err });
  };
  // @ts-ignore EdgeRuntime is provided by Supabase
  EdgeRuntime.waitUntil((async () => { for (let i = 0; i < batch.length; i += 5) await Promise.all(batch.slice(i, i + 5).map(one)); })());
  return { picked: batch.length };
}

// ---------- 4. verify ---------------------------------------------------------------------------------------------
async function verifyStart(c: any) {
  const rows: any[] = await db(`clone_leads?clone_id=eq.${encodeURIComponent(c.id)}&stage=eq.email_found&select=id,email&limit=5000`);
  if (!rows.length) return { to_verify: 0 };
  const r = await apify(`/acts/${VERIFY_ACTOR}/runs`, { method: "POST", body: JSON.stringify({ emails: [...new Set(rows.map((x) => x.email))] }) });
  await setStage(rows.map((x) => x.id), { stage: "verifying" });
  await saveClone(c.id, { state: { ...c.state, verify_runs: [...(c.state.verify_runs ?? []), { id: r.data.id, dataset: r.data.defaultDatasetId }] } });
  return { to_verify: rows.length };
}
async function verifyApply(c: any) {
  const runs = c.state.verify_runs ?? []; const left: any[] = [];
  let ok = 0, bad = 0;
  for (const run of runs) {
    const info = await apify(`/actor-runs/${run.id}`);
    if (["READY", "RUNNING"].includes(info.data.status)) { left.push(run); continue; }
    const out = info.data.status === "SUCCEEDED" ? await apify(`/datasets/${run.dataset}/items?clean=true&limit=10000`) : [];
    const v = new Map<string, "ok" | "bad">();
    for (const it of out) { const e = String(it.email ?? "").toLowerCase(); if (e && v.get(e) !== "bad") v.set(e, verdict(it)); }
    const waiting: any[] = await db(`clone_leads?clone_id=eq.${encodeURIComponent(c.id)}&stage=eq.verifying&select=id,email&limit=10000`);
    const okIds = waiting.filter((w) => v.get(w.email) === "ok").map((w) => w.id);
    const badIds = waiting.filter((w) => v.has(w.email) && v.get(w.email) !== "ok").map((w) => w.id);
    await setStage(okIds, { stage: "verified", email_check: "ok" });
    await setStage(badIds, { stage: "bad_email", email_check: "bad" });
    ok += okIds.length; bad += badIds.length;
  }
  if (!left.length) { // every run read: anything still "verifying" was not in any output -> verify again later
    const lost: any[] = await db(`clone_leads?clone_id=eq.${encodeURIComponent(c.id)}&stage=eq.verifying&select=id&limit=10000`);
    await setStage(lost.map((x) => x.id), { stage: "email_found" });
  }
  await saveClone(c.id, { state: { ...c.state, verify_runs: left } });
  return { ok, bad, runs_pending: left.length };
}

// ---------- 5. write email 1 --------------------------------------------------------------------------------------
async function writeOne(c: any, l: any) {
  const s = c.state, br = s.brief ?? {};
  const system = [
    `You write the FIRST cold email of a campaign, in ${br.language === "fr" ? "French" : br.language ?? "French"}, exactly as the campaign's own instructions say.`,
    "Campaign offer: " + (br.offer ?? ""), "Customer problem: " + (br.customer_problem ?? ""),
    "Campaign writing instructions (follow them to the letter, they override anything else):\n" + String(br.instructions ?? "").slice(0, 5000),
    `Output JSON only: {"subject": "...", "paragraphs": ["...", ...]} with exactly ${s.paragraphs} paragraphs.`,
    "No greeting line and no signature in paragraphs: they are added around them. Only facts read on the website for the personal detail; in doubt, the trade alone.",
  ].join("\n\n");
  const user = `Prospect: ${l.title ?? ""} at ${l.company_name ?? ""}${l.company_city ? ", " + l.company_city : ""}.\nCompany name for the subject: ${l.company_name ?? ""}\n\nWebsite text:\n${(await siteText(l.company_domain)) || "(unreadable)"}`;
  let cost = 0;
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await llm(s.model ?? DEFAULT_MODEL, system, user); cost += r.cost;
    try {
      const o = JSON.parse(r.text.replace(/^```json|```$/g, ""));
      const paras = cleanParas(o.paragraphs ?? []);
      const subject = String(o.subject ?? "").trim();
      const problem = checkEmail(subject, paras.join("\n\n"), s.paragraphs, s.max_words, s.banned ?? []);
      if (!problem) return { subject, paras, cost };
    } catch (_) { /* retry */ }
  }
  return { subject: null, paras: null, cost };
}
async function write(c: any, n: number, preview: boolean) {
  const rows: any[] = await db(`clone_leads?clone_id=eq.${encodeURIComponent(c.id)}&stage=eq.verified&select=id,first_name,title,company_name,company_domain,company_city&limit=${n}`);
  const out: any[] = []; let cost = 0, failed = 0, written = 0;
  for (let i = 0; i < rows.length; i += 5) {
    await Promise.all(rows.slice(i, i + 5).map(async (l) => {
      const w = await writeOne(c, l); cost += w.cost;
      if (!w.subject) { failed++; if (!preview) await setStage([l.id], { stage: "write_failed" }); return; }
      if (preview) { out.push({ company: l.company_name, subject: w.subject, body: ["Bonjour [prénom],", ...w.paras, "[signature]"].join("\n\n") }); return; }
      await setStage([l.id], { stage: "written", subject1: w.subject, body1: w.paras.join("\n\n") }); written++;
    }));
  }
  return preview ? { preview: out, failed, cost_usd: cost } : { written, failed, cost_usd: cost };
}

// ---------- 6. follow-ups -----------------------------------------------------------------------------------------
async function followupsDraft(c: any) {
  const s = c.state, br = s.brief ?? {};
  const system = [
    `You write 4 follow-up emails (touches 2 to 5) of a cold email sequence, in ${br.language === "fr" ? "French" : br.language ?? "French"}, sent in the same thread with no subject.`,
    "Campaign offer: " + (br.offer ?? ""),
    "The campaign's follow-up instructions:\n" + String(br.followup_instructions ?? "").slice(0, 4000),
    "If those instructions define several follow-ups (first, second, third...), follow-ups 1..N are exactly those, in order, following each model and its word-for-word sentences; only the remaining ones are new. If they define one, it is follow-up 1.",
    "New follow-ups keep the same rules (tone, length, forbidden words, vouvoiement, no link) and must NOT repeat any sentence of another follow-up or of the model. Angles for new ones, in this order of use: a simple question about their current situation; how little effort the next step asks of them; a short, polite last note (no guilt, door left open). The sequence always ends with the polite last note.",
    "Never write a link: where a model shows [lien] or a booking link, drop that sentence.",
    'Output JSON only: {"followups": [["paragraph", ...], ...]} — 4 items, each a list of short paragraphs, no greeting line, no signature.',
  ].join("\n\n");
  // One-off per campaign, so a stronger model; each follow-up is checked like email 1 (word cap, banned words, no link).
  const cap = Number(s.followup_max_words ?? 35);
  let cost = 0, f: string[][] = [], problems: string[] = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await llm(s.followup_model ?? "anthropic/claude-sonnet-4.5", system + `\n\nHard limits: at most ${cap} words each, none of these words: ${(s.banned ?? []).join(", ")}.`, "Write them.", 1500);
    cost += r.cost;
    try {
      const o = JSON.parse(r.text.replace(/^```json\s*|```$/g, ""));
      f = (o.followups ?? []).slice(0, 4).map((p: string[]) => cleanParas(p));
      problems = f.map((p, i) => { const e = checkEmail("x", p.join("\n\n"), p.length, cap, s.banned ?? []); return e ? `#${i + 1}: ${e}` : ""; }).filter(Boolean);
      if (f.length === 4 && !problems.length) break;
    } catch (_) { problems = ["unreadable answer"]; }
  }
  await saveClone(c.id, { state: { ...s, followups_draft: f } });
  return { followups_draft: f.map((p: string[]) => ["Bonjour [prénom],", ...p, "[signature]"].join("\n\n")), problems, cost_usd: cost };
}
async function followupsApprove(c: any, given?: string[][]) {
  const f = given ?? c.state.followups_draft;
  if (!Array.isArray(f) || f.length !== 4) return { error: "need 4 follow-ups" };
  await saveClone(c.id, { state: { ...c.state, followups: f, followups_approved_at: new Date().toISOString() } });
  return { approved: f.length };
}

// ---------- 7. Instantly campaign + 8. push -------------------------------------------------------------------------
const stepHtml = (paras: string[]) => `<div>Bonjour {{firstName}},</div><div><br></div>` +
  paras.map((p) => `<div>${htmlEsc(p)}</div><div><br></div>`).join("") + `<div>{{sendingAccountFirstName}}</div>`;
async function instantlyCreate(c: any, mailboxes: string[]) {
  const s = c.state;
  if (s.instantly_campaign_id) return { exists: true };
  if (!Array.isArray(s.followups) || s.followups.length !== 4) return { error: "approve the follow-ups first" };
  const first = `<div>Bonjour {{firstName}},</div><div><br></div>` + paraHtml(s.paragraphs) + `<div>{{sendingAccountFirstName}}</div>`;
  const steps = [{ type: "email", delay: FOLLOWUP_DELAYS[0], variants: [{ subject: "{{subject1}}", body: first }] },
    ...s.followups.map((p: string[], i: number) => ({ type: "email", delay: FOLLOWUP_DELAYS[i + 1], variants: [{ subject: "", body: stepHtml(p) }] }))];
  const camp = await ins("POST", "/api/v2/campaigns", { name: `Clone - ${c.client ?? ""} - ${s.brief?.name ?? c.id}`.slice(0, 120), campaign_schedule: SCHEDULE,
    sequences: [{ steps }], email_list: mailboxes, daily_limit: Math.max(1, Number(c.daily_target) || 50), stop_on_reply: true, stop_on_auto_reply: false,
    link_tracking: false, open_tracking: false, text_only: true, prioritize_new_leads: false });
  await saveClone(c.id, { state: { ...s, instantly_campaign_id: camp.id, mailboxes } });
  return { created: true, steps: steps.length, mailboxes: mailboxes.length };
}
async function push(c: any, n: number) {
  const cid = c.state.instantly_campaign_id;
  if (!cid) return { error: "create the Instantly campaign first" };
  const rows: any[] = await db(`clone_leads?clone_id=eq.${encodeURIComponent(c.id)}&stage=eq.written&select=id,email,first_name,last_name,company_name,company_domain,subject1,body1&limit=${n}`);
  let added = 0;
  for (let i = 0; i < rows.length; i += 100) {
    const chunk = rows.slice(i, i + 100);
    const leads = chunk.map((l) => {
      const paras = String(l.body1 ?? "").split(/\n\s*\n/);
      const vars: Record<string, string> = { subject1: l.subject1 ?? "" };
      paras.forEach((p, j) => { vars["l" + (j + 1)] = p; });
      return { email: l.email, first_name: l.first_name, last_name: l.last_name, company_name: l.company_name, website: l.company_domain, custom_variables: vars };
    });
    const r = await ins("POST", "/api/v2/leads/add", { campaign_id: cid, skip_if_in_workspace: true, skip_if_in_campaign: true, leads });
    added += r.leads_uploaded ?? 0;
    await setStage(chunk.map((l) => l.id), { stage: "pushed" });
  }
  return { pushed: rows.length, uploaded: added };
}

// ---------- status + tick ------------------------------------------------------------------------------------------
async function status(c: any) {
  const rows: any[] = await db(`clone_leads?clone_id=eq.${encodeURIComponent(c.id)}&select=stage`);
  const stages: Record<string, number> = {};
  for (const r of rows) stages[r.stage] = (stages[r.stage] ?? 0) + 1;
  const s = c.state ?? {};
  return { id: c.id, client: c.client, explee_campaign_id: c.explee_campaign_id, armed: c.armed, budget_credits: Number(c.budget_credits), daily_target: c.daily_target,
    stages, total: rows.length, searched: s.searched ?? 0, explee_contacted_excluded: s.explee_contacted ?? 0, own_dedup_lists: (s.own_dedup_ids ?? []).length,
    verify_runs_pending: (s.verify_runs ?? []).length, followups: Array.isArray(s.followups) ? "approved" : Array.isArray(s.followups_draft) ? "draft" : "none",
    instantly_campaign: !!s.instantly_campaign_id, autopush: !!s.autopush };
}
async function tick(c: any) {
  const done: Record<string, unknown> = {};
  // leads stuck in "finding" for 30 min (worker killed) go back to the queue
  const stale = new Date(Date.now() - 30 * 60000).toISOString();
  await db(`clone_leads?clone_id=eq.${encodeURIComponent(c.id)}&stage=eq.finding&updated_at=lt.${stale}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ stage: "new" }) });
  if ((c.state.verify_runs ?? []).length) done.verify_apply = await verifyApply(c = await getClone(c.id));
  const st = (await status(c)).stages;
  const pipe = (st.new ?? 0) + (st.finding ?? 0) + (st.email_found ?? 0) + (st.verifying ?? 0) + (st.verified ?? 0) + (st.written ?? 0);
  const target = Math.max(0, Number(c.daily_target) || 0);
  if (c.state.fae_task) { const fp = await faePoll(c = await getClone(c.id)); if (fp) done.fae = fp; c = await getClone(c.id); }
  if (target && pipe < target * 3 && Number(c.budget_credits) > 0 && !c.state.fae_task) {
    const need = target * 3 - pipe + 50;
    done.search = (await faeStart(c, Math.min(500, need))) ?? await search(c = await getClone(c.id), Math.min(250, need));
  }
  done.find = await find(c, 10);
  if ((st.email_found ?? 0) >= 50) done.verify_start = await verifyStart(c = await getClone(c.id));
  if (st.verified) {
    // @ts-ignore background: website fetch + LLM per lead
    EdgeRuntime.waitUntil(write(await getClone(c.id), 15, false).catch((e) => console.error("write", e)));
    done.write = "started";
  }
  if (c.state.autopush && c.state.instantly_campaign_id && st.written) done.push = await push(await getClone(c.id), 200);
  return done;
}

Deno.serve(async (req) => {
  try {
    const b = await req.json().catch(() => ({}));
    if (b.action === "tick") {
      const armed: any[] = await db("clone_campaigns?armed=eq.true&select=*");
      const out: Record<string, unknown> = {};
      for (const c of armed) { try { out[c.id] = await tick(c); } catch (e) { out[c.id] = { error: String((e as Error).message).slice(0, 200) }; } }
      return json(out);
    }
    const id = String(b.id ?? "");
    if (!/^[a-z0-9-]{2,60}$/.test(id)) return json({ error: "id" }, 400);
    if (b.action === "prepare") return json(await prepare(id, b));
    const c = await getClone(id);
    if (!c) return json({ error: "unknown clone, prepare first" }, 404);
    if (b.action === "status") return json(await status(c));
    if (!c.armed) return json({ error: "not armed" }, 403);
    switch (b.action) {
      case "search": return json(await search(c, Math.max(1, Number(b.n) || 100)));
      case "find": return json(await find(c, Math.min(Math.max(1, Number(b.n) || 10), 10)));
      case "verify_start": return json(await verifyStart(c));
      case "verify_apply": return json(await verifyApply(c));
      case "preview": return json(await write(c, Math.min(Number(b.n) || 5, 10), true));
      case "write": return json(await write(c, Math.min(Number(b.n) || 20, 40), false));
      case "followups_draft": return json(await followupsDraft(c));
      case "followups_approve": return json(await followupsApprove(c, b.followups));
      case "instantly_create": return json(await instantlyCreate(c, Array.isArray(b.mailboxes) ? b.mailboxes : []));
      case "push": return json(await push(c, Math.min(Number(b.n) || 200, 1000)));
    }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message).slice(0, 300) }, 500);
  }
});
