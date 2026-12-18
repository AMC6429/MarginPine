import assert from 'node:assert';
import { ebayFees, etsyFees, paymentFee, reverseFee, markupCalc, markupToMargin, marginCalc, breakEven } from '../src/lib/calc.mjs';
import { EBAY, ETSY, PAYPAL, STRIPE } from '../src/lib/fees.mjs';
let n = 0; const eq = (a,b,msg) => { assert.strictEqual(a,b,msg); n++; };
// eBay $100 most categories no store: 13.6 + 0.40 = 14.00
eq(ebayFees({total:100,pct:13.6,cap:7500,pctAbove:2.35,perOrder:0.40,perOrderSmall:0.30,smallThreshold:10}).totalFees, 14.00, 'ebay 100');
// eBay small order $8: 1.088+0.30=1.39
eq(ebayFees({total:8,pct:13.6,cap:7500,pctAbove:2.35,perOrder:0.40,perOrderSmall:0.30,smallThreshold:10}).totalFees, 1.39, 'ebay small');
// eBay above cap $10,000: 7500*.136=1020 + 2500*.0235=58.75 +0.40 = 1079.15
eq(ebayFees({total:10000,pct:13.6,cap:7500,pctAbove:2.35,perOrder:0.40,perOrderSmall:0.30,smallThreshold:10}).totalFees, 1079.15, 'ebay cap');
// PayPal Checkout $100: fee 3.98 net 96.02; reverse net 100 -> charge 104.12
eq(paymentFee({amount:100,pct:3.49,fixed:0.49}).fee, 3.98, 'paypal fee');
eq(paymentFee({amount:100,pct:3.49,fixed:0.49}).net, 96.02, 'paypal net');
eq(reverseFee({targetNet:100,pct:3.49,fixed:0.49}).charge, 104.12, 'paypal reverse');
// Stripe $100: 3.20 fee; reverse net 100 -> 103.30 ((100.30)/0.971=103.295..)
eq(paymentFee({amount:100,pct:2.9,fixed:0.30}).fee, 3.20, 'stripe fee');
eq(reverseFee({targetNet:100,pct:2.9,fixed:0.30}).charge, 103.30, 'stripe reverse');
// Etsy $25 + $5 shipping: listing .20 + transaction 1.95 + processing .90+.25=1.15 -> 3.30
eq(etsyFees({price:25,shippingCharged:5}).totalFees, 3.30, 'etsy');
// Markup 50% on $40 = $60, margin 33.33%
const mk = markupCalc({cost:40,markupPct:50}); eq(mk.price,60,'markup price'); eq(mk.marginPct,33.33,'markup margin');
eq(markupToMargin(100),50,'100% markup = 50% margin');
// Margin price 100 cost 60 = 40% margin, 66.67% markup; fee-aware 13.6% fee -> net 26.40, net margin 26.4%
const mg = marginCalc({price:100,cost:60,feePct:13.6}); eq(mg.marginPct,40,'margin'); eq(mg.markupPct,66.67,'margin markup'); eq(mg.netProfit,26.40,'fee-aware net');
// Break-even fixed 1000 price 50 var 30 = 50 units, revenue 2500
const be = breakEven({fixedCosts:1000,price:50,variableCost:30,targetProfit:500,expectedUnits:100});
eq(be.units,50,'be units'); eq(be.revenue,2500,'be revenue'); eq(be.unitsForTarget,75,'be target'); eq(be.marginOfSafetyPct,50,'be safety');
// Fee table sanity
eq(EBAY.categories[0].pct,13.6,'ebay table'); eq(ETSY.transactionPct,6.5,'etsy table'); eq(PAYPAL[0].pct,3.49,'paypal table'); eq(STRIPE.pct,2.9,'stripe table');
console.log(`All ${n} tests passed.`);
// --- Edge cases (added pre-push audit 2026-12-18) ---
import { ebayProfit, marginToMarkup, requiredPriceForMargin, money } from '../src/lib/calc.mjs';
eq(money(1.005),1.01,'rounding half up'); eq(money(-1.005),-1.01,'rounding negative');
eq(ebayFees({total:0,pct:13.6,cap:7500,pctAbove:2.35,perOrder:0.40,perOrderSmall:0.30,smallThreshold:10}).totalFees,0.30,'ebay zero total per-order');
eq(ebayFees({total:10,pct:13.6,cap:7500,pctAbove:2.35,perOrder:0.40,perOrderSmall:0.30,smallThreshold:10}).orderFee,0.30,'ebay $10 threshold');
eq(ebayFees({total:10.01,pct:13.6,cap:7500,pctAbove:2.35,perOrder:0.40,perOrderSmall:0.30,smallThreshold:10}).orderFee,0.40,'ebay above $10');
eq(etsyFees({price:1000,shippingCharged:0,offsiteAdsPct:15}).offsite,100,'etsy offsite cap $100');
eq(etsyFees({price:0,shippingCharged:0}).totalFees,0.45,'etsy zero price listing+processing fixed');
eq(paymentFee({amount:0,pct:3.49,fixed:0.49}).net,-0.49,'paypal zero amount');
eq(reverseFee({targetNet:0,pct:3.49,fixed:0.49}).charge,0.51,'reverse zero target');
eq(reverseFee({targetNet:100,pct:100,fixed:0}).charge,Infinity,'reverse 100% impossible');
eq(markupCalc({cost:0,markupPct:50}).price,0,'markup zero cost');
eq(marginCalc({price:0,cost:10}).marginPct,0,'margin zero price no NaN');
eq(marginToMarkup(50),100,'50% margin = 100% markup');
eq(requiredPriceForMargin({cost:60,targetMarginPct:30,feePct:13.6}),106.38,'target price fee-aware');
eq(requiredPriceForMargin({cost:60,targetMarginPct:90,feePct:13.6}),Infinity,'target impossible');
eq(breakEven({fixedCosts:1000,price:30,variableCost:30}).units,Infinity,'be zero contribution');
eq(breakEven({fixedCosts:0,price:50,variableCost:30}).units,0,'be zero fixed');
eq(breakEven({fixedCosts:1001,price:50,variableCost:30}).units,51,'be ceil units');
eq(breakEven({fixedCosts:1001,price:50,variableCost:30}).revenue,2550,'be revenue at ceil units');
console.log(`Edge cases passed. Total assertions: ${n}`);

// --- Insertion fee monthly model (listing-based, not per order) ---
import { insertionMonthlyCost } from '../src/lib/calc.mjs';
eq(insertionMonthlyCost({paidListings:0, feePerListing:0.35}),0,'insertion 0 listings');
eq(insertionMonthlyCost({paidListings:1, feePerListing:0.35}),0.35,'insertion 1 listing');
eq(insertionMonthlyCost({paidListings:10, feePerListing:0.35}),3.50,'insertion 10 listings');
eq(insertionMonthlyCost({paidListings:100, feePerListing:0.35}),35.00,'insertion 100 listings');
console.log(`Insertion tests passed. Total assertions: ${n}`);

// --- Phase 5 QA regressions: breakdown accuracy (remaining revenue != profit), negative/zero ---
const qaEbay = ebayProfit({price:100,itemCost:55,pct:13.6,cap:7500,pctAbove:2.35,perOrder:0.40,perOrderSmall:0.30,smallThreshold:10});
eq(qaEbay.totalFees,14.00,'qa ebay fees $100');
eq(qaEbay.netProfit,31.00,'qa ebay profit = sale - fees - cost');
eq(money(qaEbay.total-qaEbay.totalFees),86.00,'qa remaining after fees is 86, not profit');
const qaLoss = ebayProfit({price:100,itemCost:95,pct:13.6,cap:7500,pctAbove:2.35,perOrder:0.40,perOrderSmall:0.30,smallThreshold:10});
eq(qaLoss.netProfit,-9.00,'qa negative profit preserved');
eq(qaLoss.marginPct,-9,'qa negative margin');
const qaZero = ebayProfit({price:0,itemCost:0,pct:13.6,cap:7500,pctAbove:2.35,perOrder:0.40,perOrderSmall:0.30,smallThreshold:10});
eq(qaZero.marginPct,0,'qa zero price margin no NaN');
eq(marginCalc({price:100,cost:55,feePct:14}).netProfit,31,'qa margin net after fees');
eq(marginCalc({price:100,cost:90,feePct:14}).netProfit,-4,'qa margin negative net');
eq(markupCalc({cost:55,markupPct:81.8181818,feePct:14}).netProfit,31,'qa markup net approx');
console.log(`Phase 5 QA regressions passed. Total assertions: ${n}`);

// --- eBay store helper regression: hint must match selected store + category ---
import { ebayRateFor, ebayStoreHint } from '../src/lib/fees.mjs';
eq(ebayRateFor('most','none').pct,13.6,'no-store most 13.6');
eq(ebayRateFor('most','none').cap,7500,'no-store cap 7500');
eq(ebayRateFor('most','basic').pct,12.7,'basic most 12.7');
eq(ebayRateFor('most','basic').cap,2500,'basic cap 2500');
eq(ebayRateFor('media','basic').pct,15.3,'basic media 15.3');
eq(ebayRateFor('cards','basic').pct,12.35,'basic cards 12.35');
eq(ebayRateFor('cards','none').pct,13.25,'no-store cards 13.25');
eq(ebayRateFor('guitars','basic').pct,6.7,'basic guitars 6.7');
eq(ebayRateFor('guitars','basic').cap,2500,'basic guitars cap 2500');
if(!ebayStoreHint('most','none').startsWith('No store: 13.6%')) throw new Error('hint no-store mismatch: '+ebayStoreHint('most','none')); n++;
if(ebayStoreHint('most','none').includes('12.7%')) throw new Error('hint shows basic rate under no store'); n++;
if(!ebayStoreHint('most','basic').startsWith('Basic store or above: 12.7%')) throw new Error('hint basic mismatch'); n++;
if(!ebayStoreHint('cards','basic').includes('12.35%')) throw new Error('hint cards basic mismatch'); n++;
if(!ebayStoreHint('most','none',10).includes('Manual override active: using 10%')) throw new Error('hint override missing'); n++;
console.log(`eBay store hint regressions passed. Total assertions: ${n}`);

// --- eBay dropdown consistency: option labels must match store tier + applied rate ---
import { ebayCategoryLabel } from '../src/lib/fees.mjs';
const labelCases = [
  ['most','none','Most categories — 13.6%'], ['media','none','Books, Movies & Music — 15.3%'],
  ['cards','none','Trading Cards — 13.25%'], ['guitars','none','Guitars & Basses — 6.7%'],
  ['most','basic','Most categories — 12.7%'], ['media','basic','Books, Movies & Music — 15.3%'],
  ['cards','basic','Trading Cards — 12.35%'], ['guitars','basic','Guitars & Basses — 6.7%'],
];
for (const [cat, store, expected] of labelCases) {
  if (ebayCategoryLabel(cat, store) !== expected) throw new Error(`label ${cat}/${store}: ${ebayCategoryLabel(cat, store)} != ${expected}`); n++;
  if (!ebayCategoryLabel(cat, store).endsWith(ebayRateFor(cat, store).pct + '%')) throw new Error(`label/rate mismatch ${cat}/${store}`); n++;
}
if (ebayCategoryLabel('most','basic').includes('13.6')) throw new Error('dropdown shows 13.6% under Basic store'); n++;
if (ebayCategoryLabel('cards','basic').includes('13.25')) throw new Error('dropdown shows 13.25% under Basic store'); n++;
console.log(`eBay dropdown consistency regressions passed. Total assertions: ${n}`);

// --- Sticky result panel stability regressions (structural) ---
import { readFileSync } from 'node:fs';
const layout = readFileSync(new URL('../src/layouts/BaseLayout.astro', import.meta.url), 'utf8');
const stickyChecks = [
  ['.calc-main>.results{position:sticky;top:88px;max-height:calc(100dvh - 104px)', 'sticky panel constrained to calc-main with viewport cap'],
  ['body:has(.sticky-result) .consent{bottom:calc(79px', 'consent banner clears mobile sticky bar'],
  ['.sticky-result span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}', 'sticky bar label cannot wrap'],
  ['min-height:57px;display:flex', 'sticky bar stable height'],
  ['overflow-x:clip', 'no horizontal scrollbar width shifts'],
  ["closest('[data-mirror]')", 'MutationObserver ignores own mirror writes'],
  ['pointer:coarse', 'kb-open only for coarse pointers'],
];
for (const [needle, label] of stickyChecks) {
  if (!layout.includes(needle)) throw new Error(`sticky regression missing: ${label}`); n++;
}
if (layout.includes('.calc>.results{position:sticky')) throw new Error('old unconstrained sticky rule returned'); n++;
for (const slug of ['ebay','etsy','paypal','markup','profit-margin','break-even']) {
  const page = readFileSync(new URL(`../src/pages/${slug}-fee-calculator.astro`.replace('markup-fee','markup').replace('profit-margin-fee','profit-margin').replace('break-even-fee','break-even'), import.meta.url), 'utf8');
  if (!page.includes('<div class="calc-main"><div class="grid">')) throw new Error(`${slug}: calc-main wrapper missing`); n++;
}
console.log(`Sticky panel regressions passed. Total assertions: ${n}`);
