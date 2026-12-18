// Fee tables verified 2026-12-18 against official platform pages:
// eBay: https://www.ebay.com/sellercenter/selling/start-selling-on-ebay/seller-fees
// Etsy: https://help.etsy.com/hc/en-us/articles/115014483627-What-are-the-Fees-and-Taxes-for-Selling-on-Etsy
// PayPal: https://www.paypal.com/us/business/fees
// Stripe: https://stripe.com/payments/pricing
// Notes: eBay store rate 12.7% applies to most categories (Basic+), cap $2,500; category rates vary.
// Etsy Offsite Ads: 15% if shop made <$10k in 365 days, 12% if >=$10k, capped $100/order.
// PayPal Goods & Services 2.99% flat (no fixed fee) per PayPal merchant fees table.
// Rates change: every calculator exposes editable rate inputs.
export const FEES_CHECKED = '2026-12-18';
export const EBAY = {
  categories: [
    { id:'most', label:'Most categories', pct:13.6, cap:7500, pctAbove:2.35 },
    { id:'media', label:'Books, Movies & Music', pct:15.3, cap:7500, pctAbove:2.35 },
    { id:'cards', label:'Trading Cards', pct:13.25, cap:7500, pctAbove:2.35 },
    { id:'guitars', label:'Guitars & Basses', pct:6.7, cap:7500, pctAbove:2.35 },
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
