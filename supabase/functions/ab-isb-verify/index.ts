// A/B test ISB, arm B: check the not-yet-contacted addresses of the Instantly campaign before they are sent, and
// take the bad ones out of the campaign (they stay in the source list). Goal: bounces < 2% (owner, 9 Dec 2026).
//
// Verification runs on the owner's Apify account with the Supabase secret APIFY_TOKEN (never in code, chat or git).
// Several Store actors, tried in order; if one fails or is unavailable the next one runs (owner's ask).
// Gated: does nothing unless public.ab_isb_runs('pme-industrielles').armed = true (the anon key is public).
// Responses carry counts only, never an address.
//
// POST {"action":"check"}                -> {has_token, not_contacted}
// POST {"action":"start", "limit"?: n}   -> starts a verification run for the not-contacted leads
// POST {"action":"status"}               -> polls; when finished, removes invalid/unknown/disposable leads
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const RUN_ID = "pme-industrielles";
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });

// Actor order: most used first. Each takes `emails: string[]`.
export const ACTORS = [
  "bounceverify~bounceverify-email-verifier", // ~$0.89/1k, 10k+ users
  "pnda~email-verifier",                      // ~$0.95/1k, catch-all at half price
  "blessiticus~email-verifier-pro",           // ~$0.85/1k
];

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
const contacted = (l: any) => !!l.timestamp_last_contact;

// Verdict from any of the actors' output shapes. Exported for the test.
export function verdict(row: any): "ok" | "bad" | "catch_all" {
  const vals = ["overall", "status", "result", "verdict", "deliverability", "state", "reachable"]
    .map((k) => row?.[k]).filter((v) => typeof v === "string").map((v: string) => v.toLowerCase());
  const flags = row || {};
  if (flags.disposable === true || flags.isDisposable === true) return "bad";
  if (vals.some((v) => /invalid|undeliverable|bounce|disposable|unknown|error|not.?exist|no.?mx|syntax/.test(v))) return "bad";
  if (vals.some((v) => /catch.?all|accept.?all|risky/.test(v)) || flags.catchAll === true || flags.isCatchAll === true) return "catch_all";
  if (vals.some((v) => /^(valid|deliverable|ok|safe|good)$/.test(v)) || flags.safeToSend === true) return "ok";
  return "bad"; // no clear "valid" = not sent: a missed lead costs $0.02, a bounce costs the domain
}
const emailOf = (row: any) => String(row?.email ?? row?.Email ?? row?.address ?? row?.input ?? "").toLowerCase();

async function apify(path: string, init: RequestInit = {}) {
  const token = Deno.env.get("APIFY_TOKEN");
  const r = await fetch(`https://api.apify.com/v2${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`apify ${path.split("?")[0]} -> ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : {};
}

async function start(s: any, limit?: number) {
  let leads = (await campaignLeads(s.campaign_id)).filter((l) => !contacted(l) && l.email);
  if (limit) leads = leads.slice(0, limit);
  const emails = leads.map((l) => String(l.email));
  const errors: string[] = [];
  const from = Math.max(0, ACTORS.indexOf(s.verify?.actor ?? "") + (s.verify?.failed ? 1 : 0));
  for (const actor of ACTORS.slice(from)) {
    try {
      const maxUsd = Math.max(0.5, Math.ceil(emails.length * 0.002 * 100) / 100);
      const run = await apify(`/acts/${actor}/runs?maxTotalChargeUsd=${maxUsd}`, { method: "POST", body: JSON.stringify({ emails }) });
      const verify = { actor, run_id: run.data.id, dataset_id: run.data.defaultDatasetId, sent: emails.length, at: new Date().toISOString() };
      await saveState({ ...s, verify });
      return { started: actor, sent: emails.length, errors };
    } catch (e) {
      errors.push(`${actor}: ${String((e as Error).message).slice(0, 120)}`);
    }
  }
  return { started: null, errors };
}

async function status(s: any) {
  const v = s.verify;
  if (!v?.run_id) return { error: "no verification run" };
  const run = await apify(`/actor-runs/${v.run_id}`);
  const st = run.data.status;
  if (st === "RUNNING" || st === "READY") return { actor: v.actor, status: st };
  if (st !== "SUCCEEDED") {
    await saveState({ ...s, verify: { ...v, failed: true, status: st } });
    return { actor: v.actor, status: st, next: "call start again: the next actor will be used" };
  }
  const rows: any[] = await apify(`/datasets/${v.dataset_id}/items?clean=true&format=json`);
  const by: Record<string, number> = { ok: 0, bad: 0, catch_all: 0 };
  const bad = new Set<string>();
  for (const r of rows) { const k = verdict(r); by[k]++; if (k !== "ok") bad.add(emailOf(r)); }
  // Anything sent but missing from the results is not "ok" either.
  const leads = await campaignLeads(s.campaign_id);
  const seen = new Set(rows.map(emailOf));
  // Safety: if the output's address field was not recognised, every lead would look "missing" and be removed.
  const matched = leads.filter((l) => !contacted(l) && seen.has(String(l.email).toLowerCase())).length;
  if (matched < 0.8 * Math.min(v.sent, leads.filter((l) => !contacted(l)).length)) {
    return { error: "results do not match the leads; nothing removed", verified: rows.length, matched, keys: Object.keys(rows[0] ?? {}) };
  }
  let removed = 0;
  for (const l of leads) {
    if (contacted(l)) continue;
    const e = String(l.email).toLowerCase();
    if (bad.has(e) || !seen.has(e)) { await ins("DELETE", `/api/v2/leads/${l.id}`); removed++; }
  }
  const summary = { actor: v.actor, verified: rows.length, ...by, removed, done_at: new Date().toISOString() };
  await saveState({ ...s, verify: { ...v, status: "APPLIED", summary } });
  return summary;
}

Deno.serve(async (req) => {
  try {
    const { action, limit } = await req.json().catch(() => ({}));
    const run = await getRun();
    if (!run || !run.armed) return json({ error: "not armed" }, 403);
    const s = run.state ?? {};
    if (action === "check") {
      const leads = await campaignLeads(s.campaign_id);
      return json({ has_token: !!Deno.env.get("APIFY_TOKEN"), not_contacted: leads.filter((l) => !contacted(l)).length, last: s.verify ?? null });
    }
    if (!Deno.env.get("APIFY_TOKEN")) return json({ error: "APIFY_TOKEN secret missing" }, 400);
    if (action === "start") return json(await start(s, limit));
    if (action === "status") return json(await status(s));
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message).slice(0, 400) }, 500);
  }
});
