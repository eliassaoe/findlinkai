"""A/B test ISB, step 2: fresh leads for arm B, same ICP as the Explee "PME industrielles" campaign.

1. Reads the campaign's targeting and every lead Explee already emailed.
2. Puts those people in an Explee dedup list, so they are neither returned nor charged.
3. Turns the targeting into search filters (nl-to-filters, free) and runs find-and-enrich (basic email,
   1.5 credits per email found) until TARGET new contacts or MAX_CREDITS.
4. Sends the contacts straight to an Instantly lead list (no campaign, nothing is emailed).
Personal data never reaches the logs or the repo: only counters are printed.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "explee-autogtm"))
from explee import Explee, ExpleeError  # noqa: E402

PROJECT = int(os.environ.get("PROJECT_ID", "56317"))
PREFIX = os.environ.get("CAMPAIGN_PREFIX", "PME industrielles")
TARGET = int(os.environ.get("TARGET", "2500"))
MAX_CREDITS = float(os.environ.get("MAX_CREDITS", "5000"))   # 1 credit = $0.01
LIST_NAME = os.environ.get("INSTANTLY_LIST", "AB ISB - PME industrielles - arm B")
DRY = os.environ.get("DRY_RUN", "") == "1"


def summary(line):
    print(line)
    p = os.environ.get("GITHUB_STEP_SUMMARY")
    if p:
        with open(p, "a", encoding="utf-8") as f:
            f.write(line + "\n")


def instantly_key():
    k = (os.environ.get("INSTANTLY_API_KEY") or "").strip().strip('"').strip()
    if k.lower().startswith("bearer "):
        k = k[7:].strip()
    print("Instantly key: length %d, looks base64 %s" % (len(k), k.endswith("=") or k.isalnum()))
    return k


def instantly(method, path, body=None):
    req = urllib.request.Request("https://api.instantly.ai" + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": "Bearer " + instantly_key(),
                                          "Content-Type": "application/json",
                                          "User-Agent": "linkfinderai-ab-isb/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        print("Instantly %s %s -> HTTP %s: %s" % (method, path, e.code, e.read()[:300].decode("utf-8", "replace")))
        raise


def main():
    api = Explee()
    camp = next(c for c in api.campaigns(PROJECT) if str(c.get("name", "")).startswith(PREFIX))
    cid = camp.get("id") or camp.get("campaign_id")
    d = api.campaign(cid)
    summary("## Campaign %s: %s" % (cid, d.get("name")))

    emailed, off = [], 0
    while True:
        page = api.request("GET", "/public/api/v1/autogtm/campaigns/%s/leads" % cid, params={"limit": 1000, "offset": off})
        rows = page.get("items") or page.get("leads") or page.get("data") or []
        emailed += rows
        if len(rows) < 1000:
            break
        off += 1000
    summary("- already emailed by Explee: %d" % len(emailed))

    people = [{"first_name": r.get("first_name"), "last_name": r.get("last_name"),
               "company_domain": r.get("company_domain"), "email": r.get("email"),
               "linkedin_url": r.get("linkedin_url")} for r in emailed]
    dl = api.request("POST", "/public/api/v1/dedup/people", body={"name": "ab-isb-pme-explee-%s" % time.strftime("%m%d"),
                                                                     "people": people})
    list_id = dl.get("id")
    summary("- dedup list created: %s people" % dl.get("total"))

    query = ("Rôles : %s. Pays : %s. Taille : %s. Critères : %s. Exclure : %s." % (
        d.get("target_role"), d.get("target_geography"), d.get("target_company_size"),
        "; ".join(d.get("positive_criteria") or []), "; ".join(d.get("negative_criteria") or [])))[:3500]
    f = api.nl_to_filters(query)
    pf, cf = f.get("people_filters") or {}, f.get("companies_filters") or {}
    pf.pop("criteria", None)   # AI criteria cost +0.1 credit per person each; the role list is enough
    if not cf.get("definition"):
        cf["definition"] = d.get("keywords") or d.get("offer")
    summary("- filters: people %s; companies %s" % (sorted(k for k, v in pf.items() if v), sorted(k for k, v in cf.items() if v)))
    if DRY:
        summary("DRY_RUN: stop before any paid call")
        return 0
    lst = instantly("POST", "/api/v2/lead-lists", {"name": LIST_NAME})   # fails before any credit is spent
    summary("- Instantly list ready")

    got, credits, cursor, seen = [], 0.0, None, set()
    while len(got) < TARGET and credits < MAX_CREDITS:
        body = {"people_filters": pf, "company_filters": cf, "max_contacts": min(500, TARGET - len(got)),
                "preset": "basic", "exclude_lists": [list_id]}
        if cursor:
            body["cursor"] = cursor
        task = api.find_and_enrich(body).get("task_id")
        while True:
            time.sleep(10)
            res = api.find_and_enrich_status(task)
            meta = res.get("meta") or {}
            if meta.get("status") in ("completed", "failed"):
                break
        if meta.get("status") == "failed":
            summary("- find-and-enrich failed: %s" % meta.get("error"))
            break
        credits += float(meta.get("credits_charged") or 0)
        for c in res.get("contacts") or []:
            key = (c.get("email") or "").lower()
            if key and key not in seen:
                seen.add(key)
                got.append(c)
        summary("- batch: %d contacts so far, %.0f credits, excluded %s" % (len(got), credits, meta.get("excluded_total")))
        cursor = meta.get("next_cursor")
        if not meta.get("has_more") or not cursor:
            break

    from collections import Counter
    summary("- email_status: " + ", ".join("%s %d" % kv for kv in Counter(str(c.get("email_status")) for c in got).most_common()))
    summary("- with LinkedIn URL: %d / %d" % (sum(1 for c in got if c.get("linkedin_url")), len(got)))
    summary("- cost: %.0f credits = $%.2f, $%.4f per lead" % (credits, credits / 100, credits / 100 / max(1, len(got))))

    with open("leads.json", "w", encoding="utf-8") as fh:   # encrypted by the workflow, backup if Instantly refuses
        json.dump(got, fh, ensure_ascii=False)
    ok, errs = 0, Counter()
    for c in got:
        try:
            instantly("POST", "/api/v2/leads", {
                "list_id": lst["id"], "email": c.get("email"), "first_name": c.get("first_name"),
                "last_name": c.get("last_name"), "company_name": c.get("company_name"),
                "website": c.get("company_domain"),
                "custom_variables": {"title": c.get("title") or "", "linkedin": c.get("linkedin_url") or "",
                                     "email_status": c.get("email_status") or ""}})
            ok += 1
        except Exception as e:  # noqa: BLE001
            errs[str(getattr(e, "code", type(e).__name__))] += 1
    summary("- Instantly list '%s': %d / %d leads added; errors %s" % (LIST_NAME, ok, len(got), dict(errs)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
