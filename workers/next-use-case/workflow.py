#!/usr/bin/env python3
"""PostHog workflow 32 "Next use case" as a workflows-create payload, built on workflow 12's shape.

    python3 workflow.py      # writes ../lifecycle-email/build/next_use_case.json

The copy is NOT here: supabase/functions/next-use-case writes it per play and sends it as event properties
(subject, body_1, button_text, button_url, body_2), so the email only prints them.
"""
import json, subprocess
from pathlib import Path

LE = Path(__file__).resolve().parent.parent / "lifecycle-email"
p = json.loads(subprocess.check_output(["python3", "route_workflows.py", "--print", "receipt"], cwd=LE))
p["name"] = "32. Next use case — the next step for what they already use"
p["description"] = ("Owner 1 Jan 2027: one email about the next thing a person can do with what they already use (a list for the "
    "lookup they run one by one, API/Sheets after lists, Instagram exports after single Instagram lookups, Sales Navigator "
    "after Export Leads). supabase/functions/next-use-case picks the play and captures next_use_case_due with the copy as "
    "properties. workers/next-use-case/README.md.")
p["status"] = "draft"
p["trigger_masking"] = {"hash": "{person.id}", "ttl": 1209600}
trig = p["actions"][0]
trig["name"] = "Next use case due"
trig["config"]["filters"]["events"] = [{"id": "next_use_case_due", "name": "next_use_case_due", "type": "events"}]
# The SQL already keeps confirmed emails only (auth.users.confirmed_at), so no Google-only guard here.
trig["config"]["filters"]["properties"] = [{"key": "email_verified", "type": "person", "value": ["false"], "operator": "is_not"}]
em = [a for a in p["actions"] if a["type"] == "function_email"][0]
em["id"], em["name"] = "email_next_use_case", "Email — next use case"
v = em["config"]["inputs"]["email"]["value"]
E = lambda k: "{{ event.properties.%s }}" % k
v["subject"] = E("subject")
v["html"] = ('<!DOCTYPE html><html><head><meta http-equiv="Content-Type" content="text/html; charset=UTF-8">'
    '<meta name="viewport" content="width=device-width, initial-scale=1.0"><title>' + E("subject") + '</title></head>'
    '<body style="margin:0;padding:0;background-color:#eef2f7;color:#1f2937;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eef2f7;"><tr><td align="center">'
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;font-family:arial,helvetica,sans-serif;">'
    '<tr><td style="padding:28px 28px 8px;font-size:14px;color:#1f2937;"><p style="line-height:1.6">' + E("body_1") + '</p></td></tr>'
    '<tr><td align="center" style="padding:16px 28px;"><a href="' + E("button_url") + '" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:6px;"><span style="font-size:15px;font-weight:600">' + E("button_text") + '</span></a></td></tr>'
    '<tr><td style="padding:8px 28px;font-size:14px;color:#1f2937;"><p style="line-height:1.6">' + E("body_2") + '</p></td></tr>'
    '<tr><td style="padding:8px 28px 20px;font-size:14px;color:#1f2937;"><p style="line-height:1.6">Eliasse<br />LinkFinder AI</p></td></tr>'
    '<tr><td style="padding:12px 28px 24px;"><p style="font-size:12px;color:#6b7280;line-height:1.6">LinkFinder AI &middot; you are getting this because you use LinkFinder AI.<br />'
    '<a href="{{ unsubscribe_url }}" style="color:#6b7280">Unsubscribe</a></p></td></tr></table></td></tr></table></body></html>')
v["text"] = E("body_1") + "\n\n" + E("button_text") + ": " + E("button_url") + "\n\n" + E("body_2") + "\n\nEliasse, LinkFinder AI\n\nUnsubscribe: {{ unsubscribe_url }}"
v.pop("design", None)
v["preheader"] = E("button_text")
p["edges"] = [{"from": "trigger_1", "to": "email_next_use_case", "type": "continue"}, {"from": "email_next_use_case", "to": "exit_1", "type": "continue"}]
(LE / "build").mkdir(exist_ok=True)
(LE / "build" / "next_use_case.json").write_text(json.dumps(p, indent=1))
print("wrote", LE / "build" / "next_use_case.json", [a["type"] for a in p["actions"]])
