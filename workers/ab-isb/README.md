# A/B test: Explee vs our own sending, same ISB campaign (decided 3 Dec 2026)

Owner's question: is "Explee for leads + our own sending" at least 2-3x cheaper **per hot lead** than Explee AutoGTM,
measured, not estimated. Validated by the owner 3 Dec 21:20.

## Baseline (Explee dashboard, ISB Éco-Logis project 56317, read 3 Dec)
- Price: **$0.04 per email sent, leads included** (Spent = emails × $0.04). No separate lead charge.
- Last 7 days: 6,572 emails (870 first emails, 5,702 follow-ups, ~7.5 emails per prospect), 10 hot leads, $262.88
  → ~$26 per hot lead. 87% of spend is follow-ups.
- All time: 39,912 emails, 30 hot leads, $1,596 → $53 per hot lead.
  - Santé (EHPAD, cliniques, SSR…), segment 315146: 7,814 emails, 10 hot, **$31.26 per hot lead** ← test campaign.
  - PME industrielles: 30,325 emails, 20 hot, $60.65 per hot lead.
- Explee's own notes on the Santé pool: ~13,750 people found, ~33% email find rate, ~half have no LinkedIn URL.
- On 3 Dec all ISB campaigns were paused (balance −$0.76).

## Design
- Same ICP (Santé segment), same period, ~2,500 prospects per arm (≈25-30 hot leads each at Explee's rate).
- Arm A: Explee as today. Arm B: Explee API search (free) → email via LinkFinder AI when a LinkedIn URL exists
  (verified), else Explee email (1.5 credits basic) → same copy and follow-up count → sending tool with pre-warmed
  mailboxes. Arm B must exclude everyone Explee already has in the project (dedupe before import).
- Duration 4-5 weeks (sequences run ~6 follow-ups).
- One page, updated daily: per arm, spend, emails, hot leads, **cost per hot lead**.
- Arm B budget ≈ $320-350 (leads ~$75, tool ~$95/month, ~30 pre-warmed mailboxes + domains ~$150-180).
  Arm A for the same 2,500 prospects ≈ $760.

## Scaled down (owner, 3 Dec 22:36): a test, no commitments
- 10 pre-warmed Google mailboxes on 2 domains, 1 month, cancelled after. Exact quote shown before any order.
- Sending tool for 1 month only; Instantly can be downgraded to Growth ($47: 5,000 emails, 1,000 contacts/month).
- ~1,000 prospects in arm B over 4-6 weeks (~250 emails/day, ~7.5 per prospect) → ~8-12 hot leads expected per arm:
  enough to see the order of magnitude and inbox placement, not a precise figure. If ambiguous, extend one month with
  the same 10 mailboxes. Total ≈ $130-150.

## Blocked on the owner (3 Dec)
1. Instantly: add a payment method (the $107 Hyper Growth renewal failed; retry 7 Dec). Needed to quote and order
   pre-warmed mailboxes (`dfy_orders_create` returns 402 without a card).
2. `EXPLEE_API_KEY` in the repo's GitHub secrets; top up the Explee balance.
3. LinkFinder AI MCP returned "text is not defined" (500) on 3 Dec for find_leads_ai and find_company_email: to fix
   before arm B uses LinkFinder for emails.

Sender assumption (owner did not answer): same first name as Explee's ISB persona, "Clément Moreau", on neutral domains.
