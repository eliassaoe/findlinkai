// A/B test ISB, arm B: create and launch the Instantly campaign for the leads in the
// "AB ISB - PME industrielles - arm B" list. Copy follows the Explee PME campaign's own instructions
// (workers/ab-isb/README.md, "Arm B copy"); owner asked for 4 follow-ups instead of Explee's 1.
// Gated like ab-isb-extract: does nothing unless public.ab_isb_runs('pme-industrielles').armed = true.
// Responses carry counters and Instantly ids only, never a name or an email of a prospect.
//
// POST {"action":"names"}     -> French display names on the 5 pre-warmed mailboxes (addresses can't change)
// POST {"action":"create"}    -> creates the campaign (paused/draft), stores its id
// POST {"action":"add_leads"} -> copies the list's leads into the campaign (skips ones already there)
// POST {"action":"activate"}  -> starts sending
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const RUN_ID = "pme-industrielles";
const IN = "https://api.instantly.ai";
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });

async function ins(method: string, path: string, body?: unknown) {
  const key = (Deno.env.get("INSTANTLY_API_KEY") ?? "").trim().replace(/^bearer\s+/i, "");
  const r = await fetch(IN + path, {
    method,
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`instantly ${method} ${path} -> ${r.status}: ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : {};
}
async function getRun() {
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

// Mailbox prefix -> French display name (the address keeps Instantly's pre-warmed persona).
const NAMES: Record<string, [string, string]> = {
  adam: ["Adam", "Martin"], david: ["David", "Bernard"], diana: ["Diane", "Moreau"],
  howard: ["Hugo", "Lefèvre"], jeffrey: ["Jérémy", "Petit"],
};
const MAILBOXES = Object.keys(NAMES).map((p) => `${p}@knitemboldennook.com`);

const SIG = "{{sendingAccountFirstName}}";
const P = (...lines: string[]) => lines.map((l) => `<div>${l}</div><div><br></div>`).join("") + `<div>${SIG}</div>`;
const STEPS = [
  { delay: 0, subject: "aides travaux {{companyName}}", body: P(
    "Bonjour {{firstName}},",
    "J'ai vu que vous avez un site de production chauffé.",
    "La loi pousse à arrêter de chauffer au gaz et au fioul.",
    "Des aides officielles paient une grosse partie des travaux, et on s'occupe de tout.",
    "Voulez-vous savoir si votre site y a droit ?") },
  { delay: 3, subject: "", body: P(
    "Bonjour {{firstName}},",
    "Le technicien vous dit sur place quels travaux sont finançables, et combien il resterait vraiment à votre charge.",
    "La visite ne vous engage à rien.",
    "Ça vous intéresse ?") },
  { delay: 4, subject: "", body: P(
    "Bonjour {{firstName}},",
    "Beaucoup d'ateliers chauffés au gaz ont droit à ces primes sans le savoir.",
    "Un technicien peut passer voir votre site, gratuitement.",
    "Je vous propose un créneau la semaine prochaine ?") },
  { delay: 5, subject: "", body: P(
    "Bonjour {{firstName}},",
    "La visite prend en général moins d'une heure.",
    "Vous saurez tout de suite si votre site est concerné.",
    "Est-ce que ça vous parle ?") },
  { delay: 7, subject: "", body: P(
    "Bonjour {{firstName}},",
    "Je ne veux pas vous déranger davantage.",
    "Si le sujet du chauffage revient chez vous, répondez simplement « oui » et je vous rappelle.",
    "Bonne journée,") },
];

async function names() {
  let done = 0;
  for (const email of MAILBOXES) {
    const [first, last] = NAMES[email.split("@")[0]];
    await ins("PATCH", `/api/v2/accounts/${encodeURIComponent(email)}`, { first_name: first, last_name: last, daily_limit: 20 });
    done++;
  }
  return { renamed: done };
}

async function create(s: any) {
  if (s.campaign_id) return { exists: s.campaign_id };
  const body = {
    name: "AB ISB - PME industrielles - arm B",
    campaign_schedule: { schedules: [{ name: "Jours ouvrés", timing: { from: "09:00", to: "17:30" },
      days: { "1": true, "2": true, "3": true, "4": true, "5": true, "0": false, "6": false }, timezone: "Europe/Belgrade" }] },
    sequences: [{ steps: STEPS.map((st) => ({ type: "email", delay: st.delay, variants: [{ subject: st.subject, body: st.body }] })) }],
    email_list: MAILBOXES,
    daily_limit: 100,
    stop_on_reply: true,
    stop_on_auto_reply: false,
    link_tracking: false,
    open_tracking: false,
    text_only: true,
    prioritize_new_leads: false,
  };
  const c = await ins("POST", "/api/v2/campaigns", body);
  await saveState({ ...s, campaign_id: c.id });
  return { created: c.id, steps: STEPS.length };
}

async function addLeads(s: any) {
  if (!s.campaign_id) return { error: "create first" };
  const leads: any[] = [];
  let after: string | undefined;
  for (let i = 0; i < 50; i++) {
    const page = await ins("POST", "/api/v2/leads/list", { list_id: s.list_id, limit: 100, ...(after ? { starting_after: after } : {}) });
    for (const l of page.items ?? []) leads.push({ email: l.email, first_name: l.first_name, last_name: l.last_name, company_name: l.company_name, website: l.website, custom_variables: l.payload ?? {} });
    after = page.next_starting_after;
    if (!after || !(page.items ?? []).length) break;
  }
  let added = 0;
  for (let i = 0; i < leads.length; i += 100) {
    const r = await ins("POST", "/api/v2/leads/add", { campaign_id: s.campaign_id, skip_if_in_campaign: true, leads: leads.slice(i, i + 100) });
    added += r.leads_uploaded ?? 0;
  }
  return { in_list: leads.length, added_to_campaign: added };
}

Deno.serve(async (req) => {
  try {
    const { action } = await req.json().catch(() => ({}));
    const run = await getRun();
    if (!run || !run.armed) return json({ error: "not armed" }, 403);
    const s = run.state ?? {};
    if (action === "names") return json(await names());
    if (action === "create") return json(await create(s));
    if (action === "add_leads") return json(await addLeads(s));
    if (action === "activate") return json(await ins("POST", `/api/v2/campaigns/${s.campaign_id}/activate`, {}));
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message).slice(0, 400) }, 500);
  }
});
