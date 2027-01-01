// Dodo TEST mode copy of the billing function (DODO_TEST_API_KEY, test.dodopayments.com, own product).
// Deploy with ../billing/core.ts and ../billing/pricing.js copied next to this file. docs/billing-recovery.md.
(globalThis as any).__BILLING_TEST = true;
await import('./core.ts');
