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
  ['.calc-main>.results.results-sticky{position:sticky;top:88px}', 'sticky only via fit-checked class, no internal scroll'],
  ["panel.classList.toggle('results-sticky',fits)", 'JS toggles sticky by panel-vs-viewport fit'],
  ['panel.offsetHeight<=window.innerHeight-104', 'complete panel must fit below header to stick'],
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
if (/\.results\{[^}]*overflow-y:auto/.test(layout)||layout.includes('max-height:calc(100dvh - 104px);overflow-y:auto')) throw new Error('results panel nested scroll returned'); n++;
for (const slug of ['ebay','etsy','paypal','markup','profit-margin','break-even']) {
  const page = readFileSync(new URL(`../src/pages/${slug}-fee-calculator.astro`.replace('markup-fee','markup').replace('profit-margin-fee','profit-margin').replace('break-even-fee','break-even'), import.meta.url), 'utf8');
  if (!page.includes('<div class="calc-main"><div class="grid">')) throw new Error(`${slug}: calc-main wrapper missing`); n++;
}
console.log(`Sticky panel regressions passed. Total assertions: ${n}`);

// --- Phase 19: discount / Square / break-even ROAS ---
import { discountCalc, originalPriceFromSale, squareMonthly, roasCalc } from '../src/lib/calc.mjs';
import { SQUARE, squareRateFor } from '../src/lib/fees.mjs';
// Discount $80, 25% then 10%: 60 -> 54, savings 26, effective 32.5% (not 35%)
const dc = discountCalc({originalPrice:80,discountPct:25,secondDiscountPct:10,cost:35,feePct:13.6,fixedFee:0.40});
eq(dc.afterFirst,60,'discount after first'); eq(dc.salePrice,54,'discount sale price');
eq(dc.savings,26,'discount savings'); eq(dc.effectivePct,32.5,'discount effective not additive');
eq(dc.profitBefore,33.72,'discount profit before'); eq(dc.profitAfter,11.26,'discount profit after');
eq(dc.marginAfterPct,20.84,'discount margin after'); eq(dc.unitsPer100,300,'discount volume per 100');
eq(originalPriceFromSale({salePrice:54,discountPct:25,secondDiscountPct:10}),80,'discount reverse original');
eq(discountCalc({originalPrice:0,discountPct:25}).salePrice,0,'discount zero price');
eq(discountCalc({originalPrice:100,discountPct:0}).salePrice,100,'discount zero pct');
eq(discountCalc({originalPrice:100,discountPct:100}).salePrice,0,'discount 100%');
eq(discountCalc({originalPrice:100,discountPct:150}).salePrice,0,'discount over 100 clamped');
eq(discountCalc({originalPrice:50,discountPct:50,cost:40}).profitAfter,-15,'discount below cost negative profit');
eq(discountCalc({originalPrice:50,discountPct:50,cost:40}).volumeMultiplier,Infinity,'discount impossible volume');
eq(originalPriceFromSale({salePrice:10,discountPct:100}),Infinity,'discount reverse impossible');
eq(discountCalc({originalPrice:1000000,discountPct:10}).salePrice,900000,'discount extreme price');
// Square official rates (verified 2026-12-18 squareup.com/us/en/payments/fee-calculator)
eq(squareRateFor('free','inperson').pct,2.6,'square free inperson pct');
eq(squareRateFor('free','inperson').fixed,0.15,'square free inperson fixed');
eq(squareRateFor('free','online').pct,3.3,'square free online');
eq(squareRateFor('free','invoice').pct,3.3,'square invoice = online rate');
eq(squareRateFor('plus','online').pct,2.9,'square plus online');
eq(squareRateFor('premium','inperson').pct,2.4,'square premium inperson');
eq(squareRateFor('premium','manual').pct,3.5,'square manual all plans');
eq(squareRateFor('plus','api').pct,2.9,'square api');
eq(SQUARE.plans[1].monthly,49,'square plus subscription');
eq(paymentFee({amount:100,pct:2.6,fixed:0.15}).fee,2.75,'square $100 inperson fee');
eq(paymentFee({amount:100,pct:2.6,fixed:0.15}).net,97.25,'square $100 net');
eq(reverseFee({targetNet:100,pct:2.6,fixed:0.15}).charge,102.82,'square reverse net 100');
const sm = squareMonthly({monthlyVolume:10000,avgTicket:50,pct:2.6,fixed:0.15,planMonthly:0});
eq(sm.transactions,200,'square monthly transactions'); eq(sm.totalFees,290,'square monthly fees free');
eq(squareMonthly({monthlyVolume:10000,avgTicket:50,pct:2.5,fixed:0.15,planMonthly:49}).totalFees,329,'square monthly plus incl subscription');
eq(squareMonthly({monthlyVolume:0,avgTicket:50,pct:2.6,fixed:0.15}).totalFees,0,'square monthly zero volume');
eq(squareMonthly({monthlyVolume:10000,avgTicket:0,pct:2.6,fixed:0.15}).transactions,0,'square monthly zero ticket no NaN');
// ROAS example: $100, cost 40, ship 5, fees 10%, returns 5% @ $8, target $10, CPA $30
const rc = roasCalc({price:100,productCost:40,shippingCost:5,feePct:10,returnRatePct:5,returnCost:8,targetProfitPerOrder:10,adSpendPerOrder:30});
eq(rc.keptRevenue,95,'roas kept revenue'); eq(rc.contribution,40.10,'roas contribution');
eq(rc.breakEvenRoas,2.50,'roas break-even ceil 2dp'); eq(rc.maxCpa,40.10,'roas max CPA');
eq(rc.targetRoas,3.33,'roas target ceil 2dp'); eq(rc.actualRoas,3.33,'roas actual');
eq(rc.profitAfterAds,10.10,'roas profit after ads');
eq(roasCalc({price:100,productCost:50}).breakEvenRoas,2,'roas 50% margin = 2x');
eq(roasCalc({price:100,productCost:110}).breakEvenRoas,Infinity,'roas negative contribution impossible');
eq(roasCalc({price:100,productCost:110,adSpendPerOrder:10}).profitAfterAds,-20,'roas negative profit after ads');
eq(roasCalc({price:0,productCost:0}).breakEvenRoas,Infinity,'roas zero price impossible');
eq(roasCalc({price:100,productCost:40,targetProfitPerOrder:60}).targetRoas,Infinity,'roas target exceeds contribution');
eq(roasCalc({price:100,productCost:40,returnRatePct:100,returnCost:8}).contribution,-48,'roas 100% returns');
eq(roasCalc({price:100,productCost:40,adSpendPerOrder:0}).actualRoas,null,'roas no ad spend actual null');
// Phase 19 structural: calc-main wrapper + GA4 names wired
for (const slug of ['discount-calculator','square-fee-calculator','break-even-roas-calculator']) {
  const page = readFileSync(new URL(`../src/pages/${slug}.astro`, import.meta.url), 'utf8');
  if (!page.includes('<div class="calc-main"><div class="grid">')) throw new Error(`${slug}: calc-main wrapper missing`); n++;
  if (!page.includes('sticky-result')) throw new Error(`${slug}: sticky bar missing`); n++;
}
for (const name of ["'discount'","'square'","'break_even_roas'"]) {
  if (!layout.includes(name)) throw new Error(`GA4 calculator name missing: ${name}`); n++;
}
console.log(`Phase 19 tests passed. Total assertions: ${n}`);

// Phase 19 audit regressions
eq(roasCalc({price:100,productCost:40,shippingCost:5,feePct:10}).contribution,45,'roas visible defaults contribution 45');
eq(roasCalc({price:100,productCost:40,shippingCost:5,feePct:10}).breakEvenRoas,2.23,'roas 100/45 ceil 2.23');
eq(rc.returnRevenueLoss,5,'roas return revenue loss itemized'); eq(rc.expectedReturnCost,0.40,'roas expected return cost'); eq(rc.fees,9.50,'roas fees on kept revenue');
eq(roasCalc({price:100,productCost:40,adSpendPerOrder:0}).profitAfterAds,60,'roas zero ad spend profit=contribution');
eq(discountCalc({originalPrice:80,discountPct:25,secondDiscountPct:10,cost:35,feePct:13.6,fixedFee:0.40}).volumeIncreasePct,199.57,'discount volume increase pct distinct from total');
eq(discountCalc({originalPrice:100,discountPct:0,cost:50}).volumeIncreasePct,0,'discount 0% no volume increase');
eq(discountCalc({originalPrice:100,discountPct:100,cost:50}).volumeIncreasePct,Infinity,'discount 100% volume impossible');
eq(squareRateFor('premium','online').fixed,0.30,'square premium online fixed'); eq(SQUARE.plans[2].monthly,149,'square premium subscription');
console.log(`Phase 19 audit tests passed. Total assertions: ${n}`);

// Phase 19 final corrections regressions
import { percentOffBetween } from '../src/lib/calc.mjs';
const dv = discountCalc({originalPrice:100,discountPct:20,cost:71}); // profit 29 -> 9, ratio 3.222...
eq(dv.volumeMultiplier,3.23,'discount required multiplier rounds UP not 3.22');
eq(dv.unitsPer100,323,'discount whole units ceil from unrounded ratio');
eq(dv.volumeIncreasePct,222.22,'discount % increase from same unrounded ratio');
const dv2 = discountCalc({originalPrice:80,discountPct:25,secondDiscountPct:10,cost:35,feePct:13.6,fixedFee:0.40});
eq(dv2.volumeMultiplier,3,'discount default multiplier ceil 3.00'); eq(dv2.unitsPer100,300,'discount default units 300');
eq(percentOffBetween({originalPrice:80,salePrice:54}),32.5,'percent off between prices');
eq(percentOffBetween({originalPrice:50,salePrice:50}),0,'percent off none');
eq(percentOffBetween({originalPrice:50,salePrice:0}),100,'percent off free');
eq(percentOffBetween({originalPrice:0,salePrice:10}),0,'percent off zero original safe');
for (const m of SQUARE.methods) { if (!m.short || m.short.length>22) throw new Error(`square short label too long: ${m.id}`); n++; }
const layoutFinal = readFileSync(new URL('../src/layouts/BaseLayout.astro', import.meta.url), 'utf8');
if (!layoutFinal.includes('grid-template-columns:minmax(0,1fr)')) throw new Error('calc grid minmax overflow guard missing'); n++;
console.log(`Phase 19 final tests passed. Total assertions: ${n}`);

// Holiday Sale Mode regressions
import { holidaySaleCalc } from '../src/lib/calc.mjs';
const hx = holidaySaleCalc({originalPrice:80,discountPct:25,cost:35,feePct:13.6,fixedFee:0.40,baselineUnits:100});
eq(hx.salePrice,60,'holiday christmas sale price'); eq(hx.profitBefore,33.72,'holiday profit before');
eq(hx.profitAfter,16.44,'holiday profit after'); eq(hx.breakEvenPrice,40.98,'holiday break-even price ceil cent never loss'); eq(hx.minProfitablePrice,40.98,'holiday min profitable price'); eq(hx.maxBreakEvenDiscountPct,48.78,'holiday max break-even discount');
eq(hx.maxProfitableDiscountPct,48.77,'holiday max strictly profitable discount floored');
eq(hx.theoreticalMultiplier,2.05,'holiday theoretical multiplier'); eq(hx.requiredUnitsWhole,206,'holiday whole units ceil');
eq(hx.additionalUnitsWhole,106,'holiday additional whole units');
const hc = holidaySaleCalc({originalPrice:80,discountPct:50,secondDiscountPct:10,cost:35,feePct:13.6,fixedFee:0.40,baselineUnits:100});
eq(hc.salePrice,36,'clearance sale price'); eq(hc.profitAfter,-4.3,'clearance loss per unit');
eq(hc.requiredUnitsWhole,Infinity,'clearance volume impossible when loss-making');
console.log(`Holiday Sale Mode tests passed. Total assertions: ${n}`);

// Final corrections: rounding consistency + edge cases
const hd=holidaySaleCalc({originalPrice:80,discountPct:25,secondDiscountPct:10,cost:35,feePct:13.6,fixedFee:0.40,baselineUnits:100});
eq(hd.theoreticalIncreasePct,199.57,'holiday increase from unrounded profits matches standard');
eq(hd.theoreticalIncreasePct,dv2.volumeIncreasePct,'both modes same increase pct');
eq(hd.requiredUnitsWhole,300,'holiday whole units 300'); eq(hd.additionalUnitsWhole,200,'holiday additional 200');
// recommended min price never loses (unrounded-fee and cent-rounded-fee models)
for(const [c,f,fx] of [[35,13.6,0.4],[10,2.9,0.3],[0,0,0],[99.99,6.5,0.25]]){
  const h=holidaySaleCalc({originalPrice:200,discountPct:10,cost:c,feePct:f,fixedFee:fx});
  const profit=h.breakEvenPrice-(h.breakEvenPrice*f/100+fx)-c; if(profit<-1e-9) throw new Error('break-even price loses money'); n++;
  const feeRounded=Math.round((h.minProfitablePrice*f/100+fx)*100)/100;
  if(h.minProfitablePrice-feeRounded-c<=0 && c+f+fx>0) throw new Error('min profitable not strictly profitable'); n++;
}
eq(holidaySaleCalc({originalPrice:100,discountPct:50,cost:50}).profitAfter,0,'zero profit after');
eq(holidaySaleCalc({originalPrice:100,discountPct:50,cost:50}).requiredUnitsWhole,Infinity,'zero profit volume impossible');
eq(holidaySaleCalc({originalPrice:100,discountPct:100,cost:50,feePct:13.6,fixedFee:0.4}).salePrice,0,'100% discount sale zero');
eq(holidaySaleCalc({originalPrice:100,discountPct:100,cost:50}).profitAfter,-50,'100% discount loss = cost');
eq(holidaySaleCalc({originalPrice:80,discountPct:25,secondDiscountPct:10,cost:35,feePct:13.6,fixedFee:0.4}).salePrice,54,'stacked discounts');
eq(holidaySaleCalc({originalPrice:80,discountPct:10,cost:35,feePct:100}).breakEvenPrice,Infinity,'impossible break-even fee 100%');
eq(holidaySaleCalc({originalPrice:30,discountPct:10,cost:35,feePct:13.6,fixedFee:0.4}).maxBreakEvenDiscountPct<0,true,'already below break-even negative max');
console.log(`Holiday final corrections tests passed. Total assertions: ${n}`);
