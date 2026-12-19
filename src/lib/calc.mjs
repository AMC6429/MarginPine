// Shared pure calculation engines. All money in dollars, pct as percent (13.6 = 13.6%).
export const ceil2 = n => !isFinite(n)?n:Math.ceil((n-1e-9)*100)/100; // minimum required ROAS rounds UP
export const money = n => { if(!isFinite(n)) return n; const s=n<0?-1:1; return s*Math.round((Math.abs(n)+Number.EPSILON)*100)/100; };

export function ebayFees({ total, pct, cap, pctAbove, perOrder, perOrderSmall, smallThreshold, insertion = 0, promotedPct = 0 }) {
  const base = Math.min(total, cap) * pct / 100 + Math.max(0, total - cap) * pctAbove / 100;
  const orderFee = total <= smallThreshold ? perOrderSmall : perOrder;
  const promoted = total * promotedPct / 100;
  const totalFees = base + orderFee + insertion + promoted;
  return { finalValueFee: money(base), orderFee, insertion: money(insertion), promoted: money(promoted), totalFees: money(totalFees) };
}
// Insertion fees are listing-based: paid listings/renewals in the month x fee per listing.
// Never multiplied by completed orders.
export const insertionMonthlyCost = ({ paidListings = 0, feePerListing = 0 }) => money(Math.max(0, paidListings) * Math.max(0, feePerListing));
export function ebayProfit({ price, shippingCharged = 0, tax = 0, itemCost = 0, shippingCost = 0, ...feeOpts }) {
  const total = price + shippingCharged + tax;
  const fees = ebayFees({ total, ...feeOpts });
  const net = price + shippingCharged - fees.totalFees - itemCost - shippingCost;
  return { total: money(total), ...fees, netProfit: money(net), marginPct: price > 0 ? money(net / price * 100) : 0 };
}
export function etsyFees({ price, shippingCharged = 0, listing = 0.20, transactionPct = 6.5, processingPct = 3, processingFixed = 0.25, offsiteAdsPct = 0 }) {
  const orderTotal = price + shippingCharged;
  const transaction = orderTotal * transactionPct / 100;
  const processing = orderTotal * processingPct / 100 + processingFixed;
  const offsite = Math.min(100, orderTotal * offsiteAdsPct / 100); // Etsy caps Offsite Ads fee at $100/order
  const totalFees = listing + transaction + processing + offsite;
  return { orderTotal: money(orderTotal), listing: money(listing), transaction: money(transaction), processing: money(processing), offsite: money(offsite), totalFees: money(totalFees) };
}
export function paymentFee({ amount, pct, fixed }) {
  const fee = amount * pct / 100 + fixed;
  return { fee: money(fee), net: money(amount - fee) };
}
export function reverseFee({ targetNet, pct, fixed }) {
  if (pct >= 100) return { charge: Infinity, fee: Infinity };
  const charge = (targetNet + fixed) / (1 - pct / 100);
  return { charge: money(charge), fee: money(charge - targetNet) };
}
export function markupCalc({ cost, markupPct, feePct = 0 }) {
  const price = cost * (1 + markupPct / 100);
  const profit = price - cost;
  const marginPct = price > 0 ? profit / price * 100 : 0;
  const fee = price * feePct / 100;
  const netProfit = profit - fee;
  const requiredMarkupForNetMargin = null; // see requiredPriceForMargin
  return { price: money(price), profit: money(profit), marginPct: money(marginPct), fee: money(fee), netProfit: money(netProfit), netMarginPct: price > 0 ? money(netProfit / price * 100) : 0 };
}
export const markupToMargin = m => money(m / (100 + m) * 100);
export const marginToMarkup = g => g >= 100 ? Infinity : money(g / (100 - g) * 100);
export function marginCalc({ price, cost, feePct = 0, targetMarginPct = null }) {
  const profit = price - cost;
  const marginPct = price > 0 ? profit / price * 100 : 0;
  const markupPct = cost > 0 ? profit / cost * 100 : 0;
  const fee = price * feePct / 100;
  const netProfit = profit - fee;
  const out = { profit: money(profit), marginPct: money(marginPct), markupPct: money(markupPct), fee: money(fee), netProfit: money(netProfit), netMarginPct: price > 0 ? money(netProfit / price * 100) : 0 };
  if (targetMarginPct !== null) out.priceForTarget = requiredPriceForMargin({ cost, targetMarginPct, feePct });
  return out;
}
export function requiredPriceForMargin({ cost, targetMarginPct, feePct = 0 }) {
  const denom = 1 - targetMarginPct / 100 - feePct / 100;
  return denom <= 0 ? Infinity : money(cost / denom);
}
export function breakEven({ fixedCosts, price, variableCost, targetProfit = 0, expectedUnits = null }) {
  const contribution = price - variableCost;
  if (contribution <= 0) return { contribution: money(contribution), units: Infinity, revenue: Infinity, unitsForTarget: Infinity, marginOfSafetyPct: null };
  const units = fixedCosts / contribution;
  const out = { contribution: money(contribution), contributionMarginPct: price > 0 ? money(contribution / price * 100) : 0,
    units: Math.ceil(units), exactUnits: money(units), revenue: money(Math.ceil(units) * price),
    unitsForTarget: Math.ceil((fixedCosts + targetProfit) / contribution), marginOfSafetyPct: null };
  if (expectedUnits) out.marginOfSafetyPct = money((expectedUnits - units) / expectedUnits * 100);
  return out;
}

// --- Phase 19 engines ---
// Discount: successive discounts multiply, they do not add.
// Seller profit: fees = price*feePct% + fixedFee (fixed only on a positive price).
export function discountCalc({ originalPrice, discountPct, secondDiscountPct = 0, cost = 0, feePct = 0, fixedFee = 0 }) {
  const d1 = Math.min(100, Math.max(0, discountPct));
  const d2 = Math.min(100, Math.max(0, secondDiscountPct));
  const afterFirst = originalPrice * (1 - d1 / 100);
  const salePrice = afterFirst * (1 - d2 / 100);
  const savings = originalPrice - salePrice;
  const feeOn = p => p > 0 ? p * feePct / 100 + fixedFee : 0;
  const profitBefore = originalPrice - feeOn(originalPrice) - cost;
  const profitAfter = salePrice - feeOn(salePrice) - cost;
  const multiplier = profitAfter > 0 && profitBefore > 0 ? profitBefore / profitAfter : Infinity;
  return {
    afterFirst: money(afterFirst), salePrice: money(salePrice), savings: money(savings),
    effectivePct: originalPrice > 0 ? money(savings / originalPrice * 100) : 0,
    feesAfter: money(feeOn(salePrice)),
    profitBefore: money(profitBefore), profitAfter: money(profitAfter),
    marginAfterPct: salePrice > 0 ? money(profitAfter / salePrice * 100) : 0,
    // Multiplier and % increase both derive from the same unrounded ratio;
    // the required multiplier rounds UP (never understates volume needed)
    // and whole-unit sales round up too.
    volumeMultiplier: isFinite(multiplier) ? ceil2(multiplier) : Infinity,
    unitsPer100: isFinite(multiplier) ? Math.ceil(multiplier * 100 - 1e-9) : Infinity,
    volumeIncreasePct: isFinite(multiplier) ? money((multiplier-1)*100) : Infinity,
  };
}
// Percent off between two prices: how far the sale price sits below the original.
export function percentOffBetween({ originalPrice, salePrice }) {
  return originalPrice > 0 ? money((1 - salePrice / originalPrice) * 100) : 0;
}
export function originalPriceFromSale({ salePrice, discountPct, secondDiscountPct = 0 }) {
  const keep = (1 - Math.min(100, Math.max(0, discountPct)) / 100) * (1 - Math.min(100, Math.max(0, secondDiscountPct)) / 100);
  return keep <= 0 ? Infinity : money(salePrice / keep);
}
// Square monthly: percentage on volume + fixed fee per transaction + plan subscription.
export function squareMonthly({ monthlyVolume, avgTicket, pct, fixed, planMonthly = 0 }) {
  const transactions = avgTicket > 0 ? monthlyVolume / avgTicket : 0;
  const processing = monthlyVolume * pct / 100 + transactions * fixed;
  const total = processing + planMonthly;
  return { transactions: money(transactions), processing: money(processing), planMonthly: money(planMonthly),
    totalFees: money(total), net: money(monthlyVolume - total),
    effectivePct: monthlyVolume > 0 ? money(total / monthlyVolume * 100) : 0 };
}
// Break-even ROAS. Contribution before ads per order:
// kept revenue price*(1-returnRate) - product - shipping - fees on kept revenue
// - fixed fee - expected return cost. Max CPA = contribution.
// Break-even ROAS = price / contribution (gross revenue convention).
export function roasCalc({ price, productCost = 0, shippingCost = 0, feePct = 0, fixedFee = 0,
  returnRatePct = 0, returnCost = 0, targetProfitPerOrder = 0, adSpendPerOrder = 0 }) {
  const r = Math.min(100, Math.max(0, returnRatePct)) / 100;
  const keptRevenue = price * (1 - r);
  const fees = keptRevenue * feePct / 100 + (price > 0 ? fixedFee : 0);
  const contribution = keptRevenue - productCost - shippingCost - fees - r * returnCost;
  const beRoas = contribution > 0 ? price / contribution : Infinity;
  const targetDenom = contribution - targetProfitPerOrder;
  const targetRoas = targetDenom > 0 ? price / targetDenom : Infinity;
  return {
    keptRevenue: money(keptRevenue), returnRevenueLoss: money(price*r), expectedReturnCost: money(r*returnCost), productCost: money(productCost), shippingCost: money(shippingCost), fees: money(fees), contribution: money(contribution),
    contributionMarginPct: price > 0 ? money(contribution / price * 100) : 0,
    breakEvenRoas: isFinite(beRoas) ? ceil2(beRoas) : Infinity,
    breakEvenRoasPct: isFinite(beRoas) ? ceil2(beRoas) * 100 : Infinity,
    targetRoas: isFinite(targetRoas) ? ceil2(targetRoas) : Infinity,
    maxCpa: money(contribution),
    actualRoas: adSpendPerOrder > 0 ? money(price / adSpendPerOrder) : null,
    profitAfterAds: money(contribution - adSpendPerOrder),
  };
}

// Holiday Sale Mode. Volume ratio derives from UNROUNDED profits, same policy
// as discountCalc (rounded $11.26 gave +199.5%; unrounded $11.256 gives +199.6%).
// Break-even price rounds UP to the cent so the recommended minimum never
// loses money; strictly-profitable price is the first cent above exact break-even.
export function holidaySaleCalc({ originalPrice, discountPct, secondDiscountPct = 0, cost = 0, feePct = 0, fixedFee = 0, baselineUnits = 100 }) {
  const r = discountCalc({ originalPrice, discountPct, secondDiscountPct, cost, feePct, fixedFee });
  const d1=Math.min(100,Math.max(0,discountPct))/100, d2=Math.min(100,Math.max(0,secondDiscountPct))/100;
  const saleRaw=originalPrice*(1-d1)*(1-d2);
  const feeOn=p=>p>0?p*feePct/100+fixedFee:0;
  const profitBeforeRaw=originalPrice-feeOn(originalPrice)-cost;
  const profitAfterRaw=saleRaw-feeOn(saleRaw)-cost;
  const denom = 1 - feePct / 100;
  const breakEvenExact = denom > 0 ? (cost + fixedFee) / denom : Infinity;
  const breakEvenPrice = isFinite(breakEvenExact) ? Math.ceil(breakEvenExact*100-1e-9)/100 : Infinity;
  let minProfitablePrice = isFinite(breakEvenExact) ? (Math.floor(breakEvenExact*100+1e-9)+1)/100 : Infinity;
  // Also strictly profitable if the platform rounds the fee itself to the cent.
  while(isFinite(minProfitablePrice) && minProfitablePrice-Math.round((minProfitablePrice*feePct/100+fixedFee)*100)/100-cost<=0) minProfitablePrice=Math.round((minProfitablePrice+0.01)*100)/100;
  const pctOff = price => originalPrice>0&&isFinite(price)?(1-price/originalPrice)*100:-Infinity;
  const maxBreakEvenDiscountPct = pctOff(breakEvenExact);
  const maxProfitableRaw = pctOff(minProfitablePrice);
  const maxProfitableDiscountPct = isFinite(maxProfitableRaw)?Math.floor(maxProfitableRaw*100+1e-9)/100:maxProfitableRaw;
  const mult = profitAfterRaw > 0 && profitBeforeRaw > 0 ? profitBeforeRaw / profitAfterRaw : Infinity;
  const base = Math.max(0, baselineUnits);
  const requiredUnitsExact = isFinite(mult) ? base * mult : Infinity;
  const requiredUnitsWhole = isFinite(requiredUnitsExact) ? Math.ceil(requiredUnitsExact - 1e-9) : Infinity;
  return { ...r, breakEvenPrice, minProfitablePrice,
    maxBreakEvenDiscountPct: isFinite(maxBreakEvenDiscountPct)?money(maxBreakEvenDiscountPct):maxBreakEvenDiscountPct,
    maxProfitableDiscountPct,
    theoreticalMultiplier: isFinite(mult) ? money(mult) : Infinity,
    theoreticalIncreasePct: isFinite(mult) ? money((mult - 1) * 100) : Infinity,
    baselineUnits: base, requiredUnitsExact: isFinite(requiredUnitsExact) ? money(requiredUnitsExact) : Infinity,
    requiredUnitsWhole, additionalUnitsWhole: isFinite(requiredUnitsWhole) ? Math.max(0, requiredUnitsWhole - base) : Infinity };
}
