// Fee tables verified 2026-12-18 against official platform pages:
// eBay: https://www.ebay.com/sellercenter/selling/start-selling-on-ebay/seller-fees
// Etsy: https://help.etsy.com/hc/en-us/articles/115014483627-What-are-the-Fees-and-Taxes-for-Selling-on-Etsy
// PayPal: https://www.paypal.com/us/business/fees
// Stripe: https://stripe.com/payments/pricing
// Notes: eBay Basic+ store rates verified 2026-12-18 on official Store selling fees page
// (https://www.ebay.com/help/selling/getting-paid/getting-paid?id=4809): most 12.7%,
// media 15.3%, trading cards 12.35%, guitars 6.7%, all cap $2,500 then 2.35%.
// Etsy Offsite Ads: 15% if shop made <$10k in 365 days, 12% if >=$10k, capped $100/order.
// PayPal Goods & Services 2.99% flat (no fixed fee) per PayPal merchant fees table.
// Rates change: every calculator exposes editable rate inputs.
export const FEES_CHECKED = '2026-12-18';
export const EBAY = {
  categories: [
    { id:'most', label:'Most categories', pct:13.6, cap:7500, storePct:12.7, storeCap:2500, pctAbove:2.35 },
    { id:'media', label:'Books, Movies & Music', pct:15.3, cap:7500, storePct:15.3, storeCap:2500, pctAbove:2.35 },
    { id:'cards', label:'Trading Cards', pct:13.25, cap:7500, storePct:12.35, storeCap:2500, pctAbove:2.35 },
    { id:'guitars', label:'Guitars & Basses', pct:6.7, cap:7500, storePct:6.7, storeCap:2500, pctAbove:2.35 },
  ],
  storePct: 12.7, storeCap: 2500, pctAbove: 2.35,
  perOrder: 0.40, perOrderSmall: 0.30, smallThreshold: 10,
  insertion: 0.35,
};
export const ETSY = { listing:0.20, transactionPct:6.5, processingPct:3.0, processingFixed:0.25, offsiteAdsUnder10k:15, offsiteAdsOver10k:12, offsiteAdsCap:100 };
export const PAYPAL = [
  { id:'checkout', label:'PayPal Checkout', pct:3.49, fixed:0.49 },
  { id:'card', label:'Standard card payments', pct:2.99, fixed:0.49 },
  { id:'gs', label:'Goods & Services', pct:2.99, fixed:0 },
];
export const STRIPE = { pct:2.9, fixed:0.30 };

// Applicable eBay rate for a category + store selection.
export function ebayRateFor(categoryId, store) {
  const c = EBAY.categories.find(x => x.id === categoryId) || EBAY.categories[0];
  const basic = store === 'basic';
  return { category: c, pct: basic ? c.storePct : c.pct, cap: basic ? c.storeCap : c.cap, pctAbove: c.pctAbove };
}
// Category dropdown label; percentage must reflect the selected store tier
// (regression: labels stayed at no-store rates under Basic store). Always the
// default category rate — never a manual override value.
export function ebayCategoryLabel(categoryId, store) {
  const r = ebayRateFor(categoryId, store);
  return `${r.category.label} — ${r.pct}%`;
}
// Helper text under the store select; must always match the selection (regression: it
// previously showed the Basic-store 12.7% while "No store" was selected).
export function ebayStoreHint(categoryId, store, overridePct = null) {
  const r = ebayRateFor(categoryId, store);
  const who = store === 'basic' ? 'Basic store or above' : 'No store';
  const base = `${who}: ${r.pct}% for ${r.category.label.toLowerCase()} (up to $${r.cap.toLocaleString('en-US')}, then ${r.pctAbove}%).`;
  return (overridePct !== null && overridePct !== r.pct)
    ? `${base} Manual override active: using ${overridePct}%.`
    : base;
}

// Square US rates verified 2026-12-18 on official Square fee calculator page:
// https://squareup.com/us/en/payments/fee-calculator
// Plans: Free $0/mo, Plus $49/mo, Premium $149/mo per location.
// Online rate applies to card payments online or through an invoice.
// Manual entry / card on file 3.5% + 15c on every plan. ACH invoice 1% ($1 min,
// $10 cap on Plus/Premium, no cap shown on Free) — content only, not modelled.
export const SQUARE_CHECKED = '2026-12-18';
export const SQUARE = {
  plans: [
    { id:'free', label:'Square Free — $0/mo', monthly:0 },
    { id:'plus', label:'Square Plus — $49/mo', monthly:49 },
    { id:'premium', label:'Square Premium — $149/mo', monthly:149 },
  ],
  methods: [
    { id:'inperson', label:'In person (tap, dip or swipe)', short:'In person', rates:{ free:{pct:2.6,fixed:0.15}, plus:{pct:2.5,fixed:0.15}, premium:{pct:2.4,fixed:0.15} } },
    { id:'online', label:'Online payment', short:'Online', rates:{ free:{pct:3.3,fixed:0.30}, plus:{pct:2.9,fixed:0.30}, premium:{pct:2.9,fixed:0.30} } },
    { id:'invoice', label:'Invoice (paid by card)', short:'Invoice (card)', rates:{ free:{pct:3.3,fixed:0.30}, plus:{pct:2.9,fixed:0.30}, premium:{pct:2.9,fixed:0.30} } },
    { id:'api', label:'Online via Payments API', short:'Payments API', rates:{ free:{pct:2.9,fixed:0.30}, plus:{pct:2.9,fixed:0.30}, premium:{pct:2.9,fixed:0.30} } },
    { id:'manual', label:'Manually entered / card on file', short:'Manual / card on file', rates:{ free:{pct:3.5,fixed:0.15}, plus:{pct:3.5,fixed:0.15}, premium:{pct:3.5,fixed:0.15} } },
  ],
};
export function squareRateFor(planId, methodId) {
  const plan = SQUARE.plans.find(p => p.id === planId) || SQUARE.plans[0];
  const method = SQUARE.methods.find(m => m.id === methodId) || SQUARE.methods[0];
  return { plan, method, ...method.rates[plan.id] };
}
