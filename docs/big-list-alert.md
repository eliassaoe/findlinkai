# Big-list prospects: alert + founder check-in (22 Dec 2026)

Why: a prospect with a 5,000-contact LinkedIn export tried 12 rows, hit a UI trap (docs/export-while-running.md)
and nearly left. Owner: big lists = the most interested people; automate the outreach, don't do it by hand.
Decided with ChatGPT (thread "Augmenter les conversions CSV").

## 1. Internal alert → support@ (PostHog workflow `01a29f04-e0ff-0000-e695-7d2094381769`, active)
"Internal — big list prospect → email Eliasse". Trigger: `bulk_results_gated_shown` without `gate_reason`
(credit wall on a list) OR `csv_uploaded` with `row_count >= 500`. Once per person per 7 days.
Volume: ~25 people/30 days hit the list credit wall; 2 uploaded 500+ rows.

## 2. Email to the prospect (PostHog workflow `01a29f0f-dd5c-0000-71cc-448cfcb7e517`, "34.", active)
Trigger `csv_uploaded` with `row_count >= 200` (16 people in 60 days, ~2/week; 500+ = 8).
Wait 24 h (lets the list finish; keeps 24 h away from workflow 2's credit-wall email at +30 min) →
email from "Eliasse at LinkFinder" <support@>, category marketing (unsubscribes respected).
Once per person per 30 days; exits on `checkout_payment_success` / `payg_credits_purchased`.
Copy = ChatGPT's tightened version: one main question ("How did it go? Did you get the results you were looking
for?"), one-off or recurring, "we can handle the entire list for you, price confirmed upfront", 15-min call
via /talk-to-sales. Replies land in support@.
Known gap: an existing subscriber uploading 200+ rows also gets it (no reliable subscriber person property).

KPI at 30 days (ChatGPT): reply rate, conversion to paid, revenue. First goal: +1 sale a month.
Re-check: ~22 Jan 2027.
