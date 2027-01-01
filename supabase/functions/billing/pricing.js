// Credit packs of any size (owner, 1 Jan 2027): a slider in steps of 1,000 credits, price per credit falls as
// the pack grows, always dearer than the subscriptions (Starter $9.80 / 1,000, Professional $4.95 / 1,000).
// Anchors keep the three existing packs at their current prices ($50 / 2,000, $100 / 5,000, $250 / 15,000).
// Shared by the edge function (the price charged) and app.html (the price shown) — tests/custom-credits.test.mjs.
export const STEP = 1000, MIN_CREDITS = 1000, MAX_CREDITS = 100000;
export const ANCHORS = [ // [credits, USD]
  [1000, 29], [2000, 50], [5000, 100], [10000, 175], [15000, 250],
  [20000, 310], [30000, 420], [50000, 625], [100000, 1100],
];

export function roundCredits(n) {
  const c = Math.ceil(Math.max(Number(n) || 0, MIN_CREDITS) / STEP) * STEP;
  return Math.min(c, MAX_CREDITS);
}

export function priceFor(credits) {
  const c = roundCredits(credits);
  for (let i = 1; i < ANCHORS.length; i++) {
    const [c0, p0] = ANCHORS[i - 1], [c1, p1] = ANCHORS[i];
    if (c <= c1) return Math.round(p0 + (p1 - p0) * (c - c0) / (c1 - c0));
  }
  return ANCHORS[ANCHORS.length - 1][1];
}

// For a list: the credits it still needs, rounded up to the next 1,000, and the next bigger anchor as the
// "better value" option when it costs at most 50% more (we sell a bit more, the buyer pays less per credit).
export function offerForNeed(needCredits) {
  const exact = roundCredits(needCredits);
  const next = ANCHORS.map(a => a[0]).find(c => c > exact);
  const out = { exact: { credits: exact, usd: priceFor(exact) } };
  if (next && priceFor(next) <= priceFor(exact) * 1.5) out.upsell = { credits: next, usd: priceFor(next) };
  return out;
}
