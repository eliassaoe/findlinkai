// A/B test ISB, arm B: create and launch the Instantly campaign for the leads in the
// "AB ISB - PME industrielles - arm B" list. Copy follows the Explee PME campaign's own instructions
// (workers/ab-isb/README.md, "Arm B copy"); 7 Dec: same 2 variants, 1 follow-up at +3 days and schedule as Explee (owner).
// Gated like ab-isb-extract: does nothing unless public.ab_isb_runs('pme-industrielles').armed = true.
// Responses carry counters and Instantly ids only, never a name or an email of a prospect.
//
// POST {"action":"names"}     -> French display names on the 5 pre-warmed mailboxes (addresses can't change)
// POST {"action":"create"}    -> creates the campaign (paused/draft), stores its id
// POST {"action":"add_leads"} -> copies the list's leads into the campaign (skips ones already there)
// POST {"action":"activate"}  -> starts sending
// POST {"action":"update_sequence"} -> puts the copy/delays/schedule above on the existing campaign (no spend, works disarmed)
// POST {"action":"pause"}     -> pauses it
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
    // No Content-Type without a body: Instantly refuses a bodiless DELETE that claims JSON (FST_ERR_CTP_EMPTY_JSON_BODY).
    headers: body === undefined ? { Authorization: "Bearer " + key } : { Authorization: "Bearer " + key, "Content-Type": "application/json" },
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
const P = (lines: string[], close: string[]) =>
  lines.map((l) => `<div>${l}</div><div><br></div>`).join("") + close.map((l) => `<div>${l}</div>`).join("");
const BAV = ["Bien à vous,", SIG];

// 7 Dec 2026 (owner): arm B must send EXACTLY what Explee sends for the ISB PME campaign (322338), with the same
// timing, so the test only compares sending. Read from Explee that day: two AI variants 50/50 (campaign "Custom"
// instructions), ONE follow-up 3 days later in the same thread, schedule Mon-Fri 08:00-17:00 CET.
// Instantly's `delay` on a step is the wait AFTER it (before the next step): the first version put 0 on step 1,
// so step 2 went out ~10 minutes after step 1.
// P1 is the only per-lead line at Explee ("J'ai vu que vous fabriquez X à Ville", read on their site); arm B uses
// the instructions' fallback ("dans le doute, le métier seul") until a per-lead line is generated.
// 8 Dec 2026 (owner): P1 is now written per lead from its website by ab-isb-personalize into the lead variable p1
// (fallback "J'ai vu que vous avez un atelier chauffé." when the site says nothing). Every lead has p1 before this
// sequence is pushed, so the variable is never empty.
const P1 = "{{p1}}";
const STEPS = [
  { delay: 3, variants: [
    { subject: "aides travaux {{companyName}}", body: P([
      "Bonjour {{firstName}},", P1,
      "La loi pousse à arrêter de chauffer au gaz et au fioul.",
      "Des aides officielles paient une grosse partie des travaux, et on s'occupe de tout.",
      "Voulez-vous savoir si votre site y a droit ?"], BAV) },
    { subject: "chauffage de vos ateliers", body: P([
      "Bonjour {{firstName}},", P1,
      "Vos ateliers sont grands, et les chauffer au gaz ou au fioul coûte cher.",
      "On travaille avec des installateurs qui améliorent le chauffage de vos locaux, et on monte le dossier des primes CEE.",
      "Avez-vous déjà profité des primes CEE pour vos locaux ?",
      "Si non, un de nos techniciens peut-il passer faire un audit offert de votre site ?"], [SIG]) },
  ] },
  { delay: 0, variants: [
    { subject: "", body: P([
      "Bonjour {{firstName}},",
      "Je reviens sur mon message.",
      "Le technicien vous dit sur place quels travaux sont finançables, et ce qu'il resterait à votre charge.",
      "La visite ne vous engage à rien.",
      "Ça vous intéresse ?"], BAV) },
  ] },
];
const SCHEDULE = { schedules: [{ name: "Jours ouvrés (comme Explee)", timing: { from: "08:00", to: "17:00" },
  days: { "1": true, "2": true, "3": true, "4": true, "5": true, "0": false, "6": false }, timezone: "Europe/Belgrade" }] };
const SEQUENCES = [{ steps: STEPS.map((st) => ({ type: "email", delay: st.delay, variants: st.variants })) }];

// Same copy, delays and schedule on the existing campaign. Spends nothing.
async function updateSequence(s: any) {
  if (!s.campaign_id) return { error: "no campaign" };
  await ins("PATCH", `/api/v2/campaigns/${s.campaign_id}`, { sequences: SEQUENCES, campaign_schedule: SCHEDULE });
  const c = await ins("GET", `/api/v2/campaigns/${s.campaign_id}`);
  return { status: c.status, steps: (c.sequences?.[0]?.steps ?? []).map((x: any) => ({ delay: x.delay, unit: x.delay_unit, variants: x.variants?.length, subjects: x.variants?.map((v: any) => v.subject) })), schedule: c.campaign_schedule?.schedules?.[0]?.timing };
}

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
    campaign_schedule: SCHEDULE,
    sequences: SEQUENCES,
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

// Read-only results for the A/B read-out: counters only, never a prospect's name or address.
async function stats(s: any) {
  const id = s.campaign_id;
  const camp = await ins("GET", `/api/v2/campaigns/${id}`);
  const analytics = await ins("GET", `/api/v2/campaigns/analytics?id=${id}`);
  let steps: unknown = null;
  try { steps = await ins("GET", `/api/v2/campaigns/analytics/steps?campaign_id=${id}`); } catch (e) { steps = String((e as Error).message).slice(0, 200); }
  // Replies received: interest label + day + first 160 chars of the reply body with addresses masked.
  const replies: unknown[] = [];
  let after: string | undefined;
  for (let p = 0; p < 10; p++) {
    const q = `/api/v2/emails?campaign_id=${id}&email_type=received&limit=100` + (after ? `&starting_after=${after}` : "");
    const page = await ins("GET", q);
    for (const m of page.items ?? []) {
      const body = String(m.body?.text ?? m.content_preview ?? "").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "<email>").replace(/\+?\d[\d .-]{7,}\d/g, "<phone>");
      replies.push({ at: m.timestamp_email ?? m.timestamp_created, i_status: m.i_status ?? null, ai_interest: m.ai_interest_value ?? null, step: m.step ?? null, text: body.replace(/\s+/g, " ").slice(0, 160) });
    }
    after = page.next_starting_after;
    if (!after || !(page.items ?? []).length) break;
  }
  return { status: camp.status, daily_limit: camp.daily_limit, analytics, steps, replies };
}

// All leads of the campaign (read-only).
async function campaignLeads(id: string) {
  const out: any[] = [];
  let after: string | undefined;
  for (let i = 0; i < 30; i++) {
    const page = await ins("POST", "/api/v2/leads/list", { campaign: id, limit: 100, ...(after ? { starting_after: after } : {}) });
    out.push(...(page.items ?? []));
    after = page.next_starting_after;
    if (!after || !(page.items ?? []).length) break;
  }
  return out;
}
const emailStatus = (l: any) => String(l.payload?.email_status ?? l.payload?.emailStatus ?? l.payload?.status ?? "?");
const contacted = (l: any) => !!l.timestamp_last_contact;

// 9 Dec 2026 (ChatGPT review): bounce audit, counts only. Groups leads by Instantly status, verification and
// the email status Explee gave at extraction, split contacted / not contacted.
async function leadAudit(s: any) {
  const leads = await campaignLeads(s.campaign_id);
  const groups: Record<string, number> = {};
  for (const l of leads) {
    const k = `contacted=${contacted(l)}|status=${l.status}|verif=${l.verification_status ?? "-"}|esp=${l.esp_code ?? "-"}|explee=${emailStatus(l)}`;
    groups[k] = (groups[k] ?? 0) + 1;
  }
  return { total: leads.length, sample_payload_keys: Object.keys(leads[0]?.payload ?? {}), groups };
}

// Removes from the campaign the NOT-yet-contacted leads whose address Explee marked catch-all (any kind).
// The leads stay in the source list. Contacted leads are never touched.
async function dropRisky(s: any, dry: boolean) {
  const leads = await campaignLeads(s.campaign_id);
  const risky = leads.filter((l) => !contacted(l) && /catch/i.test(emailStatus(l)));
  if (dry) return { would_remove: risky.length, of_not_contacted: leads.filter((l) => !contacted(l)).length };
  let removed = 0;
  for (const l of risky) { await ins("DELETE", `/api/v2/leads/${l.id}`); removed++; }
  return { removed };
}

// 9 Dec 2026 (owner): verify the not-yet-contacted addresses before they are sent, to get bounces under 2%.
// The verifier runs on the owner's Apify account (blessiticus/email-verifier-pro, ~$0.85/1,000) and reads a CSV
// from a short-lived signed URL in the private bucket ab-isb-private, so no address passes through a chat or a log.
const BUCKET = "ab-isb-private";
async function exportCsv(s: any) {
  const leads = (await campaignLeads(s.campaign_id)).filter((l) => !contacted(l) && l.email);
  const csv = "email\n" + leads.map((l) => String(l.email).replace(/[\r\n,"]/g, "")).join("\n") + "\n";
  const path = `verify/${Date.now()}.csv`;
  const up = await fetch(`${SB}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST", headers: { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "text/csv" }, body: csv,
  });
  if (!up.ok) throw new Error(`upload ${up.status}: ${(await up.text()).slice(0, 200)}`);
  const sg = await fetch(`${SB}/storage/v1/object/sign/${BUCKET}/${path}`, {
    method: "POST", headers: { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json" },
    body: JSON.stringify({ expiresIn: 7200 }),
  });
  const sj = await sg.json();
  return { count: leads.length, url: `${SB}/storage/v1${sj.signedURL}` };
}
// Verifier output, read from the run's public dataset link. Field names differ per actor, so the peek returns
// only key names and value counts of status-like fields, never an address.
async function verifierRows(datasetUrl: string) {
  if (!/^https:\/\/api\.apify\.com\/v2\/datasets\/[A-Za-z0-9]+\/items/.test(datasetUrl)) throw new Error("not an Apify dataset items URL");
  const r = await fetch(datasetUrl.includes("?") ? datasetUrl + "&clean=true&format=json" : datasetUrl + "?clean=true&format=json");
  if (!r.ok) throw new Error(`dataset ${r.status}`);
  return await r.json() as any[];
}
async function peekVerification(datasetUrl: string) {
  const rows = await verifierRows(datasetUrl);
  const keys = Object.keys(rows[0] ?? {});
  const counts: Record<string, Record<string, number>> = {};
  for (const row of rows) for (const k of keys) {
    const v = row[k];
    if (typeof v === "boolean" || (typeof v === "string" && v.length < 30 && !v.includes("@"))) {
      (counts[k] ??= {})[String(v)] = (counts[k][String(v)] ?? 0) + 1;
    }
  }
  for (const k of Object.keys(counts)) if (Object.keys(counts[k]).length > 12) delete counts[k];
  return { rows: rows.length, keys, counts };
}
// Removes not-yet-contacted leads whose verdict is in `bad` (values of `field`). Contacted leads are never touched.
async function applyVerification(s: any, datasetUrl: string, field: string, bad: string[]) {
  if (!field || !Array.isArray(bad) || !bad.length) throw new Error("field and bad[] required");
  const rows = await verifierRows(datasetUrl);
  const badSet = new Set(rows.filter((r) => bad.includes(String(r[field]))).map((r) => String(r.email ?? r.Email ?? "").toLowerCase()).filter(Boolean));
  const leads = await campaignLeads(s.campaign_id);
  let removed = 0;
  for (const l of leads) {
    if (contacted(l) || !badSet.has(String(l.email).toLowerCase())) continue;
    await ins("DELETE", `/api/v2/leads/${l.id}`); removed++;
  }
  return { verified: rows.length, flagged: badSet.size, removed };
}

Deno.serve(async (req) => {
  try {
    const { action, dataset_url, field, bad } = await req.json().catch(() => ({}));
    const run = await getRun();
    // Read-only or fixing calls that spend nothing are allowed while disarmed.
    if (action === "stats") return json(await stats(run?.state ?? {}));
    if (action === "lead_audit") return json(await leadAudit(run?.state ?? {}));
    if (action === "drop_risky_dry") return json(await dropRisky(run?.state ?? {}, true));
    if (action === "update_sequence") return json(await updateSequence(run?.state ?? {}));
    if (action === "pause") return json(await ins("POST", `/api/v2/campaigns/${run?.state?.campaign_id}/pause`, {}));
    if (!run || !run.armed) return json({ error: "not armed" }, 403);
    const s = run.state ?? {};
    if (action === "names") return json(await names());
    if (action === "create") return json(await create(s));
    if (action === "add_leads") return json(await addLeads(s));
    if (action === "drop_risky") return json(await dropRisky(s, false));
    // Behind the arm: the anon key is public, and export_csv hands out a link to prospect addresses.
    if (action === "export_csv") return json(await exportCsv(s));
    if (action === "peek_verification") return json(await peekVerification(dataset_url));
    if (action === "apply_verification") return json(await applyVerification(s, dataset_url, field, bad));
    if (action === "activate") return json(await ins("POST", `/api/v2/campaigns/${s.campaign_id}/activate`, {}));
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message).slice(0, 400) }, 500);
  }
});
