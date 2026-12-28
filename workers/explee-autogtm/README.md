# Explee AutoGTM: the two optimisations

The plan behind this directory is one goal — **cost per call under $50** — and two
actions, both staying on AutoGTM:

1. **Test a higher-intent lead source** — `leadsource_test.py`. **Settled
   2 Sept: stay on Explee** (see SOURCES.md). Kept for the next challenger. Explee matches 105M companies on firmographics; it cannot see
   intent. 500 Explee leads against 500 sourced leads, same copy, same week.
   Which sources, and what they cost: **[SOURCES.md](SOURCES.md)**.
2. **Follow up on people who replied but didn't book** — `recover.py`. **This is
   the live one.** A Google Sheet says who booked, and a daily GitHub Action
   handles everyone else. It is the only lever left with room in it: sending is
   fixed at $0.03 and placement cannot be influenced, so the $50-per-call target
   is exactly a 22% interested-to-booked rate.

Everything here talks to the Explee public API with the same `X-API-Key`.

## The three changes applied on 6 September 2026

Asked "what in the API cuts cost per lead", the answer was: nothing touches the
$0.03 an email, so everything inside AutoGTM is a 10-30% lever. Three of them
were chosen and built. Each is dry-run by default, gated on its own numbers,
and runs from GitHub Actions because this sandbox cannot reach the API.

| # | Change | Tool | What it needs from you |
|---|---|---|---|
| 1 | **Shorten the sequence** | `sequence.py` — `.github/workflows/explee-followups.yml`, task `measure` then `shorten` | Read Monday's `measure` table, then run `shorten` with **apply** ticked |
| 2 | **Pre-qualify leads before sending** | `prequalify.py` — same workflow, task `prequalify` | Tried for real on 6 Sept: no pool and unobservable criteria, see below. Nothing to do. |
| 3 | **Win back replies that never booked** | `recover.py` — same workflow, task `followups`, already scheduled daily | Set the `EXPLEE_APPLY` variable to `true` |

**Where to see what any of it did: `linkfinderai.com/autogtm-report`.** Every
run rewrites that page (and `reports/latest.md`) and commits it: the last run
of each task, every replied lead and what they said, what was sent or would
have been, the sequence table, the run history, the balance. It is `noindex`,
absent from the sitemap and linked from nowhere — the same arrangement as
`/gtm-console` — which keeps it out of Google and nothing more: anyone with
the URL can read it, and it names people. It goes live with the next deploy
of `main`.

**Both prerequisites were cleared on 6 September:** the key is in the
repository as `EXPLEE_API_KEY` (the scheduled runs reach Explee) and the
balance was topped up. If a key ever gets pasted into a chat or a ticket,
rotate it under API Keys and replace the secret.

### Adding a customer project

Every project you run for a customer lives in your Explee organisation, so
the one `EXPLEE_API_KEY` reaches all of them. Adding one is a file:

```bash
python3 recover.py --init "Acme Corp" --project 41      # writes projects/acme-corp.json
```

With `--project` (the number in the Explee URL, `/app-auto-gtm/p/<id>`) the
file is pre-filled from the project's campaigns: the language, the booking
link, and the `offer` line the nudges carry, taken from the first sentence of
the campaign's own offer. Read that one line before committing — it is what
every nudge says. `sender` is the project domain, only used when the nudge
cannot read the persona the lead wrote to. Without `--project` or without the
key, a blank template is written to fill in by hand. Commit the file. From the
next run:

- the daily loop reads that project's replied threads and nudges like any other;
- the page gets its own **Follow-up loop — Acme Corp** block, with its own inbox
  link, and `reports/acme-corp/latest.md` its own report;
- the Monday measure covers its campaigns;
- `booked` / `stop` in a lead's note works the same, in their inbox.

Project files carry no secrets. If a project uses the optional Google Sheet
web app, its token goes in the `SHEET_TOKEN` environment variable, and a test
refuses a committed file that holds one. Arming is still one switch for every
project: `EXPLEE_APPLY`.

### 1. Shorten the sequence — `sequence.py`

```bash
python3 sequence.py measure                              # every campaign in the project
python3 sequence.py shorten --campaign 127292 --emails 2         # shows the PATCH
python3 sequence.py shorten --campaign 127292 --emails 2 --apply # does it
```

`measure` reads every replied thread (free GETs), counts which email each
person answered, and prints per campaign: replies and positive replies by step,
and for every shorter length the share of replies kept, the cost per reply, and
how much faster the lead pool burns. It recommends the shortest length that
keeps 80% of the replies and cuts cost per reply by at least 15% — one email is
always the cheapest per reply and also the one that throws away the most.
Threads younger than 14 days are left out: they have not had time to receive
email 3 or 4, so they can only flatter the early steps.

`shorten` re-measures and refuses unless the requested length clears the 15%
bar (`--force` overrides). It patches only `followups`; emails already sent are
untouched.

**Measured on 6 September, and the answer is: do not shorten.** The real field
is `{"max_touches": 2, "delay_days": 3}`, and `max_touches` counts the whole
sequence: of 47 settled human replies on *High ticket linkfinder AI*, 28 came
on email 1, 19 on email 2, none on a third — there is no third. So the
sequence is already two emails, the second one earns 40% of the replies, and
cutting to one would raise cost per reply. `measure` keeps running every
Monday; it will say so the week the split changes. (The first reading of the
field, +1 for a first email, recommended "shorten to 2" — which would have set
`max_touches` to 1. The zero at step 3 is what caught it, and `measure` now
shouts if a reply ever lands beyond the length it read.)

The workflow runs `measure` every Monday and writes the table into the job
summary. Read it, then *Run workflow* → `shorten` with the campaign, the number
of emails, and **apply** ticked.

### 2. Pre-qualify leads before sending — `prequalify.py`

```bash
python3 prequalify.py plan   --campaign 127292 --out prequalify.json     # free
python3 prequalify.py search --plan prequalify.json --max-people 1000 --min-score 4 \
                             --out qualified.leads.json --apply
python3 prequalify.py import --plan prequalify.json --leads qualified.leads.json --apply
python3 leadsource_test.py compare --arm source.arm.json --arm qualified.arm.json --period 30d
```

`plan` reads the campaign's own definition — role, geography, size, keywords,
positive and negative criteria, and the copy brief — turns the targeting into
filters with `nl-to-filters` (free) and the criteria into Explee's 0-5 scoring
criteria (negatives phrased so a high score means safe). `search` pages
`/search/people` with those criteria, keeps everyone who scores at least
`--min-score` on **every** criterion, batch-finds the missing emails, and
writes an import-ready file. `import` creates a new campaign in the same
project with the **same brief**, and writes both arm files so the existing
`compare` verdict applies unchanged.

**Run for real on 6 September, twice, and the verdict is: not a lever here.**
Two runs (`marketing agency` as the definition, then the campaign's own list
of business types) found 276 and 259 people for the whole target — AutoGTM's
own discovery had already written to 3,276 in that campaign, so there is no
larger pool to pre-qualify from. And Explee's scorer gives a 1 when it has no
evidence: *contract value above $3,000* scored 1 for 205 of 259, *signs of
outbound intent* for 238. Those are not visible from company data, so no gate
keeps anyone (every ≥ 3 kept two people). *Founder-led sales*, the one it can
judge, is what AutoGTM already targets. About $4.50 spent in total. The tool
stays for a campaign whose criteria are observable — an industry, a
technology, a size — and the page shows the per-criterion picture of the last
run so the next attempt starts from evidence.

What it costs: 1 credit a person plus 0.1 per criterion after the first 100,
then 1.5 credits per email found. 1,000 people on 4 criteria is about $12.60 of
search and at most $15 of emails; `search` prints the worst case and spends
nothing without `--apply`. **It is a test.** The campaign already carries these
criteria and Explee applies them its own way; this gates harder and on explicit
scores, and `compare` decides in two weeks whether that lifted the reply rate.

### 3. Win back replies that never booked — `recover.py`

Rebuilt on 6 September so that **nothing outside Explee is needed.** The first
live run died on the Google Sheet it used to depend on (the published CSV was
empty), so the sheet is gone from the default path. The lead note is the whole
interface:

- **To stop the loop on someone:** open the lead in the Explee inbox and type
  `booked` (or `rdv`, `stop`, `ne pas relancer`) in the note. Next run, they are
  skipped. The classifier also stops on its own for a "non merci", an
  out-of-office, an unsubscribe, or a reply that says the invite was accepted.
- **To see what the loop did to someone:** the same note. After every action it
  writes one plain line — *Suivi LinkFinder — 2026-09-06 : relance envoyée* —
  above its machine ledger.
- **To see everything at once:** `/autogtm-report`, or `reports/<project>/latest.md`.
- **Every follow-up carries the campaign's booking link** (`target_url`, the
  Calendly), never two typed slots: the Calendly flow collects the phone number
  and plays the post-booking video. Two slots are only the fallback for a
  campaign with no `target_url` and no `booking_url` in its project file.

Two things the first real dry run (6 September, 158 replied threads) taught
it, both now in the code:

- **Explee's auto-reply is already ON for this project** (delay 0), so every
  fresh reply gets an AI answer within minutes. The loop therefore never
  answers a fresh reply itself while that is on — it waits a day, and its job
  is the nudge afterwards: 2 days after the answer, then a final one 5 days
  later that asks for a plain yes or no. A reply that is a real **question** is
  never answered from a template in either mode; the page flags it *ANSWER THIS
  ONE YOURSELF*.
- **Explee sends as invented personas** ("Pete" at getliftember.com), and an
  API reply goes out from that same mailbox. So the nudge signs as the name the
  lead wrote to — read off their own greeting ("Hi Pete,") — never as Eliasse.

It runs every weekday at 06:23 UTC (08:23 Paris in summer) as a **dry run** — the page and the report
show exactly what it would have sent. To arm it: Settings → Secrets and
variables → Actions → **Variables** → `EXPLEE_APPLY` = `true`. From then on a
hot lead who went quiet gets a nudge after 2 days and again 5 days later,
three at most. A sheet is still supported (`sheet.csv_url` or
`sheet.webapp_url` in the project file) for anyone who wants a list view, and
if one is configured but unreadable the run stops rather than mail someone it
could not check.

**Also flip the zero-code half of this on**, so a fresh reply gets an answer in
minutes rather than at 9am tomorrow:

```bash
python3 explee.py PATCH /public/api/v1/autogtm/projects/30475/autopilot \
    '{"auto_reply_enabled": true, "auto_reply_delay_minutes": 30}'
```

Set the project's `reply_instructions` in the app to propose two specific
times rather than a booking link — that is what `recover.py` does for the ones
that then go quiet.

## Agency profitability calculator (9 Nov 2026)

`/rentabilite-agence` (noindex, linked from nowhere, out of the sitemap) is the
simple version the owner uses: one row per client with the TOTAL paid (€), the
Explee cost ($) and other costs (€). It ships with NO client data (this repo is
public): numbers live in the browser's localStorage and move with Export/Import
JSON. The owner's figures also ship in the page AES-256-GCM encrypted (PBKDF2,
250k rounds); the password was given to the owner in chat and is not in the
repo. To update them, re-encrypt the JSON with the same scheme. An earlier private claude.ai artifact ("Rentabilité agence", db-backed)
does the same per payment: delivery cost = that
client's Explee project spend × USD→EUR + other costs, and acquisition = project
30475's total Explee spend split equally across clients. Explee's
`/api/app-auto-gtm/projects/<id>/dashboard?period=all` gives a project's
`total_spend_usd`; archived projects return 404, so their cost is typed by hand.

## Reply rule in 37934 (9 Nov 2026): page link, then the call link under it

Owner's rule: a hot lead never gets just a list. Every "yes" reply in project
37934 (Email sequence → Replies → Instructions, shared by all 4 campaigns) sends
the personalised `/liste-gratuite` link and, on the line right under it, the
booking link ("Ou si vous préférez, 15 min ensemble : [lien de réservation]" /
"Or a 15-min call with me: [booking link]"). The old "no calendar link unless
they ask for a call" line was replaced. To make room under the 3,000-char limit
the RGPD line and the "unknown question" line were merged (same answer).

## Two SaaS campaigns added 8 Nov 2026 — project `linkfinderai-outbound` (37934)

Project 37934 sells the **tool** (self-serve subscription); project 30475 sells
the done-for-you meetings and is left alone. Both new campaigns copy the
running *FR - Cabinets de recrutement et chasseurs de têtes* (368313): FR, BE,
LU, CH, French copy, hook = free test (up to 50 LinkedIn profiles back
completed within 24 h — the `/liste-gratuite` offer), then self-serve
subscription, project Calendly as the link.

| Campaign | Id | Why this niche |
| --- | --- | --- |
| *FR - Agences de prospection, lead gen et prise de RDV B2B* | 389491 | outbound / lead-gen agencies are the heaviest users among payers (Sales Ignition, Constant Pipeline, sales-automation.ai, Frictionless, JDemand) |
| *FR - Éditeurs SaaS B2B et startups avec équipe commerciale (SDR/BDR)* | 389498 | second group of payers: small SaaS / GTM teams (Topo, Guidance, Cambium, Hellooh, Legistify, Coefficient) |

Created *Not started*; the organisation balance was -$9.63 that day. Compare
them with 368313 on $/hot lead **and** hot → trial/paid after two weeks — at
the time 368313 had 2 hot leads for $44, too few to judge. Two campaigns made
by mistake the same day in 30475 (389446, 389453) were archived unsent.

**Budget decision, 8 Nov evening (owner): $25/day for the whole project.** So
the SaaS-editors campaign (389498) stays *Not started* — judged the least
likely to work — and the test is recruitment (368313, cap $12) against agencies
(389491, cap $13, started 8 Nov). At that budget expect ~5-6 hot leads each by
23 Nov: judge on positive replies and free-test requests too, and only call it
on hot leads by mid-December. Explee's cap field: clear it with End +
Backspace; ctrl+a does not select it and once turned 25 into $300.

## `/relance` — the hot-lead follow-up cockpit (added 6 October 2026)

`linkfinderai.com/relance`, built by `relance_page.py` from
`.github/workflows/explee-relance.yml` every two hours on weekdays. It covers
**every project in the Explee organisation** (Prescient included), one entry per
campaign in the sidebar, with its stats.

**The sequence, per hot lead**, counted in working days from our answer to them:
J+1 email 1 (one precise slot, "un simple oui suffit") · J+2 **phone call, only
when a number sits in their signature** · J+4 email 2 (value angle) · J+8 email 3
(close). A reply from the lead puts them back in "À répondre"; "après le 14",
"semaine prochaine", "en novembre" in their reply delays the first step on its
own. Engine and tests: `relance.py`, `test_relance.py`.

**Never two of our emails less than 24 h apart** (`MIN_GAP_H`, added 9 Nov
2026). A step that is due the day after we wrote stays "Planifié" until 24 h
have passed since our last message (`not_before`); the page refuses to send it
before then and `relance_act.py` skips it (`skipped_too_soon`).

**Explee refuses a 4th reply after the lead's last message** (seen 9 Nov 2026:
every "Email 3" to a thread that already held our answer + 2 relances came back
HTTP 429, on retry too). So with the 3-email cadence, Email 3 only goes out when
our answer was not itself a reply in that thread; otherwise it must be sent by
hand from the mailbox, or not at all. 113 relances were sent that day by batch
(`override_auto` on linkfinderai.com, whose `recover.py` has failed since 6 Nov):
93 went out, the 20 Email 3 hit that cap.

**Slots follow the real date, not the sync date** (9 Nov 2026). The page used
to propose "demain mardi" all day Tuesday when it was built on Monday, and
Friday's page still offered Monday slots on Monday (no sync over the weekend).
Now the page recomputes both slots from the browser's date on load
(`toToday()`, same rule as `relance.fresh_slots`: next working day ≥ tomorrow
and ≥ any wait the lead asked for), and `relance_act.py` recomputes them again
at send time from the slot strings the page sends (`slots`), leaving any hand
edit intact. It also re-reads the lead's note first, so a "RDV calé" or
"attendre jusqu'au…" written since the build is honoured.

**State lives in the Explee lead note**, one line per action, last line wins:
`booked` / `rdv` / `stop` / `ne pas relancer` (the same words `recover.py`
honours), `Appel : message laissé`, `Appel : à rappeler le 2026-10-09`,
`Attendre jusqu'au 2026-10-15`, `Séquence réactivée`. The page writes them; they
can also be typed by hand in the inbox. Sent emails are read from the thread.

**No password, by the owner's choice (6 Oct 2026).** The page is `noindex`,
out of the sitemap, not in robots.txt (see `gen_sitemap.py`) and linked from
nowhere — but the repository is public, so `relance.html` (names, emails,
phones, threads) is also readable on GitHub. Adding a `RELANCE_PASSWORD`
secret switches everything to encrypted (AES-256-GCM, PBKDF2 310k) with a
lock screen, and the send payloads too; nothing else to change.

**One-click sending.** Every due email is already written (from the thread:
first name, the slot they asked for, Teams, their booking link, your sign-off),
each call has its script, voicemail and follow-up SMS. "Envoyer" on a row, or
"Tout envoyer", queues the emails (6 s to undo) and fires
`.github/workflows/explee-relance-act.yml` through the GitHub API with a
fine-grained token pasted once in the page (Actions: read & write on this repo
only, kept in that browser). The one dispatch input is encrypted when the page
has a password, in clear otherwise; `relance_act.py` prints counters only. Before sending it re-reads the thread and
skips any lead whose thread moved since the page was built (`expect_after`), so
a double click or a reply sent by hand never gives two emails. It then rebuilds
the page. Replies to a lead who asked a real question are flagged "À relire" and
never go out in "Tout envoyer". Without a token the page falls back to "copy +
open the inbox". (Sending straight from the browser to `api.explee.com` is kept
as an "advanced" option; whether Explee allows it — CORS — is unverified.)

**Projects with a `projects/*.json` file belong to `recover.py`** (today
`linkfinderai` 30475 and `leptitlogiciel` 39965): it already emails their hot
leads, so the page shows them with a "Relance auto" badge, no email button,
and `relance_act.py` refuses to email them — calls stay available, the loop
does not phone. Every other project (Prescient, eastrategies, spoctus,
linkfinderai-outbound) is emailed from the page. Adding a project file moves
that project to the loop automatically.

**Before a big batch, check bookings outside Explee (owner rule, 19 Nov 2026).**
Most hot leads book through a Calendly / cal.link link, which never shows in the
Explee thread or note, so the page can propose a relance to someone who already
has a call in the diary. Before "Tout envoyer" or a scripted batch: open Calendly
→ Réunions (past + upcoming), match names against the page, and write
`RDV calé (réservé sur Calendly)` in the note of every match (the note makes
them `booked` for good). Also skip: a meeting agreed by email in the thread,
"revenez en Q1"-type answers (note `Attendre jusqu'au …`), leads who asked to be
phoned and refuse links, and Email 3 when our answer + 2 relances already sit
after their last message (Explee 429). Le P'tit Logiciel books on
`rdv.leptitlogiciel.fr`, which we cannot see: leave its leads out of batches.
19 Nov 2026: 254 leads reviewed, 31 marked booked, 113 relancés.
23 Nov 2026 (owner: relance only leads with no call booked, asked or planned, silent 3+ days):
Calendly checked (30 meetings past + upcoming); 46 relancés in two runs (40 + 6, 0 refused) on
linkfinderai.com (`override_auto`, recover.py still failing) and isbecologis.fr. Left out on purpose:
creha.fr (Urbatik has its own relances longues for Explee repliers), Le P'tit Logiciel (rule above),
54 threads already at Explee's 3-replies cap, 2 Calendly matches (Marko Pavlović noted `RDV calé`;
"Michel" ambiguous, left alone), 21 leads who asked to be phoned / gave a time / asked to wait or
whose thread was unclear. Drafts for English, Dutch, Swedish, Romanian and Spanish speakers were
rewritten in English/Spanish before sending: **the page's drafts are always French**, check the
language before a batch.

**Local version:** `python3 relance.py <EXPLEE_API_KEY>` serves the same
cockpit on localhost (state in `relance_state.json`), `--demo` for sample data.

## ⚠️ No call in this directory has ever been answered by the real API

`api.explee.com` is blocked by the sandbox this was written in, exactly like
`linkfinderai.com`. The endpoints, the pricing and the limits come from Explee's
published docs; the *response field names* for the inbox, thread and analytics
endpoints are not published, so every field is read through `first_of`, which
tries the plausible spellings and raises a `ShapeError` naming what it looked for
and what the payload actually held.

**Before the first `--apply`, spend one minute on this:**

```bash
export EXPLEE_API_KEY=...
python3 explee.py GET /public/api/v1/billing/balance
python3 explee.py GET /public/api/v1/autogtm/campaigns
python3 explee.py GET /public/api/v1/autogtm/campaigns/<id>/inbox?tab=replied
python3 explee.py GET /public/api/v1/autogtm/campaigns/<id>/inbox/<person_id>
python3 explee.py GET /public/api/v1/autogtm/campaigns/<id>/analytics
```

Read the JSON. If a key is spelled differently than the lists in `recover.py`
(`INBOUND_WORDS`, `message_direction`, `thread_view`) or `leadsource_test.py`
(`read_arm`), add the spelling — that is the whole integration risk, and a dry
run will tell you loudly rather than quietly reporting zero.

## Start here: sending is 83% of the cost

**[SENDING.md](SENDING.md)** — Explee sends as `Brian Carter <b@usetidegrove.com>`
while you already own nine warmed mailboxes on your own domains landing 100% in
the inbox. Moving sending onto them cuts cost per interested lead from $13.54 to
about $6, which is more than any lead source in this directory can do.

## Refining the offer and the ICP, from replies you already have

```bash
python3 mine.py --all --out replies.csv
```

Pulls every inbound message across every campaign of every project, tags each one
with what it objects to - price, roi_doubt, has_provider, no_need, timing,
credibility, privacy, lead_quality - and what it asked for, then prints the
quotes. Read-only, no credits, no sending.

**The cut that separates the two fixes** is objections by campaign:

| Pattern | What it means |
|---|---|
| the same objection in every campaign | the **offer**. Everyone hears the same pitch and balks at the same thing |
| an objection concentrated in one campaign | the **ICP**. That audience cannot buy this, and rewriting the email will not change it |

"We already have an agency" landing only on the 50-person firms and never on the
5-person ones is a targeting instruction, not a copywriting one.

On the five replies visible today it already reads: 3 negative, 1 warm, 1 asking
for pricing — with **price**, **roi_doubt** and **credibility** one apiece. The
roi_doubt one is the interesting one, because it is not about wording:

> *"à ce tarif, sachant que sur du rdv non recommandé le taux de transformation
> tombe facilement à 20%, je dois décliner"*

That is a buyer saying the unit economics of a per-meeting price do not clear for
him. A different price shape, a guarantee, or a different buyer fixes it. A better
subject line does not.

## The measured baseline

**[BASELINE.md](BASELINE.md)** — the real dashboard numbers as of 2 Sept 2026:
5,231 emails, 1.05% reply, 14 interested, $11.21 per interested lead. It replaces
the illustrative figures in the original plan, and it shows that the $50 target
is exactly a 22% interested-to-booked rate. Read it before deciding anything.

## It runs itself on GitHub Actions

`.github/workflows/explee-followups.yml` runs the loop **once a day at 07:00
UTC** — 9am in Paris over summer, 8am over winter — in this repository, on
GitHub's machines. No laptop, no server, no cron of your own -
the same reason `publish-integrations.yml` exists: Explee cannot be reached from a
development sandbox.

**You do exactly one thing:**

> Repository **Settings → Secrets and variables → Actions → New repository
> secret**, name it `EXPLEE_API_KEY`, paste the key from Explee's account menu →
> API Keys.

That is it. The schedule then runs a **dry run** each morning and prints exactly
what it would have sent, in the Actions tab. Read a few, and when the
drafts look right:

> Same page → **Variables** → New variable → `EXPLEE_APPLY` = `true`

Now it sends. Set that variable to anything else and it goes back to dry running -
no code change, no deploy. There is also a **Run workflow** button with an
*Actually send* checkbox for a one-off run.

Two runs never overlap (a `concurrency` group), so a lead cannot be mailed twice
by two schedules colliding.

**Daily is a trade, and it is the right one here.** A reply that lands at 9:05am
waits until tomorrow morning for its answer, and conversion does drop with the
hours. What you get back is a human cadence — one considered pass a day rather
than a machine replying within minutes of someone hitting send. If a particular
lead cannot wait, the **Run workflow** button does an immediate pass, and Explee's
own Auto-replies (project settings, `auto_reply_enabled`) cover the
answer-instantly case without this loop at all.

## Setup

```bash
python3 test_explee_autogtm.py         # 64 tests, no network, no key needed
```

**The API key never goes in a file that is committed.** Two places it can live,
and nothing here writes it anywhere else:

```bash
export EXPLEE_API_KEY=...                    # a shell, or your shell profile
echo 'EXPLEE_API_KEY=...' > secrets.env      # or this file, which is gitignored
```

`secrets.env` is the one to use for cron, so the key is not sitting in your
crontab. Get the key under **API Keys** in the Explee account menu, bottom-left.

## Action 2 — the lead source test (start here)

Read [SOURCES.md](SOURCES.md) first — it picks the source, and the answer
changed once France was the constraint. Short version: Explee is already the
cheapest lead in the market at ~$0.025, so no source is worth switching to for
cost — only for French coverage. The test worth running first is not a sending
test at all: take 500 French companies from SIRENE (free), ask Explee and Pharow
for the buyer at each, and compare fill rate. About $30, one day, no emails sent.

```bash
# 0. the ICP, in plain English -> the exact filter shape. Free, no credits.
python3 leadsource_test.py filters \
    --query "founders and heads of sales at B2B lead generation agencies and \
             sales-technology companies in the US and UK" --out filters.json
```

### The run: Pharow against Explee

Two new campaigns, same brief, same week, same ICP. The live campaign keeps
running and stays out of the test.

```bash
# 1. the ICP, in plain English -> the exact filter shape. Free.
python3 leadsource_test.py filters --out filters.json \
    --query "responsables et directeurs des achats in French companies of 250 to 1000 employees"

# 2. the Explee arm: 500 French buyers, ~$12 (1 credit a person, 1.5 an email found)
python3 leadsource_test.py control --filters filters.json --count 500 \
    --out explee.leads.json --apply

# 3. the Pharow arm: export from Pharow, then map its French headers.
#    French exports are semicolon-separated and titled Prenom/Nom/Email pro/Poste/
#    Site web - prepare sniffs the separator, maps those names and turns
#    "https://www.acme.fr/contact" into "acme.fr". Anything it cannot place is
#    listed so you can --map it.
python3 leadsource_test.py prepare --csv pharow-export.csv \
    --out pharow.leads.json --exclude explee.leads.json

# 4. both into AutoGTM on the SAME brief - import refuses the second arm otherwise
python3 leadsource_test.py import --project <id> --name "Source test - Explee" \
    --leads explee.leads.json --brief brief.json --apply
python3 leadsource_test.py import --project <id> --name "Source test - Pharow" \
    --leads pharow.leads.json --brief brief.json --exclude explee.arm.json --apply

# 5. two weeks later, both arms over the same days
python3 leadsource_test.py compare --arm explee.arm.json --arm pharow.arm.json \
    --period 30d --calls calls.json
```

**What it costs:** Pharow EUR 105 for 1,000 credits (better value than the EUR 90
/ 500 pack) + ~$12 of Explee + the sending, which you pay either way. `calls.json`
is `{"<campaign_id>": {"booked": 4, "showed": 2}}` from your calendar - it is what
turns the comparison into cost per call.

**Free sanity check first, while you set this up:** Pharow's 15-day trial gives
100 credits. Pull 100 leads for the same ICP, then:

```bash
python3 leadsource_test.py prepare --csv pharow-trial.csv --out trial.leads.json
python3 leadsource_test.py overlap --leads trial.leads.json --apply    # ~$1
```

**The 100 free leads answer coverage, not conversion.** They cannot be an arm of
the sending test: put them in a campaign and that campaign *is* the Pharow arm -
there is no Explee arm, because those are Pharow's people. The same list on both
sides measures nothing. And 100 leads at a ~5% reply rate is five replies, which
is noise, not a result; the gate is 300 a side for a reason.

So the trial buys you three answers, all of them cheap and none of them requiring
a send: what share Explee cannot find, whether the titles are really the buyers
you asked for, and whether the emails are real. Only the first needs a tool.

`overlap` asks Explee for the same people at the same companies and reports what
share of the list Explee simply cannot reach. That number decides which argument
applies: mostly-unique means it is a reach decision and the price stops mattering;
mostly-overlapping means the premium has to clear 2.17x on reply rate alone.

**Reply rate is measured per lead, not per email**, whenever both arms report
their lead count - which they do when both were imported. Per-email flatters
whichever arm is further into its sequence, and early in a test that is just
whichever one started first.

`import` hashes the brief and refuses the second arm when it differs; `prepare`
and `control` drop anyone already in the other arm (a lead in both replies once
and credits an arm at random); `compare` says so out loud if the arms started on
different days.

**The verdict gates** implement the plan's rule literally — 2x or drop it:

| Gate | Value | Why |
|---|---|---|
| `MIN_LEADS_PER_ARM` | 300 | below this, nothing is readable |
| `MIN_REPLIES_TOTAL` | 12 | across both arms, before reply rate decides anything |
| `SCALE_EFFECT` | 1.0 (2x) | a 30% edge is noise wearing a suit |
| `ALPHA` | 0.05 | two-proportion test on reply rate |

A significant but small lift returns **drop**, on purpose: the sourced data costs
more than a 30% edge is worth.

## Action 1 — the follow-up loop (the only lever left)

**The design, in one line: every replied lead gets read, anyone who said
something positive and then went quiet gets followed up — up to three times —
and you stop it on one person by writing `booked` or `stop` in their note in
the Explee inbox.** (The Google Sheet below is optional now; it used to be the
only way to say who booked.)

Explee's own support confirmed why this has to exist: *"once a lead replies, the
automated sequence is over for them for good; there's no automatic win-back."*

### One project per customer

You run several Explee projects. Each gets a file in `projects/`, and one cron
line runs all of them:

```bash
python3 recover.py --init "Acme Corp"     # writes projects/acme-corp.json
python3 recover.py --all                  # dry run, every project
python3 recover.py --all --apply          # send, every project
```

A project file is the whole configuration — the Explee project id, the sheet, the
language, and the copy the follow-ups use:

```json
{
  "name": "acme",
  "project_id": 12345,
  "language": "fr",
  "timezone": "Europe/Paris",
  "sheet": {"webapp_url": "https://script.google.com/.../exec", "token": "..."},
  "copy": {"sender": "Eliasse", "offer": "one line", "topic": "outbound"}
}
```

`projects/example.json` is the real linkfinderai one (project 30475) with the
sheet fields blank. **Project files are gitignored** apart from that example,
because they hold sheet tokens.

### Making the sheet — 60 seconds

The sheet does not exist yet; you create it once per project and it is a blank
Google Sheet with one header row.

1. Open **sheets.new**.
2. Paste the single line in **`hot-leads-template.tsv`** into cell A1. It is
   tab-separated, so it fills the columns in one go. (Or File → Import →
   `hot-leads-template.csv`, which comes with Jérôme already marked booked.)
3. File → Share → **Publish to web** → this sheet, **CSV** → copy the URL.
4. Put it in your project file as `sheet.csv_url`, then:

```bash
python3 recover.py --all           # dry run - reads the sheet, sends nothing
```

That is the whole setup. Upgrade to the Apps Script web app later, when pasting
new hot leads in by hand gets old.

The columns, and who fills them in:

| You type | Filled in for you |
|---|---|
| `booked`, `stop` | everything else |

### Set the sheet up once

A Google Sheet with two columns that matter — `email` and `booked` — plus
whatever else you like (`first_name`, `company`, `campaign_id`, `person_id`,
`became_hot_at`). Then either:

**Read-only, two minutes.** File → Share → Publish to web → CSV. New hot leads
get written to `hot-leads-to-paste.csv` for you to paste in.

```bash
python3 recover.py --sheet-csv "https://docs.google.com/.../pub?output=csv"
```

**Read and write.** Paste `sheet-bridge.gs` into Extensions → Apps Script, set
`TOKEN`, deploy as a web app (*Execute as: Me*, *Anyone with the link*), then new
hot leads append themselves and you only ever type in the Booked column.

```bash
python3 recover.py --sheet-webapp "https://script.google.com/macros/s/.../exec" \
                   --sheet-token "your-token"
```

**Two ways to take someone out of the loop**, and they mean different things:

| Column | Meaning | Counts as a win |
|---|---|---|
| `booked` | they have a call | yes |
| `stop` | leave them alone for any other reason — you answered them yourself, they are already a customer, you just do not want them chased | no |

Both halt the follow-ups immediately. **Jérôme goes in `booked`** — he took the
call, so he counts. `stop` is for the other kind of "dealt with": answered,
already a customer, or simply not to be chased. You type **anything**:
`x`, `oui`, a date, a tick. Blank, `no`, `non`, `0` and `-` mean not marked.

### What the sheet shows you

Sync fills in the context so a lead can be judged without opening Explee:
`first_name`, `company`, `job_title`, `campaign`, `replied_at`, and an `inbox`
link. Then every run writes back three columns you never type in:

| Column | What it tells you |
|---|---|
| `last_reply` | the first 300 characters of what they actually said |
| `followups_sent` | 0, 1 or 2 — and 3 means the loop is finished with them |
| `next_action` | `2026-09-05`, `re-engage on 2026-12-01`, `sent nudge today`, or why it stopped |

Delete any column you do not want; only `email` is required.

### What each run does

1. **Sync** — pulls hot leads from every campaign into the sheet (duplicates are
   dropped by email, so it is safe to run every five minutes).
2. **Read the booked column.** If the sheet cannot be read, **nothing sends** —
   an empty booked set would mail everyone who booked this week.
3. **For every replied conversation**, one of two jobs:
   - *they spoke last* → classify the reply and answer it with **the campaign's booking link**
   - *we spoke last and they went quiet* → **nudge**, after 2 days, then 5 more

```bash
python3 recover.py --sheet-csv "..."            # dry run: prints every mail it would send
python3 recover.py --sheet-csv "..." --apply    # send
0 7 * * * cd /path && python3 recover.py --all --apply     # only if not using Actions
```

### The gates, in order

| Gate | Why |
|---|---|
| marked booked in the sheet | the whole point |
| `can_reply` is false | Explee's compliance gate — unsubscribed, or never replied |
| **3 replies already sent** | the API allows at most three per message they sent; a fourth is a 429 |
| classifier says no | *non merci*, *pas intéressé*, out of office, a spam complaint — never nudged |
| already handled (note marker) | written into the lead's shared note, so a teammate sees it and a second machine does not repeat it |
| `MAX_SENDS_PER_RUN = 25` | a classifier bug costs 25 emails, not an inbox |

A `"recontactez-moi en janvier"` is queued to its own date rather than nudged in
two days, and fires itself when due.

### It writes French

The classifier reads both languages — the five real replies on your dashboard
(*"L'approche au résultat me plait. Open pour un 1er échange"* → warm;
*"Non merci !"*, *"pas très convaincant… vos mails partent dans les spams"* →
never contacted again) — and `"language": "fr"` in `config.json` switches the
templates and the proposed times (*jeudi 4 septembre à 15h00*, not *Thursday*).

## The number that decides whether any of this worked

```bash
python3 baseline.py --project 4021 --booked 10 --showed 5 --label 2026-08 --save
```

Pull it **now**, before changing anything. Explee knows what it sent, what
replied, what went hot and what it cost; it does not know who turned up, so
`--booked` and `--showed` are typed in from the calendar and stored next to the
spend they belong to (`cost-per-call.json`). If half the calls no-show, a $50
cost per call is really $100 — the tool says so — and that is a different problem
from lead sourcing, fixed by confirmations and reminders, not by better data.

## What a human still has to do

- Verify the response shapes once, per the block at the top.
- Pick a source from [SOURCES.md](SOURCES.md) and export a CSV. Accept that the
  intent arm may lose — that is what a test is.
- Read a dry run before the first `--apply`. These are real emails to real people.
- For Action 1 only: export `booked.json` from Calendly, or ask for the Calendly
  reader so it stops being a manual step.

## Files

| File | What |
|---|---|
| `explee.py` | API client + `python3 explee.py GET <path>` for checking shapes |
| `followups.py` | reply classifier, the two-slot generator, the templates |
| `recover.py` | Action 1: scan the inboxes, decide, send, mark the note; writes `reports/` |
| `state.py` | `reports/state.json`: what every task last did, read by the page |
| `report_page.py` | renders the state into `/autogtm-report.html` at the repo root |
| `sequence.py` | replies by step, and shorten a campaign's sequence once the numbers say so |
| `prequalify.py` | score people on the campaign's criteria, import only the ones that pass |
| `leadsource_test.py` | Action 2: prepare / control / import / compare |
| `baseline.py` | cost per call that actually showed up, before and after |
| `instantly_leads.py` | Instantly SuperSearch leads -> the CSV `prepare` eats |
| `mine.py` | every reply you have ever had, grouped by what they object to |
| `SOURCES.md` | every lead source with real France coverage, priced per usable lead |
| `leadsource_test.py overlap` | what share of another source's list Explee cannot reach |
| `brief.json` | the campaign copy both arms share - per-record project, not the subscription |
| `test_explee_autogtm.py` | 82 tests, offline |

## prescient.studio (37293) now sells DigitHelp (1 Dec 2026, owner)
Owner: "remplace Prescient par DigitHelp… on n'est plus des mecs de Google, on est des mecs de DigitHelp".
Changed: first-email project defaults (the "On vient de Google, où on a fait grandir six cents annonceurs." line →
"Chez DigitHelp, on pilote les pubs de marques comme Columbia ou Decathlon Travel."), Project docs (name, what you do,
industry, Annecy) and the proof facts (Prescient's Nutravya / VIPP / Allianz cases removed; DigitHelp's AEC Vacances
Meta Ads ROAS 1.5 → 9.02 in 6 months and its client logos, all from digithelp.fr). Offer unchanged: free audit of current ads.
Deal (Sébastien Marin, sebastien@digithelp.fr): qualified = e-commerce ≥ €5k/month ad spend, real need to outsource ads,
15+ min call; he asks the prospect for Google/Meta Ads access by email once the meeting is booked; he confirms each meeting;
test = 3 meetings max. Calendly link: asked, not received yet. Still to do: targeting = French e-commerce with ≥ €5k/month
ads (the preview lead was Dutch), budget is $0 and balance -$18.
- 1 Dec 12:25: owner "ne cite pas de marque": all client/brand names removed (email line is now "Chez DigitHelp, on pilote
  les pubs Google et Meta de boutiques en ligne.", rule "Jamais de nom de client ni de marque" added to the instructions,
  docs and proof facts anonymised). New campaign "E-commerces France qui dépensent 5 000 €+ par mois en pub Google ou Meta"
  (segment 534134, France only) started; project daily budget $20; the 6 Prescient campaigns stay paused.
  Booking link already in the project defaults: Sébastien's cal.com "rendez-vous-audit-ads".

## 1 Dec 2026 — manual date-proposal relances (owner)
Owner: relance interested leads silent 2+ days, propose dates (Wed 2 / Thu 3 Dec, 10h or 14h), never anyone with a call booked.
Booked lists = the two CRMs the owner shared for isbecologis (Google Sheet "PLANNING DES RENDEZ-VOUS LEADS", Noam; OneDrive
"SUIVI PROSPECT"); never commit their content. isbecologis (56317) sent 12:32-12:50 Paris from each thread's persona:
clinique de la Borde, Cap'devant, Merigous, Normandie Roto, ADIMC 35, Argonne Bois Energie, EFP Industrie, Sotubema.
Blocked by Explee's cap (3 replies per lead message): Juno France, Bananair, SDE, AERIS GreenTec → phone only.
Skipped: in a CRM (Scatair, Dupuis/Belrise, Berthillot, ICM-BAM/Alu Masue, Generation Piscine, Dodard/Godary), replied
in the last 2 days, wrong fit (granulés bois), ACPPA (sent to the owner's personal email), mwanavillages (asked WhatsApp).
leptitlogiciel (39965): not sent — bookings go to rdv.leptitlogiciel.fr, which neither CRM covers.
- 1 Dec 13:55: old Prescient hot leads recycled for DigitHelp (owner). Only e-commerce leads (DigitHelp qualifies e-commerce
  ≥ €5k/month ads): Beesdream, Beauvence, One Supplements got "c'est désormais Sébastien Marin, de l'agence DigitHelp, qui
  réalise ces audits" + his cal.com link, signed by the thread persona (Tom). Domaine Sainte-Marie and Your Healthy Fix:
  Explee reply cap. Not sent: schools/training, works and coaching leads (not e-commerce), Vitamoon (complained about the
  translation), Soyana (declined). The new DigitHelp campaign already produced a hot reply (Minérasève, 1 Dec 13:00).

### 2 Dec 2026, ~10:25 — ISB Ecologis relances (owner: 2-3 lines max)
- Clémentine (Domaine des Diamants Blancs, Croix): asked again for her technical director's name + number.
- Marino (Clinique de la Borde): back from Germany, asked for 15 min this week + a number (3rd reply in thread = Explee cap reached; next contact by phone).
- Jérôme (Génération Piscine, asked to be called on 23 Nov; our first answer wrongly said "Michel"): offered Thu 3 10:00 / Fri 4 14:00.
- New hot leads waiting in the inbox: Hervé Deboisanger (Brut de Bois, wants a site visit) and Maxime Leclercq (Cousin Group, wants a meeting).

## Slot wording without day numbers (3 Dec 2026, owner)

The Explee AI wrote wrong day numbers ("mardi 20" on the wrong date). Rule now: weekday only, never the day number or
month. Applied in: ISB Ecologis 56317 reply instructions (format line now « mardi à 10h ou mercredi à 15h »), stratenergies
55295 (CRÉNEAUX line added), and `relance.py` (`fr_day`/`en_day`: within 7 days the weekday alone; a date further out keeps
the full date with the month). Creha 61157 and Le P'tit Logiciel 39965 never propose slots (site / Calendly link); 30475 is
at the 3,000-char limit and has no slot format.

## 8 Dec 2026 — retarget each campaign at the people who reply (owner: lower the cost per lead)
Tools: edge functions `explee-read` (GET-only proxy, emails masked) and `explee-campaign-patch` (PATCH targeting fields:
positive/negative criteria, target_role, size, geography, example_clients; `keywords` is refused by the API with 422,
and every criterion must be ≤ 200 characters). Both are gated by `ab_isb_runs` rows `explee-read` / `explee-patch`
(the anon key is public): arm, run, disarm. Scratch tables `explee_probe` (request ids) and view `explee_contacts`.

**DigitHelp / prescient.studio, campaign 187263 "DTC nutrition & beauté"** (30 days: 2,598 emails, 20 replies, 5 hot,
$103.92, $20.78 per hot lead; all time 5,491 contacted, 163 replied, 21 hot, 35 not interested):
- Hot leads per 1,000 sent, by product (from the subject line): compléments & nutrition **10.4**, alimentation &
  boissons **8.6**, cosmétique & soin **1.9** (2,108 sent, 1 qualified), capillaire / animaux / sport 0.
- Job titles of the 21 hot leads: all founders, CEOs, owners, presidents, managing directors. No marketing role.
- 6 of 21 hot leads are Swiss (.ch).
- Patched 8 Dec 13:35: target_role = founders/CEO/owner only; positive = supplements, nutrition, superfoods, natural
  health, CBD first, then healthy food and specialty drinks, Suisse romande as a bonus; negative = cosmetics, skincare,
  make-up, perfume, hair; example_clients = six hot-lead brands. Re-read cost per hot lead around 22 Dec.
- 8 Dec 22:20: 187263 stopped on `lead_pool_exhausted` (pool 5,429 used of 5,435; it already said so at 13:20, before
  the retargeting). Cause: the BLOQUANT "CA publié 1-20 M€ avec source et millésime" — few small DTC brands publish
  their revenue. Patched: revenue 1-20 M€ "publié ou estimé (équipe, catalogue, volume de pub)", no longer blocking.
  Kept blocking: active, sustained ads; one verified decision-maker email per company. Revert if lead quality drops.
- 9 Dec 00:20 (owner): still not restarting. Size is now **5 employees minimum, no revenue criterion at all**
  (target_company_size and positive criteria). Next lever if the pool stays dry: let cosmetics back in at low priority,
  or soften "pub active et soutenue" from BLOQUANT to a priority.
- 9 Dec 00:45 (owner): two new e-commerce niches in project 37293, built from what replies on 187263, both started
  (Explee default cap $10/day each, inside the $25 project budget):
  - **588466 "Prescient – E-commerce alimentation & boissons (dirigeants)"**: food and drinks sold direct (coffee/tea,
    fine food, soft drinks, wine/spirits, healthy snacks), subscription/repeat purchase. 8.6 hot per 1,000 on 187263
    but only 347 sends there. Supplements excluded (187263 covers them).
  - **588480 "Prescient – E-commerce maison, literie & déco (dirigeants)"**: bedding, home linen, furniture, lighting,
    decor, high basket. Untested: heavy Meta/Google spenders.
  - Both: founders/CEO only, 5+ employees, no revenue rule, active ads BLOQUANT, FR/BE/Suisse romande/LU, copy and
    follow-ups inherited from the project (DigitHelp template). Compare hot leads per 1,000 sent after ~1,500 sends.
  - Campaigns are created in the UI (explee.com/app-auto-gtm/p/<project>/new, auto-create), then targeting is patched
    with `explee-campaign-patch`.

## 15 Dec 2026 — DigitHelp / prescient.studio: why the cost per hot lead doubled (owner: "$20 → $40+")
Only campaign sending is **187263 DTC nutrition & beauté** ($25/day):
| Window | Sent | Replies | Hot | Spend | Per hot |
|---|---|---|---|---|---|
| 30 days to ~8 Dec (earlier read) | 2,598 | 20 | 5 | $104 | **$21** |
| last 30 days | 4,801 | 31 | 3 | $192 | **$64** |
| last 7 days | 2,205 | 11 (all auto-replies) | 0 | $88 | — |
| all time | 10,960 | 84 | 10 | $438 | $44 |
Causes: (1) the good pool ran out on 8 Dec (`lead_pool_exhausted`, 106 left); to refill it the revenue rule was dropped
and size cut to 5+ employees on 8–9 Dec, so the leads since then are the weaker remainder; (2) December: the last
7 days' 15 replies are all out-of-office, and e-commerce founders are in peak season; (3) cosmetics converted at
1.9 hot per 1,000 vs supplements 10.4. Fix proposed to the owner: stop 187263, and spend on the two e-commerce
campaigns already built and waiting in review (588466 food & drinks, 3,631 leads, 8.6 hot per 1,000 on 187263 but
from only 347 sends; 588480 home/bedding/decor, 650 leads, untested), ideally from 5 Jan.
- 15 Dec 10:40 — **what replied, all campaigns of 37293** (Explee "replied" tabs, 31 positive = Hot / Demo / Call booked):
  - 187263 DTC (18 positive): supplements & natural health **12** (drops, CBD gels, probiotics, capsules, spirulina,
    collagen, sap, "formules"), food & drinks **3** (honey, wine, gift boxes), cosmetics 1. Unqualified: perfume,
    serums, skincare, coffee. **~7 of 18 outside France**: Swiss (FR and German), Germany (call booked), Dutch (NL/BE).
  - 187262 Écoles & formation (10 positive): vocational/compliance training, languages, private/bilingual schools,
    Swiss schools (3). DigitHelp only qualifies e-commerce, so not reusable for this client.
  - 187184 Travaux haut de gamme 2, 171549 Prescient studio 1 2 (mostly unqualified "acquisition chez…").
  - Conclusion: the winning niche is supplements / natural health, and the French pool is used up; the open pool is
    the same niche in **Switzerland (German), Germany, Austria, Netherlands/Flanders**, local language.
- State seen in the Explee UI the same morning: 187263 already **Paused**; 588466 food & drinks and 588480 home/decor
  **Active** (3 sends each, caps $12 / $13); project balance **−$3.60** (no sending without a top-up).
- 15 Dec 11:00 (owner: "ne te limite pas au complément alimentaire", French only): new campaign **628839 "E-commerces
  francophones tous secteurs avec pub Meta/Google (dirigeants)"** created in 37293, FR/BE/LU/CH, all e-commerce
  sectors. Explee's defaults fixed: example clients = Leleshop, One Supplements, Beesdream, Beauvence (big brands
  removed); target role = founders/CEOs/owners/MDs only. Positive: French-speaking e-commerce brand, monthly ad spend
  above threshold, founder-led. Negative: no paid acquisition, pure lead-gen. **Not started** (start blocked for
  owner confirmation; project balance −$3.60). The archived 1 Dec "E-commerces France 5 000 €+" campaign never sent.
- 15 Dec ~11:10 (owner): campaign 628839 filtered via `explee-campaign-patch` — size 5-50 employees (ideal 5-20,
  exclude >50), positive "ad pixel = priority", negative ">50 employees, chains, marketplaces (Shein, ManoMano, Jules)";
  campaign agent asked in chat to drop >50-employee / marketplace leads from the 10,320 pending and send pixel companies
  first (new search queued). Daily cap $8.
- 15 Dec ~11:00-11:25 — relance of every interested Prescient/DigitHelp lead except call booked (owner): **excluded**
  Jonathan Blondiau (CBX) and Philipp Fitz (Avelion), call booked; Soyana (declined) and Vitamoon (complaint).
  **Sent** (cal.com link of Sébastien): Minérasève (Jérémie), NYM (Mustapha, cc'd), AlguaThera (Eve), Apyforme
  (Yoann), Gramme 7 (Sandie), signed by the thread persona (Sébastien or Tom). **Blocked**: One Supplements (Explee
  follow-up limit), Beauvence, Beesdream, Domaine Sainte-Marie (Tom's sending mailbox no longer exists), Your Healthy
  Fix (3 replies already). **Skipped**: Blob Lab (told in October their budget is too small). Blozenn: send clicked
  when Chrome disconnected, unverified. SwissBioLab and the 14 non-e-commerce leads (schools, works, coaching): not done.
- 15 Dec 11:35 (Chrome back): Blozenn (Claire) and SwissBioLab (Xavier) relancés too → 7 relances sent in total.
  New hot reply the same morning from 628839/187263 pool: Elite CBD Worldwide (Pascal, "on peut en parler… je reviens
  vers vous") answered with Sébastien's cal.com link. Still open: the 14 non-e-commerce interested leads (owner to decide).
- 15 Dec ~12:10 — non-e-commerce interested leads (owner: "s'il y a encore des gens à relancer, relance"): Anne Crosset
  (Yelsi) sent. Kate Doherty (Lennen) typed but the Send click missed (window resized), not sent. Ibtissam Saad (ICARE)
  typed, send blocked by auto mode pending the owner's explicit OK. Rachid (Wake Up Success) and Christophe (LBM Paris):
  Tom's mailbox gone. Jacques (villas), Marco (CFPAE), Franck (ECS): Explee follow-up limit. Not checked yet: Khaled
  (Kality), Jérôme (Coursathome), Jean-Marie (Transitions Pro), Mila (UNIL MBA). German-speaking (SkillForward, BWSZO)
  left out: DigitHelp works in French only.
