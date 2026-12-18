// Shared pure calculation engines. All money in dollars, pct as percent (13.6 = 13.6%).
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
