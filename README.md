# MarginPine

Free fee, margin and profit calculators for e-commerce sellers and small online businesses — built for [marginpine.com](https://marginpine.com).

## Calculators

- **eBay Fee & Profit Calculator** — final value fees by category, store vs no-store, promoted listings, monthly shop model
- **Etsy Fee & Profit Calculator** — listing, transaction and processing fees, Offsite Ads, monthly model
- **PayPal Fee Calculator** — forward and reverse (gross-up) modes, Stripe comparison
- **Markup Calculator** — price from cost, markup-to-margin conversion, fee-aware net
- **Profit Margin Calculator** — fee-aware net margin and price needed for a target margin
- **Break-even Calculator** — units, revenue, target profit and margin of safety

## Tech

Astro (static output), vanilla client-side JavaScript, no backend. Calculations run entirely in the visitor's browser.

```bash
npm install
npm run dev
npm test
npm run build
```

## Fee data

Platform fee tables live in `src/lib/fees.mjs` with official source URLs and the date last checked. Every rate is an editable input on the calculator pages, because platform fees change and vary by category, store tier and country. Calculation engines are pure functions in `src/lib/calc.mjs`, covered by `tests/calc.test.mjs`.

## Disclaimer

MarginPine is independent and not affiliated with eBay, Etsy, PayPal or Stripe. Results are planning estimates, not financial advice. Always confirm current fees on the official platform pages linked from each calculator.
