#!/usr/bin/env python3
"""Billing recovery workflows (owner, 1 Jan 2027: "tous les SaaS le font"). docs/billing-recovery.md.

    python3 billing_workflows.py     # writes build/card_failed.json and build/checkout_failed.json

35. Card declined — fires on billing_card_failed (supabase/functions/dodo-sync: a subscription went on_hold
    because the renewal card was declined). 4 emails: +10 min, +2 d, +5 d, +9 d. Exits on any payment.
36. Payment didn't go through — fires on billing_checkout_failed (a first payment failed or was abandoned on
    Dodo's page, 30+ min ago, nothing paid since). 3 emails: now, +1 d, +3 d. Exits on any payment.
Both are created as drafts. dodo-sync only fires the events once dodo_sync_config.events = 'on'.
No Google-only guard: these people typed their email into a payment form, it is real.
"""
import json
from route_workflows import email_action, ev, wait_events, OUT

PAID = ["checkout_payment_success", "payg_credits_purchased", "subscription_renewed"]
U = lambda path, c: "https://linkfinderai.com" + path + ("&" if "?" in path else "?") + "utm_source=lifecycle&utm_campaign=" + c
FIX, CREDITS, RETRY = "/app?action=fixcard", "/app?action=credits", "/app?action=upgrade&from=payment_failed"


def mail(subject, pre, body, cta, url, after, reason):
    return {"subject": subject, "preheader": pre, "body": body, "cta": cta, "url": url, "after": after, "reason": reason}


R_CARD = "your LinkFinder AI plan's renewal payment was declined"
CARD = [
    mail("Your card was declined — your LinkFinder plan is paused", "Nothing is lost. Update your card to pick up where you stopped.",
         ["Hi,", "Your last LinkFinder AI renewal didn't go through: your bank declined the card.",
          "Nothing is lost. Your account, your credits and your search history are still there. Update your card and your plan starts again where it stopped."],
         "Update my card", U(FIX, "card_failed_1"),
         ["A new card, an expired one, or a debit card that blocks online subscriptions is the usual cause. If anything looks wrong, reply to this email.", "Eliasse<br />LinkFinder AI"], R_CARD),
    mail("Still paused: your LinkFinder plan", "New lookups, lists, the Sheets add-on and the API are stopped.",
         ["Hi,", "Quick reminder: your plan is still paused because the card was declined.",
          "While it is paused, new lookups, lists, the Google Sheets add-on and the API stop working for your account."],
         "Update my card", U(FIX, "card_failed_2"),
         ["Rather not subscribe any more? You don't have to. A one-time credit pack works too, from $29 for 1,000 credits, and pack credits never expire.", "Eliasse<br />LinkFinder AI"], R_CARD),
    mail("Was it the card, or something else?", "One line back helps me more than you think.",
         ["Hi,", "A declined card is usually an accident, not a decision, so I'm checking.",
          "If you meant to stop, one line back telling me why would help a lot. I read every reply. If it was only the card, it takes a minute:"],
         "Update my card", U(FIX, "card_failed_3"),
         ["No subscription needed if you only have one list to run: pick exactly the credits you need and pay once.", "Eliasse<br />LinkFinder AI"], R_CARD),
    mail("Last reminder about your LinkFinder account", "After this, your search history is kept for 30 days.",
         ["Hi,", "This is my last email about it. Your plan stays paused until the card is updated.",
          "When a plan ends, your search history and exported lists are kept for 30 days and then deleted. Buying a credit pack keeps them for good."],
         "Update my card", U(FIX, "card_failed_4"),
         ['Or <a href="' + U(CREDITS, "card_failed_4_pack") + '">pay once for a credit pack</a> sized to what you need. Credits never expire.', "Eliasse<br />LinkFinder AI"], R_CARD),
]

R_KO = "you tried to pay for LinkFinder AI and the payment didn't go through"
KO = [
    mail("Your payment didn't go through", "Nothing was charged. Try again or use another card.",
         ["Hi,", "You tried to pay for LinkFinder AI, but the payment was declined or not finished. Nothing was charged.",
          "It usually comes from a debit or prepaid card that blocks online payments, or from your bank's security check. Try again, or use another card:"],
         "Try again", U(RETRY, "checkout_failed_1"),
         ["Prefer to pay once? Credit packs start at $29 for 1,000 credits and never expire.", "Eliasse<br />LinkFinder AI"], R_KO),
    mail("Need a hand with the payment?", "Reply and I'll sort it out with you.",
         ["Hi,", "If your card keeps being declined, reply to this email and tell me what happened. I'll sort it out with you.",
          "You can also try another card or another payment method on the payment page:"],
         "Try again", U(RETRY, "checkout_failed_2"),
         ["Eliasse<br />LinkFinder AI"], R_KO),
    mail("Your credits are one click away", "Choose exactly how many you need, pay once.",
         ["Hi,", "Still want the credits? Pick exactly how many you need, from 1,000 to 100,000, and pay once. The more you take, the less each credit costs, and they never expire."],
         "Choose my credits", U(CREDITS, "checkout_failed_3"),
         ["Running the same lookups every month? A plan is cheaper per credit, from $49 a month for 5,000.", "Eliasse<br />LinkFinder AI"], R_KO),
]


def node(i, n, t, cfg):
    return {"id": i, "name": n, "description": "", "on_error": None, "filters": None, "type": t, "config": cfg, "output_variable": None}


def sequence(name, desc, trigger_event, first_delay, gaps, mails, ttl):
    acts = [node("trigger_1", "Trigger: " + trigger_event, "trigger",
                 {"type": "event", "filters": {"source": "events", "events": [ev(trigger_event)], "properties": []}})]
    edges, prev = [], "trigger_1"
    if first_delay:
        acts.append(node("delay_0", "Wait " + first_delay, "delay", {"delay_duration": first_delay}))
        edges.append({"from": prev, "to": "delay_0", "type": "continue"}); prev = "delay_0"
    acts.append(node("exit_1", "Exit", "exit", {"reason": "Sequence complete"}))
    for k, m in enumerate(mails, 1):
        eid = "email_%d" % k
        acts.insert(-1, email_action(eid, "Email %d — %s" % (k, m["subject"]), m))
        edges.append({"from": prev, "to": eid, "type": "continue"}); prev = eid
        if k < len(mails):
            wid = "wait_%d" % k
            acts.insert(-1, node(wid, "Wait %s unless they pay" % gaps[k - 1], "wait_until_condition",
                                 {"events": wait_events(PAID), "condition": {"filters": None}, "max_wait_duration": gaps[k - 1]}))
            edges += [{"from": prev, "to": wid, "type": "continue"}, {"from": wid, "to": "exit_1", "type": "branch", "index": 0}]
            prev = wid
    edges.append({"from": prev, "to": "exit_1", "type": "continue"})
    return {"name": name, "description": desc, "status": "draft",
            "trigger_masking": {"hash": "{person.id}", "ttl": ttl},
            "conversion": {"events": [{"filters": {"events": [ev(g)], "source": "events"}} for g in PAID], "filters": [], "window_minutes": 20160},
            "exit_condition": "exit_on_conversion", "actions": acts, "edges": edges}


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    a = sequence("35. Card declined — update your card (4 emails)",
                 "Owner 1 Jan 2027. dodo-sync fires billing_card_failed when a subscription goes on_hold (renewal card declined) "
                 "and the person has no active plan. +10 min, +2 d, +5 d, +9 d; exits on any payment. docs/billing-recovery.md.",
                 "billing_card_failed", "10m", ["2d", "3d", "4d"], CARD, 2592000)
    b = sequence("36. Payment didn't go through — try again (3 emails)",
                 "Owner 1 Jan 2027. dodo-sync fires billing_checkout_failed when a first payment failed or was abandoned on Dodo's "
                 "page 30+ min ago and nothing was paid since. Now, +1 d, +3 d; exits on any payment. docs/billing-recovery.md.",
                 "billing_checkout_failed", None, ["1d", "2d"], KO, 1209600)
    (OUT / "card_failed.json").write_text(json.dumps(a, indent=1))
    (OUT / "checkout_failed.json").write_text(json.dumps(b, indent=1))
    for w in (a, b):
        print(w["name"], [x["id"] for x in w["actions"]], len(w["edges"]))
