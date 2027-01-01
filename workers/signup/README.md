# linkfinderai-sign-up

A copy of the live Worker at
`https://linkfinderai-sign-up.hamoureliasse.workers.dev/`, kept here so the
signup grant is reviewable in git instead of existing only in Cloudflare.

## Do NOT `wrangler deploy` from this folder

There is deliberately no `wrangler.toml`. The live Worker has two KV bindings:

- `DISPOSABLE_DOMAINS` — blocks throwaway email domains
- `RATE_LIMITS` — 3 accounts per IP per 24h (`7a3cab8946f7487babd34458524bb4fa`)

Deploying from here without those bindings would leave both checks silently
disabled — `isDisposable()` and the rate limiter both log a warning and return
"allow" when their namespace is missing. That fails open, which is the worst
possible way for it to fail.

**Change it in the Cloudflare dashboard editor instead.** It is one line.

## The change (22 Aug 2026)

```js
// was
const SIGNUP_CREDITS = { low_conversion: 25, standard: 150 };
// now
const SIGNUP_CREDITS = { low_conversion: 10, standard: 50 };
```

Everything else in this file is byte-for-byte what is already live, plus
comments. See `docs/credit-grant.md` for why those two numbers.

## Verify it actually took effect

The Worker only *sends* `startingCredits` to n8n:

```js
body: JSON.stringify({ ..., geoTier: geoTier, startingCredits: startingCredits })
```

If the n8n workflow ignores that field and applies its own constant, editing
this changes nothing. **Sign up with a fresh email and check the balance reads
50, not 150.** If it still says 150, the number is also hardcoded in n8n and has
to change there too.

## Campaign gift codes (8 Sep 2026)

A campaign link can hand out a bigger starting grant than the geo tier. The
amount lives **only** in the Worker:

```js
const GIFT_CREDITS = {
    coldemail_1000: 1000     // icp30k_recruiting cold-email sequence, email 1
};
```

How a code travels:

1. The email links to `https://linkfinderai.com/100free?utm_...`. `100free.html`
   stores `lf_gift = coldemail_1000` in localStorage and bounces to
   `/sign-up?gift=coldemail_1000&utm_...` (UTMs preserved for attribution).
2. `sign-up.html` reads `?gift=`, keeps it in localStorage (so it survives the
   Google redirect), shows the "1,000 free credits are waiting" banner, and
   posts `gift` with the signup. `confirmation-signup.html` posts the stored
   value on the Google path.
3. The Worker looks the code up. Known code -> that grant, geo tier ignored
   (the list was hand-picked). Unknown or missing code -> the normal grant.
   `gift` is also forwarded to n8n for the record; n8n may ignore it.

Nothing a visitor can type in the URL becomes more than what is in the table.
Anyone who has the link can use it, which is the accepted cost of a link that
has to work from an email with no login.

To run another campaign: add a line to `GIFT_CREDITS`, mirror the amount in
`GIFT_BANNERS` in `sign-up.html` (banner copy only), paste the Worker into the
dashboard, link to `/sign-up?gift=<code>` (or add a landing stub like
`100free.html`). To end one: delete its line and re-paste — old links then
fall back to the normal grant, nothing breaks.

**This is not live until the Worker is re-pasted into the Cloudflare
dashboard** (see "Do NOT `wrangler deploy`" above). `worker.paste-safe.js` is
the copy to paste. Until then the pages send `gift` and the live Worker
silently ignores it.

Both signup paths run through this Worker — the email/password form in
`sign-up.html` and the Google flow in `confirmation-signup.html`, which posts
here with `provider:'google'` — so one edit covers both.

## ⚠️ This copy is stale since 22 Sep 2026

The live Worker moved on (country allowlist, farm rules, verification hold) and
`worker.js` here was never refreshed. Read the live code with the Cloudflare
connector (`workers_get_worker_code linkfinderai-sign-up`) before changing
anything.

## 21 Nov 2026: India re-opened, paid-only

Owner decision. 12 months of PostHog: India 978 signups, 119 ran a list, 1 paid
(US: 456 / 68 / 13). The need is there, the free credits were a cost. Three
edits to the live Worker (deployed through the dashboard API, bindings kept —
`RATE_LIMITS` is the only one; there is no `PROVISION_SECRET` or
`DISPOSABLE_DOMAINS` binding on the live Worker, so the verification hold and
the disposable-domain check both run in their fail-open branch):

```js
const PAID_ONLY_COUNTRIES = new Set(['IN']);
// isBlockedCountry, allowlist branch:
return !ALLOWED_COUNTRIES.has(country) && !PAID_ONLY_COUNTRIES.has(country);
// grant:
const startingCredits = PAID_ONLY_COUNTRIES.has(country) ? 0 : giftCode ? ... : ...;
```

Pakistan, Nigeria, Bangladesh, Egypt and every other non-listed country stay
refused. To undo: remove `'IN'` from `PAID_ONLY_COUNTRIES`.

To check (first Indian signups): the new `linkfinderai_users` row really has 0
credits (n8n stores `startingCredits` as given — if it turns 0 into a default,
the grant leaks), and `checkout_payment_success` from IN in PostHog. Re-check
21 Dec: IN signups, IN payments, Dodo disputes/chargebacks from IN.

## 24 Nov 2026: lifetime-deal buyers sign up from any country (owner)
The live Worker refuses every country outside `ALLOWED_COUNTRIES`. Lifetime-deal buyers
(forgoodcode's Instagram audience, Black Friday 27–30 Nov) need an account to buy, so
`/lifetime-deal` now links to `/sign-up?intent=ltd`; `sign-up.html` and
`confirmation-signup.html` post `intent: 'ltd'`; the app sends them back to
`/lifetime-deal` after signup. The Worker needs these three edits (dashboard editor,
`linkfinderai-sign-up`; the API PUT from the dashboard session is refused with a 403):

1. `const { email, ..., gclid, gift } = body;` → add `, intent`, then on the next line
   `const ltdIntent = intent === 'ltd';`
2. `const startingCredits = PAID_ONLY_COUNTRIES.has(country) ? 0 : giftCode`
   → `const startingCredits = (PAID_ONLY_COUNTRIES.has(country) || (ltdIntent && isBlockedCountry(country))) ? 0 : giftCode`
3. `if (isBlockedCountry(country)) {` → `if (isBlockedCountry(country) && !ltdIntent) {`

**Live since 29 Nov 2026 10:55 Paris (version 924bddd1, dashboard editor, bindings kept; checked with the Cloudflare connector).**

Outside the allowlist an ltd signup starts at **0 credits**, so `intent=ltd` is worthless
to a farm; every other rule (disposable, gmail→Google, per-IP, per-domain) still applies.

## 9 Dec 2026: paid-only everywhere outside the allowlist (owner's go, ChatGPT-reviewed)

Evidence: India paid-only since 21 Nov → 174 signups, 4 checkouts, 1 payer, while the allowlist made 0 payers in
the same 18 days. ~140 Google sign-ins a week were still refused elsewhere. Live since **12:35 Paris, version
dc9b1501** (dashboard editor, bindings untouched; read back with the Cloudflare connector):

```js
const PAID_ONLY_EVERYWHERE_ELSE = true;            // after PAID_ONLY_COUNTRIES
// isBlockedCountry, allowlist branch:
return !ALLOWED_COUNTRIES.has(country) && !PAID_ONLY_COUNTRIES.has(country) && !PAID_ONLY_EVERYWHERE_ELSE;
// grant:
const startingCredits = (PAID_ONLY_COUNTRIES.has(country) || (PAID_ONLY_EVERYWHERE_ELSE && country && !ALLOWED_COUNTRIES.has(country)) || (ltdIntent && isBlockedCountry(country))) ? 0 : ...
```

Guardrail deployed first (`onboarding-tasks-worker`, version 0e1c5a24): `FREE_TASK_COUNTRIES` (same list as
`ALLOWED_COUNTRIES` — keep them in step) + `freeTasksBlocked(request)`; `/tasks/complete` answers 403
`tasks_paid_only` outside it, so the survey (500), LinkedIn share (150) and YouTube (100) no longer pay a 0-credit
account. Reviews (G2/Trustpilot) still pay, they are verified. Before this, India's "0 credits" could become 750.
Other free-credit paths checked: referral +500 needs credits > 0 at signup; starter rewards need a paid lookup.

Rollback: `PAID_ONLY_EVERYWHERE_ELSE = false` (signup) — the tasks guard can stay.
Measure 30 days (to 8 Jan): signups outside the allowlist, checkout starts, first payers, MRR vs packs,
refunds/chargebacks (Dodo), credits used by 0-grant accounts without a purchase (must be 0).

## 13 Dec 2026: 25 credits outside the allowlist (owner's call, agreed with ChatGPT)

Every country outside `ALLOWED_COUNTRIES` (India included) now starts with **25 credits** instead of 0, so people
can test before paying (median user spends 9; 25 = 2 email lookups or 25 LinkedIn lookups; phone, 50, is out of
reach). Free tasks stay closed (`onboarding-tasks-worker` `FREE_TASK_COUNTRIES`), every anti-farm rule is kept. Live
**version f883d2f5** (dashboard editor, read back with the Cloudflare connector):

```js
const PAID_ONLY_EVERYWHERE_ELSE = true; const OUTSIDE_ALLOWLIST_CREDITS = 25;
// grant: (... paid-only conditions ...) ? OUTSIDE_ALLOWLIST_CREDITS : giftCode ? ...
```

Rollback: `OUTSIDE_ALLOWLIST_CREDITS = 0`. No holdout (agreed: too few signups for a randomized control, and more code
in a worker that has failed open before), so the comparison is pre/post and the baselines stay **separate**:
outside allowlist 9–12 Dec = 66 signups / 4.55% checkout / 0% paid; India 18 paid-only days = 174 / 2.30% / 0.57%.
Log any other change that moves signups (lifecycle emails, SEO) in this section's timeline so the grant is not
credited for it. Abuse signals: repeated IP ranges or business domains, unusually fast exhaustion, duplicate inputs
across accounts, daily lookup cost. Reviews: **16 Dec** (abuse, cost, correctness), **20 Dec** (activation),
**27 Dec** (checkout, first payers), **12 Jan** (keep or roll back), 11 Feb.

Note: `PROVISION_SECRET` is still not bound, so email/password signups are not capped at `VERIFY_CAP` and get the
full grant (Google is 76% of signups anyway).

**Hole closed the same day:** the partner-link audience bonus (`grant_referral_audience_bonus`, +500) only required
`credits > 0`, which excluded these countries while they started at 0. With 25 it would have let anyone create a
partner code and mint 525-credit accounts. The condition is now `credits >= 50` (the allowlist grant); migration
`referral_audience_bonus_allowlist_only`, tested in a rolled-back transaction (25 → 25, 50 → 550 once, repeat
attribution pays nothing). 0 bonuses had ever been paid. Known limits: it is a balance check, not an eligibility
flag; if verification provisioning is fixed, unverified allowlist email signups (10 credits) miss the bonus too.
Long-term fix: store an immutable `signup_tier` on the account at signup and test that instead.

### 16 Dec review (day 3: abuse, cost, correctness)
- Signups 13 Dec 12:00 → 16 Dec 10:00 Paris: 66 `signup_success` (PostHog), ~58 outside the allowlist (IN 38, PK 4,
  NG 3, KE 2, …). About 22/day vs ~16.5/day in the 9–12 Dec baseline (rough, pre/post only).
- Supabase, new non-paying accounts: 42 ran at least one lookup, 144 lookups in all (mostly name → LinkedIn URL);
  no account exhausted 25 credits in burst beyond the demo pattern (top: 29 lookups in 2 min on one gmail account).
- Duplicate inputs across accounts: only the onboarding examples (Satya Nadella / Microsoft on 14 accounts, etc.).
- `referral_audience_bonus` rows since 13 Dec: **0** (the >= 50 fix holds).
- Abuse signal: **10 disposable-mail accounts** (getmail.tech, mailgero.co.in, growmailers.com, butcherity.com,
  addrslabs.com, ocltp.com, hidingpost.net, moiff.com, chancetofind.com, datingbomb.com), email/password signups
  (PROVISION_SECRET still unbound). 4 lookups among them. Cost negligible today; fix = block disposable domains at
  email signup, to agree with ChatGPT before deploying. No change made.
- Checkout from outside the allowlist: 2 users reached checkout, 1 payment succeeded, 1 failed (country approximated
  from PostHog GeoIP). Too early to read; next review 20 Dec (activation).

## 1 Jan 2027: 0 free credits for India and the other low-conversion countries (owner)

Owner: "for India give very little if not zero ... they are not going to pay anyway". Live state before the change
(read from Cloudflare 1 Jan 2027): India signs up paid-only with `OUTSIDE_ALLOWLIST_CREDITS = 25` (raised from 0 on
13 Dec so people could test); every other country outside `ALLOWED_COUNTRIES` also gets 25. Note: `worker.js` in this
folder is older than the live Worker (no allowlist yet); the live code is the reference.

One-line change in the dashboard editor (`linkfinderai-sign-up`), on the `const startingCredits =` line, prefix:

```js
const startingCredits = LOW_CONVERSION_COUNTRIES.has(country) ? 0 : (PAID_ONLY_COUNTRIES.has(country) || ...
```

`LOW_CONVERSION_COUNTRIES` is IN, PK, NG, BD, EG (55% of signups, 5% of revenue over 16 weeks in 2026). The other
countries outside the allowlist keep 25. Rollback: remove the prefix. Existing accounts are not touched.

**Superseded 1 Jan 2027, 21:27 (owner): 0 credits for every low-value country, not only those five.** "Don't give any
credit" outside the paying markets; do not block them. Every country outside `ALLOWED_COUNTRIES` (the high-income
list, built from where payments come from) is already paid-only and gets `OUTSIDE_ALLOWLIST_CREDITS`, so the whole
change is one value in the dashboard editor:

```js
const PAID_ONLY_EVERYWHERE_ELSE = true; const OUTSIDE_ALLOWLIST_CREDITS = 0;
```

The prefix above is then unnecessary. They can still sign up, see the free previews (capped per day by the
`insta-finder` / `lead-search` functions) and buy. Rollback: `OUTSIDE_ALLOWLIST_CREDITS = 25`.
