// A/B test ISB, arm B: the per-lead first line Explee writes ("J'ai vu que vous fabriquez X à Ville"), written for
// each Instantly lead from its own website, stored in the lead variable {{p1}}. Owner, 8 Dec 2026: arm B must send
// the same personalised line as Explee. See workers/ab-isb/README.md.
//
// Keys only from Supabase -> Edge Functions -> Secrets: EXPLEE_API_KEY, INSTANTLY_API_KEY, OPENROUTER_API_KEY.
// Spending (LLM calls) is gated by public.ab_isb_runs('personalize').armed. Responses carry counters, never a
// prospect's name or email; "preview" returns company names and lines only, to read before anything is written.
//
// POST {"action":"instructions"}     -> Explee's email-writing instructions for the campaign (no lead data)
// POST {"action":"key_check"}        -> is OPENROUTER_API_KEY set and accepted (no generation)
// POST {"action":"preview","n":5}    -> lines for n leads, nothing written (armed)
// POST {"action":"run","limit":40}   -> writes p1 on up to `limit` leads not yet emailed and without p1 (armed)
// POST {"action":"fill_fallback"}    -> every lead still without p1 gets the instructions' fallback line (no LLM)
// POST {"action":"status"}           -> how many leads have p1, how many are still to do
// POST {"action":"run_list","limit":40} -> same as run, on the arm B list (before add_leads)          (armed)
// POST {"action":"list_status"}      -> leads in the list and how many have p1
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const RUN_ID = "personalize";
const CAMPAIGN_EXPLEE = 322338;
const IN = "https://api.instantly.ai";
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const MODEL = "openai/gpt-4.1-mini";
const FALLBACK = "J'ai vu que vous avez un atelier chauffé.";
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });

async function ins(method: string, path: string, body?: unknown) {
  const key = (Deno.env.get("INSTANTLY_API_KEY") ?? "").trim().replace(/^bearer\s+/i, "");
  const r = await fetch(IN + path, { method, headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`instantly ${method} ${path.split("?")[0]} -> ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : {};
}
async function explee(path: string) {
  const r = await fetch("https://api.explee.com" + path, { headers: { "X-API-Key": Deno.env.get("EXPLEE_API_KEY") ?? "", "User-Agent": "ab-isb/1.0" } });
  const t = await r.text();
  if (!r.ok) throw new Error(`explee ${path} -> ${r.status}: ${t.slice(0, 200)}`);
  return JSON.parse(t);
}
async function getRow(id: string) {
  const r = await fetch(`${SB}/rest/v1/ab_isb_runs?id=eq.${id}&select=*`, { headers: { apikey: SR, Authorization: "Bearer " + SR } });
  return (await r.json())[0];
}

// The Explee campaign's own writing instructions: every text field whose name says it is about the email copy.
async function instructions() {
  const d = await explee(`/public/api/v1/autogtm/campaigns/${CAMPAIGN_EXPLEE}`);
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(d)) {
    if (typeof v === "string" && /instruct|prompt|custom|personal|email|copy|style|tone|offer|problem/i.test(k) && !/@/.test(v.slice(0, 80))) out[k] = v;
  }
  return out;
}

async function campaignLeads(campaignId: string) { return pagedLeads({ campaign: campaignId }); }
// 8 Dec 2026: the sequence uses {{p1}} since 10:25, so leads from the fill are personalised while still in the
// list (list_id in the pme-industrielles state); add_leads copies their payload, p1 included, into the campaign.
async function listLeads(listId: string) { return pagedLeads({ list_id: listId }); }
async function pagedLeads(where: Record<string, string>) {
  const leads: any[] = [];
  let after: string | undefined;
  for (let i = 0; i < 30; i++) {
    const page = await ins("POST", "/api/v2/leads/list", { ...where, limit: 100, ...(after ? { starting_after: after } : {}) });
    leads.push(...(page.items ?? []));
    after = page.next_starting_after;
    if (!after || !(page.items ?? []).length) break;
  }
  return leads;
}

// Visible text of the company's home page (and its "about" page when linked), trimmed.
async function siteText(domain: string) {
  if (!domain) return "";
  const base = /^https?:\/\//.test(domain) ? domain : "https://" + domain.replace(/^www\./, "www.");
  const get = async (u: string) => {
    try {
      const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (compatible; ISBbot/1.0)" }, signal: AbortSignal.timeout(8000), redirect: "follow" });
      if (!r.ok) return "";
      return (await r.text()).slice(0, 400000);
    } catch (_) { return ""; }
  };
  const html = await get(base);
  const strip = (h: string) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/\s+/g, " ").trim();
  let text = strip(html).slice(0, 3500);
  const about = html.match(/href="([^"]*(?:qui-sommes-nous|a-propos|about|entreprise|societe|presentation)[^"]*)"/i)?.[1];
  if (about && text.length < 3000) {
    const u = about.startsWith("http") ? about : new URL(about, base).toString();
    text += " | " + strip(await get(u)).slice(0, 2000);
  }
  return text;
}

async function writeLine(ins: Record<string, string>, company: string, site: string) {
  const system = [
    "Tu écris UNE seule phrase d'accroche pour un email de prospection en français, au nom d'ISB Ecologis.",
    "Consignes de la campagne (à suivre pour cette phrase) :\n" + Object.values(ins).join("\n\n").slice(0, 4000),
    "Format exact : « J'ai vu que vous [ce que l'entreprise fabrique ou fait, en mots simples] à [Ville]. »",
    "Seulement ce qu'on lit sur le site. Pas de ville si elle n'est pas sur le site : alors « J'ai vu que vous [métier]. ».",
    "Dans le doute, le métier seul. Pas de flatterie, pas de chiffre, pas de lien, 20 mots maximum.",
    "Si le site ne permet pas de savoir ce que fait l'entreprise, réponds exactement : FALLBACK",
    "Réponds uniquement par cette phrase (le P1), sans objet, sans bonjour, sans le reste de l'email.",
  ].join("\n\n");
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + (Deno.env.get("OPENROUTER_API_KEY") ?? ""), "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, temperature: 0.2, max_tokens: 80, messages: [
      { role: "system", content: system },
      { role: "user", content: `Entreprise : ${company}\n\nTexte du site :\n${site || "(site illisible)"}` },
    ] }),
  });
  const t = await r.json();
  if (!r.ok) throw new Error("openrouter " + r.status + ": " + JSON.stringify(t).slice(0, 200));
  // The model tends to write the whole email: keep only the "J'ai vu que vous ..." sentence.
  const rawText = String(t.choices?.[0]?.message?.content ?? "");
  let line = (rawText.match(/J['’]ai vu que vous[^\n]*/)?.[0] ?? "").trim().replace(/^["«\s]+|["»\s]+$/g, "");
  const ok = /^J'ai vu que vous /.test(line.replace(/’/g, "'")) && line.length <= 170 && !/https?:|www\.|@/.test(line);
  if (!ok) line = FALLBACK;
  if (!/[.!]$/.test(line)) line += ".";
  return { line: line.replace(/’/g, "'"), cost: Number(t.usage?.cost ?? 0), raw: rawText.slice(0, 160) };
}

const notContacted = (l: any) => !l.timestamp_last_contact && !(l.payload ?? {}).p1;

async function run(limit: number, preview: boolean, fromList = false) {
  const row = await getRow("pme-industrielles");
  const cid = row?.state?.campaign_id;
  if (!cid) return { error: "no campaign" };
  if (fromList && !row?.state?.list_id) return { error: "no list" };
  const insr = await instructions();
  const inCampaign = await campaignLeads(cid);
  const known = new Set(inCampaign.map((l) => String(l.email).toLowerCase()));
  // From the list: only leads not yet in the campaign (the 645 already there have p1 on their campaign copy).
  const pool = fromList ? (await listLeads(row.state.list_id)).filter((l) => !known.has(String(l.email).toLowerCase())) : inCampaign;
  const todo = pool.filter(notContacted).slice(0, limit);
  let written = 0, fallback = 0, cost = 0;
  const sample: Record<string, unknown>[] = [];
  // 5 at a time: website fetches are the slow part.
  for (let i = 0; i < todo.length; i += 5) {
    await Promise.all(todo.slice(i, i + 5).map(async (l) => {
      const site = await siteText(l.website ?? "");
      const { line, cost: c, raw } = await writeLine(insr, l.company_name ?? "", site);
      cost += c;
      if (line === FALLBACK) fallback++;
      if (preview) { sample.push({ company: l.company_name ?? "", line, raw, site_chars: site.length, website: l.website ?? null }); return; }
      await ins("PATCH", `/api/v2/leads/${l.id}`, { custom_variables: { ...(l.payload ?? {}), p1: line } });
      written++;
    }));
  }
  return preview ? { preview: sample, fallback, cost_usd: cost } : { written, fallback, cost_usd: cost };
}

async function status() {
  const run = await getRow("pme-industrielles");
  const leads = await campaignLeads(run?.state?.campaign_id);
  return {
    leads: leads.length,
    with_p1: leads.filter((l) => (l.payload ?? {}).p1).length,
    to_do_not_contacted: leads.filter(notContacted).length,
    contacted: leads.filter((l) => l.timestamp_last_contact).length,
  };
}

async function fillFallback() {
  const run = await getRow("pme-industrielles");
  const leads = (await campaignLeads(run?.state?.campaign_id)).filter((l) => !(l.payload ?? {}).p1);
  for (const l of leads) await ins("PATCH", `/api/v2/leads/${l.id}`, { custom_variables: { ...(l.payload ?? {}), p1: FALLBACK } });
  return { filled: leads.length };
}

Deno.serve(async (req) => {
  try {
    const b = await req.json().catch(() => ({}));
    if (b.action === "instructions") return json(await instructions());
    if (b.action === "status") return json(await status());
    if (b.action === "list_status") {
      const run = await getRow("pme-industrielles");
      const known = new Set((await campaignLeads(run?.state?.campaign_id)).map((x) => String(x.email).toLowerCase()));
      const l = (await listLeads(run?.state?.list_id)).filter((x) => !known.has(String(x.email).toLowerCase()));
      return json({ new_in_list: l.length, with_p1: l.filter((x) => (x.payload ?? {}).p1).length });
    }
    if (b.action === "key_check") {
      const r = await fetch("https://openrouter.ai/api/v1/key", { headers: { Authorization: "Bearer " + (Deno.env.get("OPENROUTER_API_KEY") ?? "") } });
      return json({ set: !!Deno.env.get("OPENROUTER_API_KEY"), accepted: r.ok, http: r.status });
    }
    const gate = await getRow(RUN_ID);
    if (!gate || !gate.armed) return json({ error: "not armed" }, 403);
    if (b.action === "preview") return json(await run(Math.min(10, Number(b.n) || 5), true));
    if (b.action === "run") return json(await run(Math.min(60, Number(b.limit) || 40), false));
    if (b.action === "run_list") return json(await run(Math.min(60, Number(b.limit) || 40), false, true));
    if (b.action === "fill_fallback") return json(await fillFallback());
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message).slice(0, 300) }, 500);
  }
});
