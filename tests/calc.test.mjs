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
