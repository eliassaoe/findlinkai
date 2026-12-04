"""A/B test ISB, step 1: pull the leads of the Explee Santé campaign to study them.

Read-only. Nothing is sent, no campaign is changed.
- Finds the ISB campaign whose name starts with CAMPAIGN_PREFIX (default "Santé").
- Writes its targeting fields (offer, role, geography, size, criteria...) to the job summary: ICP text, no personal data.
- Exports the leads the campaign has already emailed (/leads, needs Explee's lead-export plan) and the collected-leads
  preview, and writes them to leads.json.
- The workflow encrypts leads.json with export_pubkey.pem before uploading it: this repo is public, so personal data
  never leaves the runner in clear. Only counters are printed.
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "explee-autogtm"))
from explee import Explee, ExpleeError  # noqa: E402

PROJECT = int(os.environ.get("PROJECT_ID", "56317"))
PREFIX = os.environ.get("CAMPAIGN_PREFIX", "Santé")
TARGET_KEYS = ("offer", "customer_problem", "target_role", "target_geography", "target_company_size",
               "positive_criteria", "negative_criteria", "example_clients", "keywords", "targeting_editable")


def summary(line):
    path = os.environ.get("GITHUB_STEP_SUMMARY")
    print(line)
    if path:
        with open(path, "a", encoding="utf-8") as f:
            f.write(line + "\n")


def study(rows):
    """Aggregates only (counts and rates), never a name, an email or a company."""
    from collections import Counter
    n = len(rows)
    st = Counter(str(r.get("status")) for r in rows)
    summary("\n## Study of %d emailed leads (aggregates only)" % n)
    summary("- status: " + ", ".join("%s %d" % kv for kv in st.most_common()))
    rep = [r for r in rows if r.get("replied")]
    summary("- replied: %d (%.1f%%), bounced: %d (%.1f%%), unsubscribed: %d" % (
        len(rep), 100.0 * len(rep) / n, sum(1 for r in rows if r.get("bounced")),
        100.0 * sum(1 for r in rows if r.get("bounced")) / n, sum(1 for r in rows if r.get("unsubscribed"))))
    sent = Counter(int(r.get("emails_sent") or 0) for r in rows)
    summary("- emails sent per lead: " + ", ".join("%d→%d" % kv for kv in sorted(sent.items())))
    summary("- total emails to these leads: %d (≈ $%.0f at $0.04)" % (
        sum(int(r.get("emails_sent") or 0) for r in rows), 0.04 * sum(int(r.get("emails_sent") or 0) for r in rows)))
    hot = [r for r in rows if "hot" in str(r.get("status")).lower()]
    for label, grp in (("replied", rep), ("hot", hot)):
        at = Counter(int(r.get("emails_sent") or 0) for r in grp)
        summary("- %s, by emails sent when counted: %s" % (label, ", ".join("%d→%d" % kv for kv in sorted(at.items()))))
    li = sum(1 for r in rows if r.get("linkedin_url"))
    li_rep = sum(1 for r in rep if r.get("linkedin_url"))
    summary("- LinkedIn URL: %d/%d leads (%.0f%%), %d/%d repliers" % (li, n, 100.0 * li / n, li_rep, len(rep)))

    def band(s):
        try:
            s = float(s)
        except (TypeError, ValueError):
            return "?"
        return "<20" if s < 20 else "20-49" if s < 50 else "50-199" if s < 200 else "200+"
    def role(t):
        t = str(t or "").lower()
        for k, v in (("techn", "technique/maintenance"), ("mainten", "technique/maintenance"),
                     ("patrimo", "technique/maintenance"), ("travaux", "technique/maintenance"),
                     ("financ", "DAF"), ("daf", "DAF"), ("adjoint", "adjoint"), ("deputy", "adjoint"),
                     ("assistant", "adjoint"), ("président", "président/DG"), ("president", "président/DG"),
                     ("chief executive", "président/DG"), ("général", "président/DG"), ("general", "président/DG"),
                     ("direct", "directeur établissement"), ("manager", "manager")):
            if k in t:
                return v
        return "autre"
    for name, fn in (("company size", lambda r: band(r.get("company_size"))), ("role", lambda r: role(r.get("job_title")))):
        tot, rp, ht = Counter(), Counter(), Counter()
        for r in rows:
            k = fn(r)
            tot[k] += 1
            rp[k] += bool(r.get("replied"))
            ht[k] += "hot" in str(r.get("status")).lower()
        summary("- by %s: " % name + "; ".join("%s %d leads, %.1f%% replied, %d hot" % (k, tot[k], 100.0 * rp[k] / tot[k], ht[k])
                                               for k, _ in tot.most_common()))


def main():
    api = Explee()
    camps = api.campaigns(PROJECT)
    camp = next((c for c in camps if str(c.get("name", "")).startswith(PREFIX)), None)
    if not camp:
        summary("No campaign starting with %r in project %s" % (PREFIX, PROJECT))
        return 1
    cid = camp.get("id") or camp.get("campaign_id")
    detail = api.campaign(cid)
    summary("## Campaign %s: %s" % (cid, detail.get("name")))
    for k in TARGET_KEYS:
        if k in detail:
            summary("- **%s**: %s" % (k, json.dumps(detail[k], ensure_ascii=False)))

    if os.environ.get("DUMP_CAMPAIGN") == "1":   # campaign settings only (copy instructions, offer), no lead data
        for k, v in detail.items():
            if isinstance(v, (str, list, dict)) and k not in TARGET_KEYS:
                summary("- **%s**: %s" % (k, json.dumps(v, ensure_ascii=False)[:3000]))
    out = {"campaign_id": cid, "targeting": {k: detail.get(k) for k in TARGET_KEYS}, "emailed": [], "collected": []}
    try:
        offset = 0
        while True:
            page = api.request("GET", "/public/api/v1/autogtm/campaigns/%s/leads" % cid,
                               params={"limit": 1000, "offset": offset})
            rows = page.get("items") or page.get("leads") or page.get("data") or []
            out["emailed"].extend(rows)
            if len(rows) < 1000:
                break
            offset += 1000
        summary("- emailed leads exported: %d" % len(out["emailed"]))
    except ExpleeError as e:
        summary("- emailed leads export refused: HTTP %s (plan without lead export?)" % getattr(e, "status", "?"))
    try:
        prev = api.request("GET", "/public/api/v1/autogtm/campaigns/%s/collected-leads" % cid)
        out["collected"] = prev.get("items") or prev.get("leads") or prev.get("data") or []
        summary("- collected-leads preview: %d" % len(out["collected"]))
    except ExpleeError as e:
        summary("- collected-leads preview refused: HTTP %s" % getattr(e, "status", "?"))

    rows = out["emailed"]
    if rows:
        keys = sorted({k for r in rows for k in r})
        summary("- fields: %s" % ", ".join(keys))
        def has(*names):
            return sum(1 for r in rows if any(r.get(n) for n in names))
        summary("- with LinkedIn URL: %d / %d" % (has("linkedin_url", "lead_profile_url", "profile_url"), len(rows)))
        summary("- with email: %d / %d" % (has("email", "lead_email"), len(rows)))
        study(rows)
    with open("leads.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False)
    return 0


if __name__ == "__main__":
    sys.exit(main())
