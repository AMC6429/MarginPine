import fs from 'fs'; import assert from 'assert';
const base=fs.readFileSync(new URL('../src/layouts/BaseLayout.astro',import.meta.url),'utf8');
let n=0; const t=(c,m)=>{assert.ok(c,m);n++};
// typography
t(base.includes("'Clash Display'")&&base.includes('h1,h2{font-family:'),'Clash headings');
t(base.includes("color:#374151"),'body color');
t(base.includes('letter-spacing:0'),'heading spacing');
t(base.includes('https://api.fontshare.com/v2/css?f[]=clash-display@600&f[]=general-sans@400,500,600&display=swap'),'fontshare api swap');
t(!fs.existsSync(new URL('../public/fonts/fontshare',import.meta.url)),'no restricted woff2 in repo');
t(base.includes('rel="preconnect" href="https://cdn.fontshare.com"'),'preconnect cdn');
// banner obstruction
t(base.includes('body:has(.consent:not([hidden])){padding-bottom:170px}'),'desktop banner padding');
t(base.includes('padding-bottom:260px'),'mobile sticky+banner padding');
t(base.includes('input,select{scroll-margin-bottom:190px}'),'input scroll margin');
// preview card refinement
t(base.includes('grid-template-columns:.92fr 1.08fr'),'preview wider');
t(base.includes('.preview{padding:28px}'),'preview padding 28');
t(base.includes('.preview-head h2{font-size:20px}'),'preview heading 20');
t(base.includes('.preview-inputs input{font-size:18px'),'input 18');
t(base.includes('.pk b{font-size:27px}')&&base.includes('.pk.main b{font-size:28px}'),'result numbers');
t(base.includes('.seg-bar{height:16px}'),'bar 16');
t(!/\.preview\{[^}]*transform/.test(base),'no transform scaling');
t(base.includes('--consent-reserve'),'dynamic reserve var');
t(base.includes('scroll-padding-bottom:calc(var(--consent-reserve)'),'scroll padding reserve');
t(base.includes('a,button,input,select,textarea,[tabindex]{scroll-margin-bottom:calc(var(--consent-reserve)'),'interactive scroll margin');
t(base.includes('ResizeObserver(reserveSpace)'),'reserve observer');
t(base.includes('body{padding-bottom:var(--consent-reserve)}'),'body reserve padding');
// Option B pine header
t(base.includes('header.site{background:#0B3D2E;border-bottom:2px solid #C08A2D}'),'pine header gold border');
t(base.includes('header.site .brand{color:#FFFFFF}'),'white wordmark');
t(base.includes('nav.tools>a,.nav-btn{color:#FFFFFF}'),'white nav');
t(base.includes('box-shadow:inset 0 -3px 0 #C08A2D'),'gold active indicator');
t(base.includes('.nav-menu a{color:#FFFFFF}'),'mobile menu white links');
// preserved
t(base.includes('ca-pub-8111497606214534'),'adsense meta');
t(base.includes('G-NJQRRXJR88'),'ga4 id');
// dropdown clipping fix: name in select, full rate underneath, wide fields
const ebay=fs.readFileSync(new URL('../src/pages/ebay-fee-calculator.astro',import.meta.url),'utf8');
const paypal=fs.readFileSync(new URL('../src/pages/paypal-fee-calculator.astro',import.meta.url),'utf8');
const square=fs.readFileSync(new URL('../src/pages/square-fee-calculator.astro',import.meta.url),'utf8');
const etsy=fs.readFileSync(new URL('../src/pages/etsy-fee-calculator.astro',import.meta.url),'utf8');
t(ebay.includes('class="wide"><label for="category"')&&ebay.includes('id="feeHint"')&&!ebay.includes('storeHint'),'ebay category wide + single combined fee helper');
t(ebay.includes('Manual override active')&&ebay.includes("r.category.label + ' · ' + who"),'fee hint syncs category/store/override');
t(ebay.includes("r.pct + '% up to $'")&&ebay.includes("% + $0.40/order"),'ebay helper shows full rate');
t(base.includes('grid-template-rows:subgrid'),'paired inputs align via subgrid');
t(base.includes("document.activeElement.matches('input,select,textarea'))return"),'sticky bar stays hidden while input focused');
t(!ebay.includes('editable — manual override</span></label>'),'override hint below input');
t(paypal.includes('id="rateHint"')&&paypal.includes('{r.label}</option>'),'paypal label-only + rate helper');
t(square.includes('class="wide"><label for="plan"')&&square.includes('class="wide"><label for="method"'),'square selects wide');
t(etsy.includes('class="wide"><label for="offsite"'),'etsy offsite wide');
t(base.includes('select{padding-right:38px'),'select arrow space');
console.log(`Phase23C regressions passed. Assertions: ${n}`);
