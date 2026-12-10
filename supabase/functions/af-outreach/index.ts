// Affiliate outreach from our own Instantly (owner, 10 Dec 2026): AffiliateFinder finds the creators but only gives
// 150 emails a month, so we export its results, find the emails ourselves on Apify (owner's account, Supabase secret
// APIFY_TOKEN) and contact them from Instantly (Supabase secret INSTANTLY_API_KEY).
//
// Creator contacts live in public.af_creators only: never in git, logs or responses (responses carry counts).
// Gate: public.ab_isb_runs('af_outreach'). `import` needs state.import_key; everything else needs armed = true.
//
// POST {"action":"import","key":"…","rows":[…]}   upsert rows exported from AffiliateFinder (browser, CORS)
// POST {"action":"stats"}                          counts by type / email
// POST {"action":"yt_start"}                       Apify YouTube email runs for YouTube rows (≤500 urls per run)
// POST {"action":"yt_apply"}                       read finished runs, save emails
// POST {"action":"verify_start"} / {"action":"verify_apply"}   BounceVerify on every email not checked yet
// POST {"action":"campaign_create"}                creates the Instantly campaign (paused) with the sequence below
// POST {"action":"add_leads","limit"?:n}           adds verified, never-contacted creators to it (once each)
// POST {"action":"activate"}                       starts sending
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const RUN_ID = "af_outreach";
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
// The export runs in the browser; AffiliateFinder's CSP blocks calls to Supabase, so rows are handed by postMessage
// to a linkfinderai.com tab that posts them here.
const CORS = {
  "Access-Control-Allow-Origin": "https://linkfinderai.com",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", ...CORS } });
const H = { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json" };

export const YT_ACTOR = "lurkapi~youtube-channel-email-scraper"; // $0.005 per email found, scans linked sites too

async function getRun() {
  const r = await fetch(`${SB}/rest/v1/ab_isb_runs?id=eq.${RUN_ID}&select=*`, { headers: H });
  return (await r.json())[0];
}
async function saveState(state: unknown) {
  await fetch(`${SB}/rest/v1/ab_isb_runs?id=eq.${RUN_ID}`, {
    method: "PATCH", headers: { ...H, Prefer: "return=minimal" },
    body: JSON.stringify({ state, updated_at: new Date().toISOString() }),
  });
}
async function rest(path: string, init: RequestInit = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { ...init, headers: { ...H, ...(init.headers ?? {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`rest ${path} -> ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
}
async function apify(path: string, init: RequestInit = {}) {
  const r = await fetch(`https://api.apify.com/v2${path}`, {
    ...init, headers: { Authorization: `Bearer ${Deno.env.get("APIFY_TOKEN")}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`apify ${path} -> ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
}

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const JUNK = /example\.|sentry|wixpress|\.(png|jpe?g|gif|webp)$|noreply|no-reply/i;
export function firstEmail(text: string): string | null {
  const m = (text.match(EMAIL_RE) ?? []).map((e) => e.toLowerCase()).filter((e) => !JUNK.test(e));
  return m[0] ?? null;
}
export const normUrl = (u: string) => String(u || "").trim().toLowerCase().replace(/^https?:\/\/(www\.|m\.)?/, "").replace(/\/+$/, "");

// One AffiliateFinder result -> one af_creators row.
export function toRow(r: any) {
  const p = r?.payload ?? {};
  const type = r?.affiliateChannelType ?? "unknown";
  const name = p.channelName ?? p.username ?? p.fullName ?? p.domain ?? null;
  const url = p.channelUrl ?? p.profileUrl ?? p.url ?? (p.domain ? `https://${p.domain}` : null);
  const audience = p.subscribersCount ?? p.followersCount ?? p.followers ?? null;
  const afEmails = Array.isArray(r?.emails) ? r.emails.map((e: any) => (typeof e === "string" ? e : e?.email)).filter(Boolean) : [];
  const email_af = (afEmails[0] ?? firstEmail(JSON.stringify(p)) ?? null);
  return {
    id: String(r.id), channel_type: type, name, url,
    audience: typeof audience === "number" ? Math.round(audience) : null,
    email_af: email_af ? String(email_af).toLowerCase() : null,
    contacted_before: !!(r?.lastContactedAt || r?.hasConversation || r?.isAlreadyAnAffiliate),
    raw: { competitor: p.competitor ?? null, keyword: p.keyword ?? null, rank: r?.afRankScore ?? null },
  };
}

// ---------- Instantly -------------------------------------------------------------------------------------------
const IN = "https://api.instantly.ai";
async function ins(method: string, path: string, body?: unknown) {
  const key = (Deno.env.get("INSTANTLY_API_KEY") ?? "").trim().replace(/^bearer\s+/i, "");
  const r = await fetch(IN + path, {
    method,
    headers: body === undefined ? { Authorization: "Bearer " + key } : { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`instantly ${method} ${path} -> ${r.status}: ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : {};
}
// Same 5 pre-warmed mailboxes as the ISB test (owner, 10 Dec: "do it from Instantly"), kept to a small daily volume.
const MAILBOXES = ["adam", "david", "diana", "howard", "jeffrey"].map((p) => `${p}@knitemboldennook.com`);
const P = (lines: string[]) => lines.map((l) => `<div>${l}</div><div><br></div>`).join("");
const SIG = "{{sendingAccountFirstName}}<br>Partnerships, LinkFinder AI";
// The affiliate offer (docs/affiliatefinder-test.md, 10 Dec): one specific tutorial within 14 days, 25% recurring,
// $50 bonus after 2 customers reach their 2nd paid month, 500 bonus credits for viewers, test credits.
const STEPS = [
  { delay: 4, variants: [{ subject: "{{channel}} x LinkFinder AI", body: P([
      "Hi {{channel}},",
      "You make content for people who look for leads and contact data, which is exactly who uses LinkFinder AI: paste a LinkedIn URL, a name or a whole list, get the work email, phone or LinkedIn profile back.",
      "Would you make one tutorial on it in the next two weeks? For example: turning a list of LinkedIn profile URLs into work emails, or filling a Google Sheet of leads in place.",
      "What you get: 25% of every payment from people you refer, for as long as they stay. A $50 bonus once 2 of them reach their second paid month. 500 bonus credits for your audience, and free test credits for you.",
      "If it is a yes, reply and I will send an outline, example profiles and your credits.",
    ]) + `<div>${SIG}</div>` }] },
  { delay: 5, variants: [{ subject: "", body: P([
      "Hi {{channel}},",
      "Following up on the tutorial idea. If another format suits you better, a segment in a tool comparison or a short post, that works too.",
      "Want the outline?",
    ]) + `<div>${SIG}</div>` }] },
  { delay: 0, variants: [{ subject: "", body: P([
      "Hi {{channel}},",
      "Last note from me so I don't fill your inbox. If the timing is not right, no problem: the offer stays open, reply whenever and I will set you up.",
    ]) + `<div>${SIG}</div>` }] },
];
const SCHEDULE = { schedules: [{ name: "Weekdays US/EU overlap", timing: { from: "09:00", to: "17:00" },
  days: { "1": true, "2": true, "3": true, "4": true, "5": true, "0": false, "6": false }, timezone: "America/Detroit" }] };

export const VERIFY_ACTOR = "bounceverify~bounceverify-email-verifier";
export function verdict(row: any): "ok" | "bad" | "catch_all" {
  const vals = ["overall", "status", "result", "verdict", "deliverability", "state", "reachable"]
    .map((k) => row?.[k]).filter((v) => typeof v === "string").map((v: string) => v.toLowerCase());
  if (row?.disposable === true || row?.isDisposable === true || row?.is_disposable === true || row?.is_spamtrap === true) return "bad";
  if (vals.some((v) => /invalid|undeliverable|bounce|disposable|unknown|error|not.?exist|no.?mx|syntax/.test(v))) return "bad";
  if (vals.some((v) => /catch.?all|accept.?all|risky/.test(v)) || row?.catchAll === true || row?.isCatchAll === true || row?.is_catch_all === true) return "catch_all";
  if (vals.some((v) => /^(valid|deliverable|ok|safe|good)$/.test(v)) || row?.safeToSend === true) return "ok";
  return "bad";
}
const emailOf = (row: any) => String(row?.email ?? row?.Email ?? row?.address ?? row?.input ?? "").toLowerCase();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    const body = await req.json().catch(() => ({}));
    const run = await getRun();
    if (!run) return json({ error: "no gate row" }, 500);
    const state = run.state ?? {};

    if (body.action === "import") {
      if (!state.import_key || body.key !== state.import_key) return json({ error: "forbidden" }, 403);
      const rows = (Array.isArray(body.rows) ? body.rows : []).filter((r: any) => r && r.id).map(toRow);
      for (let i = 0; i < rows.length; i += 500) {
        await rest("af_creators?on_conflict=id", {
          method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows.slice(i, i + 500)),
        });
      }
      return json({ imported: rows.length });
    }

    if (!run.armed) return json({ error: "disarmed" }, 403);

    if (body.action === "stats") {
      const all = await rest("af_creators?select=channel_type,email_af,email_found,email_check,contacted_before,instantly_added_at");
      const by: Record<string, any> = {};
      for (const r of all) {
        const b = (by[r.channel_type] ??= { total: 0, email_af: 0, email_found: 0, any_email: 0, ok: 0, contacted_before: 0, in_instantly: 0 });
        b.total++; if (r.email_af) b.email_af++; if (r.email_found) b.email_found++; if (r.email_check === "ok") b.ok++;
        if (r.email_af || r.email_found) b.any_email++; if (r.contacted_before) b.contacted_before++; if (r.instantly_added_at) b.in_instantly++;
      }
      return json({ by, yt_runs: (state.yt_runs ?? []).length, campaign: !!state.campaign_id });
    }

    if (body.action === "yt_start") {
      const yt = await rest("af_creators?channel_type=eq.youtube&email_found=is.null&url=not.is.null&select=url");
      const urls = [...new Set(yt.map((r: any) => r.url))];
      const runs: any[] = [];
      for (let i = 0; i < urls.length; i += 500) {
        const r = await apify(`/acts/${YT_ACTOR}/runs`, {
          method: "POST", body: JSON.stringify({ urls: urls.slice(i, i + 500), scanLinkedWebsites: true, validateEmails: true }),
        });
        runs.push({ id: r.data.id, dataset: r.data.defaultDatasetId, n: Math.min(500, urls.length - i) });
      }
      await saveState({ ...state, yt_runs: runs, yt_started_at: new Date().toISOString() });
      return json({ started: runs.length, channels: urls.length });
    }

    if (body.action === "yt_apply") {
      const runs = state.yt_runs ?? [];
      const yt = await rest("af_creators?channel_type=eq.youtube&select=id,url");
      const byUrl = new Map<string, string[]>();
      for (const r of yt) { const k = normUrl(r.url); byUrl.set(k, [...(byUrl.get(k) ?? []), r.id]); }
      let done = 0, found = 0, pending = 0, items_n = 0;
      for (const rr of runs) {
        const info = await apify(`/actor-runs/${rr.id}`);
        if (info.data.status !== "SUCCEEDED") { pending++; continue; }
        done++;
        const items = await apify(`/datasets/${rr.dataset}/items?clean=true&limit=1000`);
        items_n += items.length;
        for (const it of items) {
          const email = (it.youtubeEmail || (Array.isArray(it.emails) ? it.emails[0] : null) || it.email || null);
          if (!email) continue;
          const ids = byUrl.get(normUrl(it.inputUrl ?? it.channelUrl ?? "")) ?? byUrl.get(normUrl(it.channelUrl ?? "")) ?? [];
          const v = String(it.youtubeEmailValidation ?? "").toLowerCase();
          const check = /^valid/.test(v) ? "ok" : /invalid|disposable/.test(v) ? "bad" : "unknown";
          for (const id of ids) {
            await rest(`af_creators?id=eq.${encodeURIComponent(id)}`, {
              method: "PATCH", headers: { Prefer: "return=minimal" },
              body: JSON.stringify({ email_found: String(email).toLowerCase(), email_source: "apify_youtube", email_check: check }),
            });
            found++;
          }
        }
      }
      return json({ runs: runs.length, done, pending, items: items_n, rows_with_email: found });
    }

    if (body.action === "verify_start") {
      const rows = await rest("af_creators?or=(email_found.not.is.null,email_af.not.is.null)&contacted_before=eq.false&select=email_found,email_af,email_check");
      // To re-check rows a scraper marked "ok", set their email_check to null first (done 10 Dec for apify_youtube).
      const emails = [...new Set(rows.filter((r: any) => !r.email_check || r.email_check === "unknown")
        .map((r: any) => r.email_found ?? r.email_af).filter(Boolean))];
      if (!emails.length) return json({ to_verify: 0 });
      const r = await apify(`/acts/${VERIFY_ACTOR}/runs`, { method: "POST", body: JSON.stringify({ emails }) });
      await saveState({ ...state, verify_run: { id: r.data.id, dataset: r.data.defaultDatasetId, n: emails.length } });
      return json({ to_verify: emails.length });
    }

    if (body.action === "verify_apply") {
      const vr = state.verify_run;
      if (!vr) return json({ error: "no run" });
      const info = await apify(`/actor-runs/${vr.id}`);
      if (info.data.status !== "SUCCEEDED") return json({ status: info.data.status });
      const items = await apify(`/datasets/${vr.dataset}/items?clean=true&limit=10000`);
      const c: Record<string, number> = { ok: 0, bad: 0, catch_all: 0 };
      const sample = items[0] ? Object.keys(items[0]).slice(0, 20) : [];
      for (const it of items) {
        const e = emailOf(it); if (!e) continue;
        const v = verdict(it); c[v]++;
        for (const col of ["email_found", "email_af"]) {
          await rest(`af_creators?${col}=eq.${encodeURIComponent(e)}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ email_check: v }) });
        }
      }
      return json({ checked: items.length, fields: sample, ...c });
    }

    if (body.action === "verify_peek") {
      // Counts only: which verdict strings and flags produced "catch_all" / "bad".
      const vr = state.verify_run; if (!vr) return json({ error: "no run" });
      const items = await apify(`/datasets/${vr.dataset}/items?clean=true&limit=10000`);
      const k: Record<string, number> = {};
      for (const it of items) {
        const key = [it.status, it.risk_type, it.reason, it.is_catch_all ? "catchall" : "", it.is_free_provider ? "free" : "", it.is_role_based ? "role" : ""].join("|");
        k[key] = (k[key] ?? 0) + 1;
      }
      return json(k);
    }

    if (body.action === "campaign_create") {
      if (state.campaign_id) return json({ exists: true });
      const c = await ins("POST", "/api/v2/campaigns", {
        name: "Affiliates - creators from AffiliateFinder (own outreach)",
        campaign_schedule: SCHEDULE,
        sequences: [{ steps: STEPS.map((st) => ({ type: "email", delay: st.delay, variants: st.variants })) }],
        email_list: MAILBOXES, daily_limit: 25, stop_on_reply: true, stop_on_auto_reply: false,
        link_tracking: false, open_tracking: false, text_only: true, prioritize_new_leads: false,
      });
      await saveState({ ...state, campaign_id: c.id });
      return json({ created: true });
    }

    if (body.action === "add_leads") {
      if (!state.campaign_id) return json({ error: "create first" });
      const lim = Math.min(Number(body.limit) || 300, 1000);
      const rows = await rest(`af_creators?contacted_before=eq.false&instantly_added_at=is.null&email_check=eq.ok&select=id,name,email_found,email_af,channel_type,url&limit=${lim}`);
      const seen = new Set<string>(); const leads: any[] = []; const ids: string[] = [];
      for (const r of rows) {
        const email = r.email_found ?? r.email_af; if (!email || seen.has(email)) continue; seen.add(email);
        const channel = String(r.name ?? "there").replace(/\s+/g, " ").trim().slice(0, 60) || "there";
        leads.push({ email, company_name: channel, website: r.url ?? undefined, custom_variables: { channel, platform: r.channel_type } });
        ids.push(r.id);
      }
      let added = 0;
      for (let i = 0; i < leads.length; i += 100) {
        const r = await ins("POST", "/api/v2/leads/add", { campaign_id: state.campaign_id, skip_if_in_campaign: true, skip_if_in_workspace: true, leads: leads.slice(i, i + 100) });
        added += r.leads_uploaded ?? 0;
      }
      const now = new Date().toISOString();
      for (let i = 0; i < ids.length; i += 200) {
        await rest(`af_creators?id=in.(${ids.slice(i, i + 200).map((x) => `"${x}"`).join(",")})`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ instantly_added_at: now }) });
      }
      return json({ candidates: leads.length, added });
    }

    if (body.action === "activate") {
      if (!state.campaign_id) return json({ error: "create first" });
      await ins("POST", `/api/v2/campaigns/${state.campaign_id}/activate`, {});
      return json({ activated: true });
    }

    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message ?? e).slice(0, 300) }, 500);
  }
});
