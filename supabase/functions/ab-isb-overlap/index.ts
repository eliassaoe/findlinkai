// Overlap test (owner, 10 Dec 2026): can Explee's search API give us the SAME people the Explee AutoGTM campaign
// picks? If yes, own sending (Instantly + $3 boxes) can take over the campaign's volume with identical leads.
// Campaign: ISB "PME industrielles" (322338). See workers/ab-isb/README.md, "Overlap test".
//
// Two measures, both against the people the campaign already has (nothing excluded, nothing emailed):
//  1. same companies -> same person?  search/people-by-domains on the campaign's N most recent companies with the
//     campaign's job titles; share of the campaign's person at that company that our search returns.
//  2. same pool?  search/people with the campaign's people + company filters (incl. its AI company criteria);
//     share of what we get back that the campaign already has (it has emailed ~17-18k people of this pool).
//
// Gate: public.ab_isb_runs('overlap') must be armed with budget_credits > 0 (service role only). Responses carry
// counts and field names, never a person.
// POST {"action":"probe"}                      free: balance, campaign lead count, lead field names
// POST {"action":"run","n":200,"limit":400}   spends: test 1 on n companies (<=2 people each), test 2 with `limit`
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const RUN_ID = "overlap";
const CAMPAIGN = 322338;
const EX = "https://api.explee.com";
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json" };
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
const items = (o: any) => o?.items ?? o?.leads ?? o?.people ?? o?.results ?? o?.data ?? [];

async function gate() {
  const r = await fetch(`${SB}/rest/v1/ab_isb_runs?id=in.(${RUN_ID},pme-industrielles)&select=*`, { headers: H });
  const rows = await r.json();
  return { run: rows.find((x: any) => x.id === RUN_ID), pme: rows.find((x: any) => x.id === "pme-industrielles") };
}
async function save(patch: Record<string, unknown>) {
  await fetch(`${SB}/rest/v1/ab_isb_runs?id=eq.${RUN_ID}`, {
    method: "PATCH", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }),
  });
}
async function balance() {
  const b = await ex("GET", "/public/api/v1/billing/balance");
  const v = b.remain ?? b.balance ?? b.credits ?? b.available ?? b.remaining ?? b.credits_balance ?? b.data?.balance ?? b.data?.credits;
  return typeof v === "object" && v ? Number(v.credits ?? v.available ?? v.total ?? NaN) : Number(v ?? NaN);
}

// --- matching -----------------------------------------------------------------------------------------------
export const slug = (u: unknown) => {
  const m = String(u ?? "").toLowerCase().match(/linkedin\.com\/in\/([^/?#]+)/);
  return m ? decodeURIComponent(m[1]).replace(/\/$/, "") : "";
};
export const dom = (d: unknown) => String(d ?? "").toLowerCase().trim().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
const fold = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");
export function keysOf(p: any): string[] {
  const li = slug(p.linkedin_url ?? p.linkedin ?? p.profile_url ?? p.linkedinUrl ?? p.person?.linkedin_url);
  const first = p.first_name ?? p.firstName ?? p.person?.first_name ?? String(p.full_name ?? p.name ?? "").split(" ")[0];
  const last = p.last_name ?? p.lastName ?? p.person?.last_name ?? String(p.full_name ?? p.name ?? "").split(" ").slice(1).join(" ");
  const d = dom(p.company_domain ?? p.domain ?? p.company?.domain ?? p.company?.website ?? p.website);
  const k: string[] = [];
  const pid = p.person_id ?? p.personId ?? p.person?.id;
  if (pid) k.push("pid:" + pid);
  if (li) k.push("li:" + li);
  if (fold(first) && fold(last) && d) k.push("nd:" + fold(first) + "|" + fold(last) + "|" + d);
  return k;
}
const dateOf = (r: any) => r.first_sent_at ?? r.created_at ?? r.added_at ?? r.createdAt ?? r.first_contacted_at ?? r.contacted_at ?? r.updated_at ?? null;

async function campaignLeads() {
  const all: any[] = [];
  for (let off = 0; ; off += 1000) {
    const rows = items(await ex("GET", `/public/api/v1/autogtm/campaigns/${CAMPAIGN}/leads?limit=1000&offset=${off}`));
    all.push(...rows);
    if (rows.length < 1000) break;
  }
  return all;
}

Deno.serve(async (req) => {
  try {
    const body = await req.json().catch(() => ({}));
    const { run, pme } = await gate();

    if (body.action === "probe") {
      const leads = await campaignLeads();
      const withDate = leads.filter((r) => dateOf(r)).length;
      return json({
        balance: await balance(), leads: leads.length, with_date: withDate,
        with_domain: leads.filter((r) => dom(r.company_domain)).length,
        with_linkedin: leads.filter((r) => slug(r.linkedin_url)).length,
        fields: leads[0] ? Object.keys(leads[0]) : [],
        never_sent: leads.filter((r) => !Number(r.emails_sent)).length,
        statuses: leads.reduce((a: Record<string, number>, r) => { a[String(r.status)] = (a[String(r.status)] ?? 0) + 1; return a; }, {}),
        balance_keys: Object.keys(await ex("GET", "/public/api/v1/billing/balance")),
        armed: !!run?.armed, budget: run?.budget_credits ?? null,
      });
    }

    if (body.action === "run") {
      if (!run?.armed || !(Number(run.budget_credits) > 0)) return json({ error: "not armed" }, 403);
      const pf = pme?.state?.people_filters, cf = pme?.state?.company_filters;
      if (!pf?.job_titles || !cf) return json({ error: "no campaign filters in pme-industrielles state" }, 500);
      const n = Math.min(Number(body.n) || 200, 500), limit = Math.min(Number(body.limit) || 400, 1000);
      // Worst case: n*2 people (1 credit) + limit people (1 + 0.1 per company criterion).
      const worst = n * 2 + limit * (1 + 0.1 * (cf.criteria?.length ?? 0));
      if (worst > Number(run.budget_credits)) return json({ error: "over budget", worst, budget: run.budget_credits }, 400);
      const before = await balance();

      const leads = await campaignLeads();
      const index = new Set<string>(); for (const l of leads) for (const k of keysOf(l)) index.add(k);
      const dated = leads.some((r) => dateOf(r));
      const ordered = dated ? [...leads].sort((a, b) => String(dateOf(b)).localeCompare(String(dateOf(a)))) : [...leads].reverse();

      // 1. same companies -> same person?
      const sample: any[] = []; const seenD = new Set<string>();
      for (const l of ordered) {
        const d = dom(l.company_domain);
        if (!d || seenD.has(d) || !keysOf(l).length) continue;
        seenD.add(d); sample.push(l); if (sample.length >= n) break;
      }
      const got1 = items(await ex("POST", "/public/api/v1/search/people-by-domains", {
        domains: sample.map((l) => dom(l.company_domain)), job_titles: pf.job_titles.slice(0, 20), people_per_company: 2,
      }));
      const k1 = new Set<string>(); for (const p of got1) for (const k of keysOf(p)) k1.add(k);
      const domsBack = new Set(got1.map((p: any) => dom(p.company_domain ?? p.domain ?? p.company?.domain ?? p.company?.website)));
      const samePerson = sample.filter((l) => keysOf(l).some((k) => k1.has(k))).length;
      const companyCovered = sample.filter((l) => domsBack.has(dom(l.company_domain))).length;

      // 2. same pool?
      const people_filters = { ...pf }; delete (people_filters as any).criteria;
      const got2 = items(await ex("POST", "/public/api/v1/search/people", { people_filters, company_filters: cf, limit }));
      const inCampaign = got2.filter((p: any) => keysOf(p).some((k) => index.has(k))).length;
      const domsCampaign = new Set(leads.map((l) => dom(l.company_domain)).filter(Boolean));
      const companyInCampaign = got2.filter((p: any) => domsCampaign.has(dom(p.company_domain ?? p.domain ?? p.company?.domain ?? p.company?.website))).length;

      const after = await balance();
      const spent = Number.isFinite(before) && Number.isFinite(after) ? Math.round((before - after) * 10) / 10 : null;
      const result = {
        campaign_leads: leads.length, ordered_by_date: dated,
        test1: { companies: sample.length, people_returned: got1.length, companies_with_a_result: companyCovered, same_person_found: samePerson,
          same_person_rate: sample.length ? Math.round(1000 * samePerson / sample.length) / 10 : null,
          same_person_rate_where_company_returned: companyCovered ? Math.round(1000 * samePerson / companyCovered) / 10 : null },
        test2: { returned: got2.length, already_in_campaign: inCampaign, company_already_in_campaign: companyInCampaign,
          in_campaign_rate: got2.length ? Math.round(1000 * inCampaign / got2.length) / 10 : null,
          company_in_campaign_rate: got2.length ? Math.round(1000 * companyInCampaign / got2.length) / 10 : null },
        result_fields: { t1: got1[0] ? Object.keys(got1[0]) : [], t2: got2[0] ? Object.keys(got2[0]) : [] },
        credits_spent: spent,
      };
      await save({ armed: false, budget_credits: Math.max(0, Number(run.budget_credits) - (spent ?? worst)), state: { ...(run.state ?? {}), last: result, at: new Date().toISOString() } });
      return json(result);
    }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message ?? e).slice(0, 300) }, 500);
  }
});
