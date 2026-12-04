// A/B test ISB, arm B: AI auto-replier for the Instantly campaign, using the same reply instructions as the
// Explee PME campaign (322338), so arm B answers like Explee does. LLM via OpenRouter.
// Keys only from Supabase -> Edge Functions -> Secrets: EXPLEE_API_KEY, INSTANTLY_API_KEY, OPENROUTER_API_KEY.
// Gated by public.ab_isb_runs('autoreply').armed. Step 1 (this version): show examples before anything is sent.
//
// POST {"action":"instructions"}                         -> Explee's reply instructions for the campaign (no lead data)
// POST {"action":"preview","reply":"...","first_name":"..","company":"..","sender":".."} -> draft answer, nothing sent
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const RUN_ID = "autoreply";
const CAMPAIGN = 322338;
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const MODEL = "anthropic/claude-sonnet-4.5";
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });

async function explee(path: string) {
  const r = await fetch("https://api.explee.com" + path, { headers: { "X-API-Key": Deno.env.get("EXPLEE_API_KEY") ?? "", "User-Agent": "ab-isb/1.0" } });
  const t = await r.text();
  if (!r.ok) throw new Error(`explee ${path} -> ${r.status}: ${t.slice(0, 200)}`);
  return JSON.parse(t);
}
async function getRun() {
  const r = await fetch(`${SB}/rest/v1/ab_isb_runs?id=eq.${RUN_ID}&select=*`, { headers: { apikey: SR, Authorization: "Bearer " + SR } });
  return (await r.json())[0];
}

async function campaign() {
  const d = await explee(`/public/api/v1/autogtm/campaigns/${CAMPAIGN}`);
  return { reply_instructions: d.reply_instructions ?? "", offer: d.offer ?? "", customer_problem: d.customer_problem ?? "" };
}

function today() {
  return new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
}

async function draft(c: Awaited<ReturnType<typeof campaign>>, reply: string, firstName: string, company: string, sender: string) {
  const system = [
    "Tu réponds aux emails de prospects pour ISB Ecologis, au nom de " + sender + ".",
    "Offre : " + c.offer,
    "Problème client : " + c.customer_problem,
    "Consignes de réponse (à suivre strictement) :\n" + c.reply_instructions,
    "Nous sommes le " + today() + ". Pour un créneau, donne seulement le jour de la semaine et l'heure (ex. « mardi à 10h »), jamais le numéro du jour ni le mois.",
    "Réponds en texte brut, sans objet, signé du prénom " + sender + ".",
    "Si le message est un refus, une désinscription, un message automatique ou hors sujet, réponds uniquement : NO_REPLY",
  ].join("\n\n");
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + (Deno.env.get("OPENROUTER_API_KEY") ?? ""), "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, temperature: 0.3, max_tokens: 400, messages: [
      { role: "system", content: system },
      { role: "user", content: `Réponse reçue de ${firstName} (${company}) :\n\n${reply}` },
    ] }),
  });
  const t = await r.json();
  if (!r.ok) throw new Error("openrouter " + r.status + ": " + JSON.stringify(t).slice(0, 200));
  return { draft: t.choices?.[0]?.message?.content ?? "", model: MODEL, cost_usd: t.usage?.cost ?? null };
}

// Does the Growth plan allow replying through the API? Replies to a thread id that does not exist: a plan refusal
// comes back as 401/402/403, a plan that allows it as 400/404 (thread not found). Nobody is emailed.
async function probeReply() {
  const key = (Deno.env.get("INSTANTLY_API_KEY") ?? "").trim().replace(/^bearer\s+/i, "");
  const h = { Authorization: "Bearer " + key, "Content-Type": "application/json" };
  const r = await fetch("https://api.instantly.ai/api/v2/emails/reply", { method: "POST", headers: h, body: JSON.stringify({
    reply_to_uuid: "00000000-0000-0000-0000-000000000000", eaccount: "adam@knitemboldennook.com", subject: "Re: test", body: { text: "test" } }) });
  const inbox = await fetch("https://api.instantly.ai/api/v2/emails?limit=100&email_type=received", { headers: h });
  const items = inbox.ok ? ((await inbox.json()).items ?? []) : [];
  return { reply_status: r.status, reply_body: (await r.text()).slice(0, 300), unibox_list_status: inbox.status, received_emails: items.length };
}

function ih() {
  const key = (Deno.env.get("INSTANTLY_API_KEY") ?? "").trim().replace(/^bearer\s+/i, "");
  return { Authorization: "Bearer " + key, "Content-Type": "application/json" };
}
// Received emails (owner's own inbox, returned to the caller only, never logged or committed).
async function inbox() {
  const r = await fetch("https://api.instantly.ai/api/v2/emails?limit=20&email_type=received", { headers: ih() });
  const items = (await r.json()).items ?? [];
  return items.map((e: any) => ({ id: e.id, eaccount: e.eaccount, from: e.from_address_email, subject: e.subject,
    campaign_id: e.campaign_id, at: e.timestamp_email, auto: e.is_auto_reply ?? null, interest: e.ai_interest_value ?? null,
    text: String(e.body?.text ?? e.content_preview ?? "").slice(0, 800) }));
}
// Sends one reply in an existing thread. Only called by hand, with a text the owner approved.
async function send(b: any) {
  const r = await fetch("https://api.instantly.ai/api/v2/emails/reply", { method: "POST", headers: ih(), body: JSON.stringify({
    reply_to_uuid: b.reply_to_uuid, eaccount: b.eaccount, subject: b.subject,
    body: { text: b.text, html: String(b.text).split("\n").map((l: string) => `<div>${l || "<br>"}</div>`).join("") } }) });
  return { status: r.status, body: (await r.text()).slice(0, 400) };
}

Deno.serve(async (req) => {
  try {
    const b = await req.json().catch(() => ({}));
    const run = await getRun();
    if (!run || !run.armed) return json({ error: "not armed" }, 403);
    if (b.action === "instructions") return json(await campaign());
    if (b.action === "preview") return json(await draft(await campaign(), String(b.reply ?? ""), String(b.first_name ?? "Paul"), String(b.company ?? "Atelier Exemple"), String(b.sender ?? "Adam")));
    if (b.action === "inbox") return json(await inbox());
    if (b.action === "send") return json(await send(b));
    if (b.action === "probe_reply") return json(await probeReply());
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message).slice(0, 400) }, 500);
  }
});
