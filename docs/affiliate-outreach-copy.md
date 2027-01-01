# Affiliate outreach copy — the one that works (owner rule, 12 Dec 2026)

Owner: any affiliate email sent outside AffiliateFinder (Instantly, Inframail…) **uses the same copywriting as
AffiliateFinder's Wave 2**. Do not write a new pitch.

Wave 2 (AF, 23 Nov → Dec): 144 contacted, **20 replies (13.9%)**. Step 1 alone: 16 of 144 (11%). Step 2: 1/103.
Step 3: 3/55. Step 4: 0/43. Open/click tracking OFF on step 1 ("to increase deliverability"), no links in the body.
Schedule: day 0 → 3 → 7 → 12. Plain text, signed "Eliasse Hamour", one inbox (owner's Gmail).

## Per-lead fields (AF writes them with AI; we write them with Claude from the creator's own video/page)
- `subject` — short, about their content: "Your Apollo.io client hunting video", "Your Google Maps lead video and
  LinkFinder AI", "Your Smartlead vs Apollo comparison". Follow-ups reply in thread: "Re: {subject}".
- `opener` — 2 sentences proving we watched/read it, with a timestamp and one concrete detail:
  "I just watched your video on hunting freelance clients with email outreach. About six minutes in, I loved your
  reasoning for skipping CEOs and going straight for marketing managers."
  Sites: "I just read your Apollo page, the one that breaks down its data, intelligence, and execution layers."
- `product_line` — one clause, varied: "a tool that finds verified work emails and phone numbers from a single
  LinkedIn URL or a whole CSV" / "a B2B data enrichment platform where you paste a LinkedIn URL or CSV and get verified
  work emails and phone numbers back" / "…and charges only for contacts you look up".
- `reason` — why them, tied to their content: "because your LinkedIn outreach videos are built around the exact
  prospect lists it's made for".
Never: invented numbers, earnings promises, "better/cheaper than <named competitor>".

## Email 1 — day 0
```
Hi {first_name},

{opener}

I run partnerships at LinkFinder AI, {product_line}, and we'd love to work with you {reason}.

Here's what you'd get:

- 25% commission on every sale, recurring on every renewal, with a 90-day cookie
- Up to $500 earned per person referred, with no limit on referrals
- Anyone who signs up through your link stays yours for good
- Free credits to test LinkFinder AI before you write about it
- Commission confirmed 30 days after each payment, paid monthly by PayPal once you're owed $50
- A dashboard showing your clicks, signups, paying customers and earnings

Would you be open to it?

Best,
Eliasse Hamour
```
(AF varies the bullet order and picks 4–7 of them; "Free products for review" is in the offer too.)

## Email 2 — day 3, "Re: {subject}"
```
Hi {first_name},

Just following up on my note about LinkFinder AI in case it got buried.

If you'd like to see how it works first, I can send you free credits to test it out. You don't need to write
anything before you try it.

Would a quick yes or no work as a reply? Either answer is helpful.
```

## Email 3 — day 7, "Re: {subject}"
```
Hi {first_name},

We're just finalizing our partnership plans for this quarter, so wanted to send another note about LinkFinder AI.

Here's everything on the table. You'd earn 25% of every sale, and that repeats on every renewal. Your 90-day cookie
covers anyone who signs up through your link, and they stay yours for good. You can earn up to $500 per person
referred, with no limit on referrals. Commission is confirmed 30 days after each payment, and PayPal payouts go out
monthly once you're owed $50.

You also get free credits to test LinkFinder AI, free products for review, and a dashboard that tracks clicks,
signups, paying customers and earnings.

Interested in partnering up?
```

## Email 4 — day 12, "Re: {subject}"
```
Hi {first_name},

I've sent a few notes about LinkFinder AI, and I completely understand how busy you must be.

Quick question: are you not interested in partnering with LinkFinder AI? If so, even a quick line on why would be
really helpful. I have a campaign idea I think would work well for your audience.

Just reply "yes" if you'd like to hear it.

P.S. You'd earn 25% of every sale, recurring on every renewal.
```

## For Instantly
Four steps, waits 3/4/5 days, Email 1 body with `{{opener}}`, `{{product_line}}`, `{{reason}}` as custom lead
variables and `{{subject}}` as subject; follow-ups empty subject (= reply in thread). Open + click tracking off,
plain text, stop on reply. Replies are handled like AF's Inbox: a yes → /sign-up + reply with email → 500 test
credits → /affiliate link.

## Paid creators who refuse commission-only (owner, 30 Dec 2026)
Rule: the first video is a paid **test**, at the lowest price we can get. Tracked link + code, measure signups and
paying customers, then book several videos upfront if it converts. The 25% commission stays on top of the fee.
Threads are in the Instantly Unibox (Affiliates campaign); no contact details here, the repo is public.
- Julian Goldie (agency): asked $150 upfront, no commission-only. 30 Dec: countered $80 for the first mention;
  **accepted 30 Dec 22:39** (pay his Stripe link, then send link + code + brief, he confirms the date).
  vidIQ 30 Dec: 454k subs, ~770 long videos/30 days, ~8.4k views per video ($80 ≈ $9.5 per 1k views). His winners
  are AI-tool news / agent tutorials ("NEW Grok Bot Update is INSANE!" 49.8k); his lead-gen videos flop ("How to
  Automate Lead Generation with Hermes" 2.4k). Brief angle: an AI agent that finds leads with emails (Export Leads
  box + LinkFinder MCP). Titles scored on his channel: "NEW AI Lead Finder Agent is INSANE! (Finds Emails For You)" 92,
  "This AI Agent Finds 100 Leads With Emails in 2 Minutes!" 91. Keywords: ai lead generation (219k/mo, US 20%),
  ai lead generation tutorial (+114%), ai lead generation agency (US 27%). Risk: lead-gen searches are IN/PK heavy.
  31 Dec, owner: the video must show **enrichment** (our strength), not lead export. New titles scored on his channel:
  "NEW AI Agent Turns LinkedIn Profiles Into Emails & Phone Numbers!" 94, "This NEW AI Tool Finds Anyone's Email From
  LinkedIn (INSANE!)" 93. Demo path: Export Leads (AI card) → "Enrich this list" → phones / full profiles, or a list of
  LinkedIn URLs straight into Enrich Data.
  31 Dec, full channel check (vidIQ): all 8 of his 2026 lead-gen videos did 0.9k–2.8k (all built on Hunter); his
  >10k videos are big-brand AI news and agent tutorials (Claude, Hermes, Gemini, ChatGPT; 40k–150k), Obsidian/MCP
  connector videos 10k–26k. Decision: the $80 mention goes **inside his next Claude or Hermes video**, shown as the
  LinkFinder MCP connector (Claude Settings > Connectors / Hermes), then a list in Enrich Data. Audience to convert:
  agency owners and consultants who run outreach. He signs up himself; we add 1,000 test credits and make his
  `?ref=` partner link (no account created on his behalf). Brief kept in `work/` (git-ignored). **Sent 31 Dec 00:13** with a request for a PayPal invoice instead of
  Stripe (owner's choice); owner pays the invoice. Next: his signup email → +1,000 test credits + `?ref=` partner row.
  1 Jan 2027: Stripe only in the end, then a PayPal invoice; **owner paid $80 on 1 Jan (11:37, receipt in the thread)**.
  11:43 reply sent: full brief again in one email + asked which video and the publish date. Still waiting: his signup
  email (→ +1,000 credits + tracked link) and the date.
  11:50 owner: the product must be central, not an end line → second email asked for a live demo, name + site said
  aloud, pricing ($49/5,000 credits, ~10 credits per email, 500 bonus), his honest take, link in description + pinned comment.
- Build With Hassan (TikTok @buildwithhassan6 + WhatsApp Channel, no YouTube): fixed fee only, quoted $50 (+$30 bio link).
  30 Dec: audience mostly Pakistan, Instagram reels 1–5k views, WhatsApp 5.4k followers with few reactions → advised to pass.
  TokPortal (scraped 30 Oct 2026): 9,037 followers, 160 videos, avg 121k views over the last 10 (likely skewed by one
  or two viral videos). Audience country unknown: our signup refuses IN, PK, BD, PH, EG, ID…
  (`docs/growth-diagnosis-2026-11.md`), so check his top countries before paying.
- ARC Tutorials (YouTube, ~70k subs): $100 dedicated video / $50 integration. Owner 30 Dec: ignore.
Nothing is paid until the owner pays the creator's link himself.
**Owner rule (31 Dec 2026): pick the placement with the most expected views.** Views and revenue go together;
20× the views beats a better-fitting format with few views. So on a channel where our topic flops, a mention
inside a big video beats a dedicated video on our topic.
