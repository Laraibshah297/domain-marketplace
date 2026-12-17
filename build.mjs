// Static site generator: node build.mjs [--preview]
// --preview writes links that end in index.html, for hosts without directory indexes.
import { mkdirSync, writeFileSync, cpSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, hosting } from './src/data/site.mjs';
import { domains, categories, slugOf } from './src/data/domains.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, 'dist');
const PREVIEW = process.argv.includes('--preview');
const TODAY = new Date().toISOString().slice(0, 10);
const VERSION = Date.now().toString(36);

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(ROOT, 'src/assets'), join(OUT, 'assets'), { recursive: true });
if (existsSync(join(ROOT, 'src/og'))) cpSync(join(ROOT, 'src/og'), join(OUT, 'og'), { recursive: true });

/* ---------- helpers ---------- */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const abs = (p) => site.url.replace(/\/$/, '') + '/' + p;
const split = (name) => { const i = name.indexOf('.'); return [name.slice(0, i), name.slice(i)]; };
const nameHtml = (name) => { const [b, t] = split(name); return `${esc(b)}<span class="tld">${esc(t)}</span>`; };
const tldOf = (name) => split(name)[1].slice(1).toLowerCase();
const clip = (s, n = 158) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)) + '…');

const usd = (n) => '$' + n.toLocaleString('en-US');
const estText = (d) => `${usd(d.est[0])} to ${usd(d.est[1])}`;
const ageText = (d) => { if (!d.registered) return ''; const y = (Date.parse(TODAY) - Date.parse(d.registered)) / 3.15576e10; return y < 1 ? 'Less than a year' : `${Math.floor(y)} year${Math.floor(y) > 1 ? 's' : ''}`; };
const fmtDate = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const D = domains.map((d) => ({ ...d, slug: slugOf(d.name), tld: tldOf(d.name), len: split(d.name)[0].length }));
const bySlug = Object.fromEntries(D.map((d) => [d.slug, d]));
const tldCounts = D.reduce((a, d) => ((a[d.tld] = (a[d.tld] || 0) + 1), a), {});
const catCounts = D.reduce((a, d) => ((a[d.cat] = (a[d.cat] || 0) + 1), a), {});

const general = [
  { q: 'How do I buy a domain from this portfolio?', a: 'Choose a name and press Make an offer. Send your price, currency and contact details. The owner replies by email to accept, counter or ask a question. Once a price is agreed, payment and transfer follow the steps on the How it works page.' },
  { q: 'Are the prices fixed?', a: 'No. Every name is open to offers. Serious offers get a reply, and the owner may send a counteroffer.' },
  { q: 'How is my payment protected?', a: 'For larger deals you can pay through Escrow.com, which holds the money until the domain is in your account. For smaller deals the buyer and seller can agree on a direct method such as a bank transfer.' },
  { q: 'How are .pk and .com.pk domains transferred?', a: 'Pakistani domains are managed by PKNIC. After payment, the ownership change is filed with PKNIC so the domain is registered in your name. The owner guides you through each step.' },
  { q: 'How are .com domains transferred?', a: 'A .com is moved to the registrar account of your choice with an authorisation code, or pushed directly if you use the same registrar. You control it from that moment.' },
  { q: 'Do you also sell hosting?', a: 'Yes. Hosting plans start at $0.99 for the first month. You can add a plan to a domain offer, or order hosting on its own from the Hosting page.' },
  { q: 'Can I pay in Pakistani rupees?', a: 'Yes. You can make an offer in PKR, USD, EUR, GBP, AED or SAR.' },
  { q: 'How are the estimated values calculated?', a: 'Each range is our own estimate, based on length, extension, whether the name is a dictionary word or a brandable, its age and the size of the market it fits. It is a guide for buyers, not a certified appraisal or a list price, and offers below or above the range are welcome.' },
  { q: 'Can I buy several domains together?', a: 'Yes. Name every domain you want in the message field of the offer form, and the owner can price them as one bundle.' },
];
const domainFaq = (d) => [
  ...d.faq,
  { q: `How much does ${d.name} cost?`, a: `${d.name} is sold by offer, with no fixed list price. Send your best offer in any of the listed currencies and you will get a reply by email.` },
  { q: `How long does it take to get ${d.name}?`, a: d.tld === 'com'
      ? `Once payment is confirmed, ${d.name} is pushed or transferred to your registrar account. Registrar transfers usually complete within a few days.`
      : `Once payment is confirmed, the ownership change for ${d.name} is filed with PKNIC, the registry for Pakistani domains. Timing depends on PKNIC processing.` },
];

const L = (rel, p = '') => rel + p + (PREVIEW ? (p === '' || p.endsWith('/') ? 'index.html' : '') : p === '' ? './' : '');

/* ---------- partials ---------- */
const icons = {
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};
const btn = (label, { cls = '', attrs = '', href, arrow = true, sr = '' } = {}) => {
  const inner = `<span class="roll"><span>${label}${sr ? `<span class="sr"> ${sr}</span>` : ''}</span><span aria-hidden="true">${label}</span></span>${arrow ? '<span class="arr" aria-hidden="true">→</span>' : ''}`;
  return href ? `<a class="btn ${cls}" href="${href}" ${attrs}>${inner}</a>` : `<button type="button" class="btn ${cls}" ${attrs}>${inner}</button>`;
};
const offerBtn = (name, label = 'Make offer', cls = '') => btn(label, { cls, attrs: `data-offer="${esc(name)}" aria-haspopup="dialog"`, sr: label.includes(name) ? '' : `on ${esc(name)}` });

const header = (rel, current) => `
<a class="skip" href="#main">Skip to content</a>
<header class="hdr">
  <div class="wrap">
    <a class="brand" href="${L(rel)}"><span class="brand-mark" aria-hidden="true">${esc(site.mark)}</span><span>${esc(site.name)} <small>Premium domains</small></span></a>
    <nav class="nav" aria-label="Main">
      <a class="link" href="${L(rel)}#portfolio">Portfolio</a>
      <a class="link" href="${L(rel, 'hosting/')}"${current === 'hosting' ? ' aria-current="page"' : ''}>Hosting</a>
      <a class="link" href="${L(rel, 'how-it-works/')}"${current === 'how' ? ' aria-current="page"' : ''}>How it works</a>
      <a class="link" href="${L(rel, 'faq/')}"${current === 'faq' ? ' aria-current="page"' : ''}>FAQ</a>
      ${btn('Make an offer', { cls: 'small', attrs: 'data-offer="" aria-haspopup="dialog"', arrow: false })}
    </nav>
  </div>
</header>`;

const footer = (rel) => `
<footer class="ftr">
  <div class="wrap">
    <div class="ftr-top">
      <div class="ftr-about">
        <p>${D.length} premium .pk, .com.pk and .com domain names, sold directly by the owner. No broker, no commission, every name open to offers.</p>
        ${btn('Make an offer', { cls: 'on-field', attrs: 'data-offer="" aria-haspopup="dialog"' })}
      </div>
      <nav class="ftr-cols" aria-label="Footer">
        <div><h2>Categories</h2><ul>${catKeys.map((c) => `<li><a href="${L(rel, `category/${c}/`)}">${esc(categories[c].label)}<span>${catCounts[c]}</span></a></li>`).join('')}</ul></div>
        <div><h2>Popular names</h2><ul>${['Lend.pk', 'No1.com.pk', 'T20.com.pk', 'Ghost.pk', 'Claim.pk', 'FreelanceFront.com'].map((n) => `<li><a href="${L(rel, `domains/${slugOf(n)}/`)}">${esc(n)}</a></li>`).join('')}</ul></div>
        <div><h2>Buying</h2><ul>
          <li><a href="${L(rel)}#portfolio">All domains</a></li>
          <li><a href="${L(rel, 'how-it-works/')}">How it works</a></li>
          <li><a href="${L(rel, 'hosting/')}">Web hosting</a></li>
          <li><a href="${L(rel, 'faq/')}">FAQ</a></li>
          <li><a href="#offer" data-offer="">Make an offer</a></li>
        </ul></div>
        <div><h2>Contact</h2><ul>
          <li><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></li>
          ${site.whatsapp ? `<li><a href="https://wa.me/${esc(site.whatsapp)}" rel="noopener">WhatsApp</a></li>` : ''}
          <li><span class="ftr-plain">Based in ${esc(site.location)}, selling worldwide</span></li>
        </ul></div>
      </nav>
    </div>
    <div class="ftr-word" aria-hidden="true" data-word="${esc(site.name)}"></div>
    <div class="ftr-bottom">
      <p>© ${new Date().getFullYear()} ${esc(site.name)}. Estimated values are guides, not appraisals. Names that refer to people or works are not affiliated with them.</p>
      <ul><li><a href="${rel}sitemap.xml">Sitemap</a></li><li><a href="${rel}llms.txt">llms.txt</a></li><li><a href="${rel}domains.json">Data feed</a></li></ul>
    </div>
  </div>
</footer>`;

const dialog = (preset = '') => `
<dialog class="offer" id="offer" aria-labelledby="offer-title">
  <div class="offer-head">
    <div><h2 id="offer-title" data-offer-title>Make an offer</h2><p>No fixed prices. Send your number and you will get a reply by email.</p></div>
    <button type="button" class="x" data-close aria-label="Close">${icons.x}</button>
  </div>
  <form novalidate>
    <fieldset class="fld full need"><legend>What do you need?</legend>
      <div class="seg">
        <label><input type="radio" name="need" value="Domain only" checked><span>Domain</span></label>
        <label><input type="radio" name="need" value="Domain + hosting"><span>Domain + hosting</span></label>
        <label><input type="radio" name="need" value="Hosting only"><span>Hosting only</span></label>
      </div>
    </fieldset>
    <div class="fld full" data-plan-field hidden><label for="f-plan">Hosting plan</label>
      <select id="f-plan" name="plan">${hosting.plans.map((p) => `<option value="${esc(p.name)}"${p.popular ? ' selected' : ''}>${esc(p.name)}: ${money(p.intro)}, then ${money(p.renew)}/mo</option>`).join('')}</select></div>
    <div class="fld full" data-domain-field><label for="f-domain">Domain <span class="req" aria-hidden="true">*</span></label>
      <select id="f-domain" name="domain" required data-default="${esc(preset)}">
        ${D.map((d) => `<option${d.name === preset ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}
      </select></div>
    <div class="fld"><label for="f-name">Your name <span class="req" aria-hidden="true">*</span></label><input id="f-name" name="name" autocomplete="name" required aria-required="true"></div>
    <div class="fld"><label for="f-email">Email address <span class="req" aria-hidden="true">*</span></label><input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com" required aria-required="true"></div>
    <div class="fld full" data-amount-field><label for="f-amount"><span data-amount-label>Your offer for the domain</span> <span class="req" aria-hidden="true">*</span></label>
      <div class="amount">
        <select name="currency" aria-label="Currency">${site.currencies.map((c) => `<option>${c}</option>`).join('')}</select>
        <input id="f-amount" name="amount" type="number" inputmode="decimal" min="1" step="any" placeholder="Amount" required>
      </div></div>
    <div class="fld full"><label for="f-phone">Phone or WhatsApp <span class="opt">(optional)</span></label><input id="f-phone" name="phone" type="tel" autocomplete="tel"></div>
    <div class="fld full"><label for="f-msg">Message <span class="opt">(optional)</span></label><textarea id="f-msg" name="message" placeholder="What you plan to build, your timeline, or other names you want in a bundle"></textarea></div>
    <div class="hp" aria-hidden="true"><label>Leave empty<input name="company_site" tabindex="-1" autocomplete="off"></label></div>
    <p class="form-note"><span class="req">*</span> Required. Your details are used only to reply to this offer. An offer is not binding until both sides agree.</p>
    <p class="status" role="status" aria-live="polite"></p>
    <div class="form-actions">${btn('Send offer', { cls: 'accent', attrs: 'type="submit"' }).replace('type="button" ', '')}</div>
  </form>
  <div class="done" tabindex="-1">
    <h3>Offer ready.</h3>
    <p>Your request for <strong data-done-domain></strong> is on its way. If your email app opened, press send there to finish.</p>
    ${btn('Close', { cls: 'ghost', attrs: 'data-close', arrow: false })}
  </div>
</dialog>`;

const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;
const org = { '@type': 'Organization', '@id': abs('#org'), name: site.name, url: abs(''), email: site.email, logo: abs('assets/icon-512.png') };

const page = ({ rel, path, title, desc, og, body, schema = [], current = '', preset = '', dock = '' }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
${PREVIEW && path === '' ? '<meta name="claude:search" content="A storefront website for selling a portfolio of 23 domain names on .pk, .com.pk and .com. Visitors browse a filterable list of names, open a page per domain and send an offer through a pop-up form. Light grey pages with huge black and green type, like a browser address bar.">\n' : ''}<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${abs(path)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta name="theme-color" content="#EFEFEC">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${abs(og)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${rel}assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${rel}assets/icon-512.png">
<link rel="manifest" href="${rel}manifest.webmanifest">
<link rel="alternate" type="text/plain" title="LLM summary" href="${rel}llms.txt">
<link rel="preload" href="${rel}assets/fonts/grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${rel}assets/styles.css?v=${VERSION}">
${schema.map(ld).join('\n')}
</head>
<body${dock ? ' class="has-dock"' : ''}>
${header(rel, current)}
<main id="main">
${body}
</main>
${footer(rel)}
${dock}
${dialog(preset)}
<script>window.SITE=${JSON.stringify({ endpoint: site.form.endpoint, accessKey: site.form.accessKey, email: site.email })}</script>
<script src="${rel}assets/app.js?v=${VERSION}" defer></script>
</body>
</html>`;

const faqBlock = (items) => `<div class="faq">${items.map((f) => `
  <details><summary>${esc(f.q)}<span class="pm" aria-hidden="true"></span></summary><div class="ans"><p>${esc(f.a)}</p></div></details>`).join('')}
</div>`;
const faqSchema = (items) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
const crumbSchema = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], item: abs(c[1]) })) });
const write = (p, html) => { const f = join(OUT, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };

const steps = `
<ol class="steps">
  <li><h3>Make an offer</h3><p>Pick a name, enter your price and currency, and send. It takes under a minute.</p></li>
  <li><h3>Agree the price</h3><p>The owner replies by email to accept, counter or answer your questions.</p></li>
  <li><h3>Pay safely</h3><p>Use Escrow.com for larger deals, or a direct method you both agree on.</p></li>
  <li><h3>Get the domain</h3><p>A .com moves to your registrar. A .pk or .com.pk is transferred to you through PKNIC.</p></li>
</ol>`;

/* ---------- home ---------- */
const tldLabel = { pk: '.pk', 'com.pk': '.com.pk', com: '.com' };
const rowHtml = (rel, d) => `
    <li class="row" data-tld="${d.tld}" data-cat="${d.cat}" data-search="${esc([d.name, categories[d.cat].label, d.kind, ...d.keywords, ...d.uses].join(' ').toLowerCase())}">
      <a class="row-name" href="${L(rel, `domains/${d.slug}/`)}"><span>${nameHtml(d.name)}</span></a>
      <p class="row-meta"><b>Est. ${estText(d)}</b>${esc(d.kind)}, ${d.len} characters${d.registered ? `, ${ageText(d).toLowerCase()} old` : ''}<span class="row-tag">${esc(d.tagline)}</span></p>
      ${offerBtn(d.name, 'Make offer', 'small ghost')}
    </li>`;
const catKeys = Object.keys(categories);
const money = (n) => '$' + n.toFixed(2);
const planCards = (rel, withOrder = true) => `<ul class="plans">${hosting.plans.map((p) => `
  <li class="plan${p.popular ? ' pop' : ''}">
    ${p.popular ? '<span class="plan-flag">Most popular</span>' : ''}
    <h3>${esc(p.name)}</h3>
    <p class="plan-for">${esc(p.best)}</p>
    <p class="plan-price"><b>${money(p.intro)}</b><span>first month</span></p>
    <p class="plan-renew">then ${money(p.renew)} a month</p>
    <ul class="plan-spec">
      <li><b>${p.sites}</b> ${p.sites > 1 ? 'websites' : 'website'}</li>
      <li><b>${p.storage}</b> NVMe SSD</li>
      <li><b>${p.bandwidth}</b> bandwidth</li>
      <li><b>${p.email}</b> email ${p.email > 1 ? 'accounts' : 'account'}</li>
      <li>${p.freeDomain ? '<b>Free</b> .com domain' : 'Free SSL and malware scan'}</li>
    </ul>
    <div class="plan-cta">
      ${withOrder ? btn('View Plan', { href: p.order, cls: p.popular ? 'accent' : '', attrs: 'rel="noopener" target="_blank"', sr: `${p.name} plan (opens ${hosting.provider})` }) : ''}
      ${btn('Ask with a domain', { cls: 'ghost', arrow: false, attrs: `data-offer="" data-plan="${p.id}" aria-haspopup="dialog"`, sr: `${p.name} plan` })}
    </div>
  </li>`).join('')}</ul>`;
const home = () => {
  const rel = '';
  const groups = catKeys.map((c) => `
  <section class="group" data-group="${c}" aria-labelledby="g-${c}">
    <div class="group-head"><h3 id="g-${c}"><a href="${L(rel, `category/${c}/`)}">${esc(categories[c].label)}</a></h3><p>${esc(categories[c].blurb)}</p><span class="group-n">${catCounts[c]} ${catCounts[c] > 1 ? 'names' : 'name'}</span></div>
    <ul class="index">${D.filter((d) => d.cat === c).map((d) => rowHtml(rel, d)).join('')}</ul>
  </section>`).join('');
  const chips = [
    ['all', 'All', D.length],
    ...['pk', 'com.pk', 'com'].map((t) => [t, tldLabel[t], tldCounts[t]]),
    ...catKeys.map((c) => [c, categories[c].label, catCounts[c]]),
  ].map(([k, l, n]) => `<button type="button" class="chip" data-filter="${k}" aria-pressed="${k === 'all'}">${esc(l)}<span class="n">${n}</span></button>`).join('');
  const order = ['Lend.pk', 'No1.com.pk', 'Ghost.pk', 'T20.com.pk', 'Intelligent.pk', 'Claim.pk', 'Song.com.pk', 'AnalyzeUrl.com', 'Horror.pk', 'Borrow.pk', 'Readers.pk', 'DnHow.com', 'JpgSize.com', 'EncryptMint.com', 'FreelanceFront.com', 'Purisrar.com', 'RevenueHarbor.com'];
  const names = order.map((n) => D.find((d) => d.name === n)).map((d) => ({ name: d.name, href: L(rel, `domains/${d.slug}/`) }));
  const body = `
<section class="hero wrap" aria-labelledby="h1">
  <div class="hero-top">
    <h1 id="h1">Premium .pk, .com.pk and .com domain names for sale.</h1>
    <p class="badge"><b>15 Years</b> of Success</p>
  </div>
  <p class="tagline"><span>Premium</span><span>Brandable</span><span>Liquid Domains</span></p>
  <a class="bar" data-bar data-names="${esc(JSON.stringify(names))}" href="${names[0].href}" aria-label="View ${esc(names[0].name)}">
    <span class="bar-lock">${icons.lock}</span>
    <span class="bar-name" aria-hidden="true">${nameHtml(names[0].name)}</span>
    <span class="bar-caret" aria-hidden="true"></span>
  </a>
  <div class="hero-foot">
    <p>Short words and brandable names for fintech, stories, web tools and sport. Every one is ready to transfer to you.</p>
    <div class="hero-cta">${btn('Browse the names', { href: '#portfolio', cls: 'ghost' })}${btn('Make an offer', { cls: 'accent', attrs: 'data-offer="" aria-haspopup="dialog"' })}</div>
  </div>
  <ul class="stats" aria-label="Portfolio at a glance">
    <li><b>${tldCounts.pk}</b><span>.PK</span></li>
    <li><b>${tldCounts['com.pk']}</b><span>.COM.PK</span></li>
    <li><b>${tldCounts.com}</b><span>.COM</span></li>
    <li><b>${D.filter((d) => d.len <= 5).length}</b><span title="Five letters or fewer">5L</span></li>
  </ul>
</section>

<section class="sec wrap" id="portfolio" aria-labelledby="pf">
  <div class="sec-head"><h2 id="pf">The portfolio, by category</h2><p>${catKeys.length} categories, ${D.length} names. Filter by extension or category, or search for what you plan to build. Each name shows our estimated value range.</p></div>
  <div class="filters" role="group" aria-label="Filter domains">${chips}
    <label class="search"><span class="sr">Search domains</span>${icons.search}<input id="q" type="search" placeholder="Search: loan, music, AI…" autocomplete="off"></label>
  </div>
  <p class="count" data-count aria-live="polite">${D.length} names shown</p>
  <div data-index>${groups}</div>
  <p class="empty" data-empty hidden>No name matches that search. Try a broader word, or <a href="#offer" data-offer="">ask the owner</a> directly.</p>
</section>

<section class="sec wrap hosting-band" id="hosting" aria-labelledby="hs">
  <div class="sec-head"><div><p class="kind"><i aria-hidden="true"></i>${esc(hosting.label)}</p><h2 id="hs">${esc(hosting.product)}</h2></div><p>Bought a name? Put it online the same day on a corporate VIP server in the USA. Fast NVMe hosting with free SSL and cPanel, from ${money(hosting.plans[0].intro)} for the first month. <a href="${L(rel, 'hosting/')}">Compare all plans</a>.</p></div>
  ${planCards(rel)}
</section>

<section class="sec wrap" aria-labelledby="why">
  <div class="split">
    <div class="sticky"><h2 class="h2" id="why" data-reveal>Why buy a name here</h2></div>
    <ul class="reasons">
      <li data-reveal><h3>Straight from the owner</h3><p>No marketplace in the middle and no broker commission added to your price. You talk to the person who holds the domain.</p></li>
      <li data-reveal><h3>Pakistan’s short names</h3><p>Single words like Lend, Ghost, Claim and Song on .pk are limited. Once one is taken, nobody else can register it.</p></li>
      <li data-reveal><h3>Global .com brands</h3><p>Brandables and exact-match names like AnalyzeUrl.com, FreelanceFront.com and RevenueHarbor.com for products that sell worldwide.</p></li>
      <li data-reveal><h3>Sets that work together</h3><p>Lend and Borrow, JpgSize and PicCleaner, Horror and Ghost: related names can be bought as one bundle.</p></li>
      <li data-reveal><h3>Your price, your currency</h3><p>Offer in rupees, dollars, euros, pounds, dirhams or riyals. Every serious offer gets a reply.</p></li>
    </ul>
  </div>
</section>

<section class="field sec" aria-labelledby="how">
  <div class="wrap">
    <div class="sec-head"><h2 id="how">From offer to ownership</h2><p>Four steps, handled with you by email. <a href="${L(rel, 'how-it-works/')}">Read the full process</a>.</p></div>
    ${steps}
  </div>
</section>

<section class="sec wrap" aria-labelledby="faqh">
  <div class="split">
    <div class="sticky"><h2 class="h2" id="faqh">Questions buyers ask</h2></div>
    ${faqBlock(general.slice(0, 5))}
  </div>
</section>

<section class="close wrap" aria-labelledby="cl">
  <h2 id="cl"><button type="button" data-offer="" aria-haspopup="dialog">Make an offer.</button></h2>
  <p>Name your price on any domain in the portfolio. If you want more than one, list them all in the message.</p>
</section>`;
  const schema = [
    { '@context': 'https://schema.org', '@graph': [
      org,
      { '@type': 'WebSite', '@id': abs('#site'), name: site.name, url: abs(''), description: site.description, publisher: { '@id': abs('#org') }, inLanguage: 'en' },
      { '@type': 'ItemList', name: 'Domain names for sale', numberOfItems: D.length, itemListElement: D.map((d, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`domains/${d.slug}/`), name: d.name })) },
    ] },
    faqSchema(general.slice(0, 5)),
  ];
  write('index.html', page({ rel, path: '', title: `Premium .pk and .com domains for sale | ${site.name}`, desc: site.description, og: 'og/home.png', body, schema }));
};

/* ---------- domain pages ---------- */
const domainPage = (d) => {
  const rel = '../../';
  const path = `domains/${d.slug}/`;
  const related = [...D.filter((x) => x.cat === d.cat && x !== d), ...D.filter((x) => x.tld === d.tld && x.cat !== d.cat && x !== d)].slice(0, 4);
  const faqs = domainFaq(d);
  const ext = '.' + d.tld;
  const body = `
<nav class="crumbs wrap" aria-label="Breadcrumb"><ol>
  <li><a href="${L(rel)}">Home</a></li><li><a href="${L(rel, `category/${d.cat}/`)}">${esc(categories[d.cat].label)}</a></li><li aria-current="page">${esc(d.name)}</li>
</ol></nav>
<section class="dhero wrap" aria-labelledby="h1">
  <p class="kind"><i aria-hidden="true"></i>For sale. Open to offers.</p>
  <h1 id="h1" style="--chars:${d.name.length}">${nameHtml(d.name)}</h1>
  <p class="lede">${esc(d.tagline)}</p>
  <div class="dhero-foot">
    <div class="hero-cta">${offerBtn(d.name, `Make an offer on ${esc(d.name)}`, 'accent')}${site.whatsapp ? btn('Ask on WhatsApp', { cls: 'ghost', href: `https://wa.me/${site.whatsapp}?text=${encodeURIComponent('Hi, I am interested in ' + d.name)}` }) : ''}</div>
    <div class="browser" aria-hidden="true">
      <div class="browser-top"><span class="dots"><i></i><i></i><i></i></span><span class="url">${icons.lock}<span>https://${esc(d.name.toLowerCase())}</span></span></div>
      <div class="browser-body"><strong>${nameHtml(d.name)}</strong><span>Your brand could live here. ${esc(d.uses[0])}.</span></div>
    </div>
  </div>
</section>

<div class="wrap">
  <div class="dgrid">
    <dl class="specs" aria-label="${esc(d.name)} details">
      <dt>Extension</dt><dd>${esc(ext)}</dd>
      <dt>Length</dt><dd>${d.len} characters</dd>
      <dt>Type</dt><dd>${esc(d.kind)}</dd>
      <dt>Category</dt><dd><a href="${L(rel, `category/${d.cat}/`)}">${esc(categories[d.cat].label)}</a></dd>
      <dt>Estimated value</dt><dd>${estText(d)}</dd>
      ${d.registered ? `<dt>Registered</dt><dd>${fmtDate(d.registered)}</dd><dt>Domain age</dt><dd>${ageText(d)}</dd>` : `<dt>Registry</dt><dd>PKNIC (Pakistan)</dd>`}
      <dt>Price</dt><dd>Open to offers</dd>
      <dt>Payment</dt><dd>Escrow or agreed method</dd>
      <dt>Transfer</dt><dd>${d.tld === 'com' ? 'Registrar push or transfer' : 'Via PKNIC'}</dd>
    </dl>
    <article class="prose">
      <section aria-labelledby="what"><h2 id="what">What is ${esc(d.name)}?</h2>
        <p class="answer">${esc(d.summary)}</p>
        <p>${esc(d.meaning)}</p></section>
      <section aria-labelledby="uses"><h2 id="uses">What you can build on ${esc(d.name)}</h2>
        <ul class="uses">${d.uses.map((u) => `<li>${esc(u)}</li>`).join('')}</ul></section>
      <section aria-labelledby="why"><h2 id="why">Why this name works</h2>
        <ul class="points">${d.points.map((p) => `<li><h3>${esc(p.h)}</h3><p>${esc(p.t)}</p></li>`).join('')}</ul></section>
      <section aria-labelledby="val"><h2 id="val">What is ${esc(d.name)} worth?</h2>
        <p class="est"><span>Estimated value</span><strong>${estText(d)}</strong></p>
        <p>Our estimate for ${esc(d.name)} is ${estText(d)}. It takes into account the ${d.len}-character length, the .${esc(d.tld)} extension, the name type (${esc(d.kind.replace(/^\w/, (c) => c.toLowerCase()).replace(/^urdu/, 'Urdu'))})${d.registered ? `, its registration in ${d.registered.slice(0, 4)}` : ''} and demand in the ${esc(categories[d.cat].label)} market. It is a guide, not a certified appraisal or a list price: offers below or above the range are welcome.</p></section>
      <section aria-labelledby="who"><h2 id="who">Who should buy it</h2><p>${esc(d.buyers)}</p>
        <p>Ready to talk price? ${'<a href="#offer" data-offer="' + esc(d.name) + '">Make an offer on ' + esc(d.name) + '</a>'}. You can also read <a href="${L(rel, 'how-it-works/')}">how payment and transfer work</a>.</p></section>
      <section aria-labelledby="dfaq"><h2 id="dfaq">${esc(d.name)} questions</h2>${faqBlock(faqs)}</section>
    </article>
  </div>
</div>

<section class="wrap" aria-labelledby="hb">
  <div class="host-strip">
    <div><h2 id="hb">Launch ${esc(d.name)} with hosting</h2><p>Add ${esc(hosting.label)} on our ${esc(hosting.product)} to your offer and get the site online right after transfer. From ${money(hosting.plans[0].intro)} for the first month, free SSL included.</p></div>
    <div class="hero-cta">${btn('Offer with hosting', { cls: 'accent', attrs: `data-offer="${esc(d.name)}" data-plan="gold" aria-haspopup="dialog"` })}${btn('See plans', { cls: 'ghost', href: L(rel, 'hosting/') })}</div>
  </div>
</section>

<section class="sec wrap" aria-labelledby="rel">
  <div class="sec-head"><h2 id="rel">Related names</h2><p>Names that pair well with ${esc(d.name)}. Ask for a bundle price in your offer.</p></div>
  <ul class="related">${related.map((r) => `<li><a href="${L(rel, `domains/${r.slug}/`)}"><strong>${nameHtml(r.name)}</strong><span>${esc(r.tagline)}</span></a></li>`).join('')}</ul>
</section>

<section class="close wrap" aria-labelledby="cl">
  <h2 id="cl"><button type="button" data-offer="${esc(d.name)}" aria-haspopup="dialog">Make an offer.</button></h2>
  <p>${esc(d.name)} has one owner and will have one buyer. Send your number today.</p>
</section>`;
  const dock = `<aside class="dock" aria-label="Make an offer"><b>${esc(d.name)}</b>${offerBtn(d.name, 'Make offer', 'small on-field')}</aside>`;
  const schema = [
    { '@context': 'https://schema.org', '@type': 'Product', '@id': abs(path + '#product'), name: d.name, description: d.summary, url: abs(path), image: abs(`og/${d.slug}.png`), category: `Domain names > ${categories[d.cat].label}`, sku: d.name.toLowerCase(), brand: { '@type': 'Brand', name: d.name },
      additionalProperty: [
        { '@type': 'PropertyValue', name: 'Extension', value: ext },
        { '@type': 'PropertyValue', name: 'Length', value: d.len },
        { '@type': 'PropertyValue', name: 'Type', value: d.kind },
      ],
      offers: { '@type': 'Offer', url: abs(path), availability: 'https://schema.org/InStock', businessFunction: 'http://purl.org/goodrelations/v1#Sell', seller: { '@id': abs('#org') }, description: 'Open to offers. No fixed list price.' } },
    crumbSchema([['Home', ''], [categories[d.cat].label, `category/${d.cat}/`], [d.name, path]]),
    faqSchema(faqs),
  ];
  write(`${path}index.html`, page({ rel, path, title: `${d.name} domain for sale: make an offer | ${site.name}`, desc: clip(d.summary), og: `og/${d.slug}.png`, body, schema, preset: d.name, dock }));
};

/* ---------- category pages ---------- */
const catPage = (c) => {
  const rel = '../../';
  const path = `category/${c}/`;
  const list = D.filter((d) => d.cat === c);
  const others = catKeys.filter((k) => k !== c);
  const body = `
<nav class="crumbs wrap" aria-label="Breadcrumb"><ol><li><a href="${L(rel)}">Home</a></li><li><a href="${L(rel)}#portfolio">Categories</a></li><li aria-current="page">${esc(categories[c].label)}</li></ol></nav>
<section class="page-hero wrap"><h1>${esc(categories[c].label)} domains for sale</h1><p>${esc(categories[c].blurb)} ${list.length} ${list.length > 1 ? 'names' : 'name'}, each open to offers.</p></section>
<section class="sec wrap" style="padding-top:24px" aria-label="Domains"><ul class="index">${list.map((d) => rowHtml(rel, d)).join('')}</ul></section>
<section class="sec wrap" style="padding-top:0" aria-labelledby="oc">
  <div class="sec-head"><h2 id="oc">Other categories</h2><p>Browse the rest of the portfolio.</p></div>
  <ul class="related">${others.map((k) => `<li><a href="${L(rel, `category/${k}/`)}"><strong>${esc(categories[k].label)}</strong><span>${catCounts[k]} ${catCounts[k] > 1 ? 'names' : 'name'}: ${D.filter((d) => d.cat === k).map((d) => d.name).join(', ')}</span></a></li>`).join('')}</ul>
</section>`;
  const schema = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${categories[c].label} domains for sale`, url: abs(path), mainEntity: { '@type': 'ItemList', numberOfItems: list.length, itemListElement: list.map((d, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`domains/${d.slug}/`), name: d.name })) } },
    crumbSchema([['Home', ''], [categories[c].label, path]]),
  ];
  write(`${path}index.html`, page({ rel, path, title: `${categories[c].label} domains for sale | ${site.name}`, desc: clip(`${categories[c].blurb} Browse ${list.map((d) => d.name).join(', ')}. Make an offer on any name.`), og: 'og/home.png', body, schema }));
};

/* ---------- hosting page ---------- */
const hostFaq = [
  { q: 'Can I buy hosting together with a domain?', a: 'Yes. In the offer form choose Domain + hosting and pick a plan. Once the domain is transferred to you, the hosting account is set up and connected to it.' },
  { q: 'Can I order hosting without buying a domain here?', a: 'Yes. Choose Hosting only in the form, or press View Plan on any plan to order it directly from ' + hosting.provider + '.' },
  { q: 'What does the first-month price mean?', a: 'Each plan starts at a lower price for the first month and then renews at the monthly rate shown under it.' },
  { q: 'Which plans include a free domain?', a: 'Gold and Diamond include one free .com domain registration. All plans include free SSL, malware scanning and the SitePad site builder.' },
  { q: 'Can I install WordPress?', a: 'Yes. Every plan comes with a cPanel account and one-click installs for WordPress, Joomla and Magento.' },
];
const hostingPage = () => {
  const rel = '../';
  const body = `
<section class="page-hero wrap"><p class="kind"><i aria-hidden="true"></i>${esc(hosting.label)}</p><h1>${esc(hosting.product)}</h1><p>Your domain needs a home. Fast NVMe hosting on a corporate VIP server in the USA with free SSL, cPanel, and 24/7 support, starting at ${money(hosting.plans[0].intro)} for the first month. Order standalone or bundled with a domain.</p></section>
<section class="sec wrap" style="padding-top:16px" aria-labelledby="pl"><h2 class="sr" id="pl">Plans</h2>${planCards(rel)}</section>
<section class="field sec" aria-labelledby="inc"><div class="wrap">
  <div class="sec-head"><h2 id="inc">In every plan</h2><p>Hosting by ${esc(hosting.provider)}. Order directly, or add a plan to your domain offer.</p></div>
  <ul class="incl">${hosting.included.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
</div></section>
<section class="sec wrap" aria-labelledby="hf"><div class="split"><div class="sticky"><h2 class="h2" id="hf">Hosting questions</h2></div>${faqBlock(hostFaq)}</div></section>
<section class="close wrap" aria-labelledby="cl"><h2 id="cl"><button type="button" data-offer="" data-plan="gold" aria-haspopup="dialog">Domain + hosting.</button></h2><p>Pick a name from the <a href="${L(rel)}#portfolio">portfolio</a> and add a plan in one request.</p></section>`;
  const schema = [
    { '@context': 'https://schema.org', '@type': 'Service', serviceType: 'Web hosting', name: `${hosting.label}: ${hosting.product}`, areaServed: 'Worldwide', availableChannel: { '@type': 'ServiceChannel', serviceLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressCountry: 'US' } } }, url: abs('hosting/'), provider: { '@type': 'Organization', name: hosting.provider, url: 'https://ritedomain.com/' },
      offers: hosting.plans.map((p) => ({ '@type': 'Offer', name: p.name + ' hosting', price: p.intro.toFixed(2), priceCurrency: 'USD', url: p.order, description: `${money(p.intro)} first month, then ${money(p.renew)} per month. ${p.sites} website(s), ${p.storage} NVMe SSD, ${p.bandwidth} bandwidth.` })) },
    faqSchema(hostFaq), crumbSchema([['Home', ''], ['Hosting', 'hosting/']]),
  ];
  write('hosting/index.html', page({ rel, path: 'hosting/', title: `${hosting.label}: ${hosting.product}, from $0.99 | ${site.name}`, desc: `Web hosting on a corporate VIP server in the USA: NVMe with free SSL, cPanel and 24/7 support, from $0.99 for the first month. Order on its own or together with a premium domain.`, og: 'og/home.png', body, schema, current: 'hosting' }));
};

/* ---------- inner pages ---------- */
const faqPage = () => {
  const rel = '../';
  const body = `
<section class="page-hero wrap"><h1>Buying a domain, answered</h1><p>How offers, payment and transfers work for every name in the portfolio, including .pk and .com.pk domains.</p></section>
<section class="sec wrap" style="padding-top:24px">${faqBlock(general)}</section>
<section class="close wrap" aria-labelledby="cl"><h2 id="cl"><button type="button" data-offer="" aria-haspopup="dialog">Make an offer.</button></h2><p>Still unsure? Put your question in the message field and send it with your offer.</p></section>`;
  write('faq/index.html', page({ rel, path: 'faq/', title: `Domain buying FAQ: offers, payment and transfer | ${site.name}`, desc: 'Answers on how to buy a .pk, .com.pk or .com domain from this portfolio: making an offer, paying safely through escrow, and transferring through PKNIC or your registrar.', og: 'og/home.png', body, schema: [faqSchema(general), crumbSchema([['Home', ''], ['FAQ', 'faq/']])], current: 'faq' }));
};

const howPage = () => {
  const rel = '../';
  const howTo = { '@context': 'https://schema.org', '@type': 'HowTo', name: 'How to buy a domain from ' + site.name, step: [
    ['Make an offer', 'Choose a domain, press Make an offer and send your price, currency and contact details.'],
    ['Agree the price', 'The owner replies by email to accept, counter or answer questions.'],
    ['Pay safely', 'Pay through Escrow.com for larger deals, or a direct method both sides agree on.'],
    ['Get the domain', 'A .com is pushed or transferred to your registrar. A .pk or .com.pk is transferred to you through PKNIC.'],
  ].map(([name, text], i) => ({ '@type': 'HowToStep', position: i + 1, name, text })) };
  const body = `
<section class="page-hero wrap"><h1>How it works</h1><p>Buying a domain from this portfolio takes four steps. Most of it happens by email, and you never pay before the terms are clear.</p></section>
<section class="field sec" aria-labelledby="st"><div class="wrap"><h2 class="sr" id="st">The four steps</h2>${steps}</div></section>
<section class="sec wrap">
  <div class="split">
    <div class="sticky"><h2 class="h2">The details</h2></div>
    <ul class="reasons">
      <li><h3>Your offer</h3><p>Use the Make an offer button on any page. The domain is filled in for you. Add your price, currency, name and email. A phone or WhatsApp number is optional.</p></li>
      <li><h3>Negotiation</h3><p>The owner reads every offer and replies by email. You may get an acceptance, a counteroffer, or a question about your plans.</p></li>
      <li><h3>Payment</h3><p>For larger amounts, Escrow.com holds your payment and only releases it once you confirm the domain is yours. Smaller deals can use a bank transfer or another method both sides accept.</p></li>
      <li><h3>Transfer of .pk and .com.pk</h3><p>Pakistani domains are registered with PKNIC. After payment, the ownership change is filed with PKNIC so the domain is listed under your name and contact details.</p></li>
      <li><h3>Transfer of .com</h3><p>The domain is pushed to your account if you use the same registrar, or moved to your registrar with an authorisation code. You then control its settings.</p></li>
    </ul>
  </div>
</section>
<section class="close wrap" aria-labelledby="cl"><h2 id="cl"><button type="button" data-offer="" aria-haspopup="dialog">Make an offer.</button></h2><p>Pick a name from the <a href="${L(rel)}#portfolio">portfolio</a> or choose it in the form.</p></section>`;
  write('how-it-works/index.html', page({ rel, path: 'how-it-works/', title: `How to buy a domain: offer, escrow and transfer | ${site.name}`, desc: 'The four steps to buy a domain from this portfolio: make an offer, agree the price, pay safely through escrow, and receive the domain via PKNIC or your registrar.', og: 'og/home.png', body, schema: [howTo, crumbSchema([['Home', ''], ['How it works', 'how-it-works/']])], current: 'how' }));
};

const notFound = () => {
  const rel = '/';
  const body = `
<section class="page-hero wrap"><h1>This address is not taken.<br>It just does not exist.</h1><p>The page you looked for is not here. The names that are for sale are all in the <a href="/">portfolio</a>.</p></section>
<section class="close wrap"><h2><button type="button" data-offer="" aria-haspopup="dialog">Make an offer.</button></h2></section>`;
  let html = page({ rel, path: '404', title: `Page not found | ${site.name}`, desc: 'This page does not exist. Browse the domain names for sale.', og: 'og/home.png', body });
  html = html.replace('<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">', '<meta name="robots" content="noindex">');
  write('404.html', html);
};

/* ---------- machine readable files ---------- */
const files = () => {
  const urls = ['', 'hosting/', 'how-it-works/', 'faq/', ...catKeys.map((c) => `category/${c}/`), ...D.map((d) => `domains/${d.slug}/`)];
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${abs(u)}</loc><lastmod>${TODAY}</lastmod><changefreq>${u.startsWith('domains') ? 'monthly' : 'weekly'}</changefreq><priority>${u === '' ? '1.0' : u.startsWith('domains') || u.startsWith('category') ? '0.8' : '0.5'}</priority></url>`).join('\n')}
</urlset>
`);
  const bots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'Bingbot', 'CCBot'];
  write('robots.txt', `# Search engines and AI assistants are welcome to read and cite this site.
User-agent: *
Allow: /

${bots.map((b) => `User-agent: ${b}\nAllow: /`).join('\n\n')}

Sitemap: ${abs('sitemap.xml')}
`);
  write('llms.txt', `# ${site.name}

> ${site.description}

${D.length} domain names are for sale directly from the owner in ${site.location}. There are no fixed prices: buyers make an offer through the form on each domain page, in ${site.currencies.join(', ')}. Payment can go through Escrow.com. .pk and .com.pk domains are transferred through PKNIC; .com domains through a registrar push or transfer.

## Domains for sale, by category
Estimated values are the seller's own guide ranges in USD, not appraisals or list prices.
${catKeys.map((c) => `\n### [${categories[c].label}](${abs(`category/${c}/`)})\n` + D.filter((d) => d.cat === c).map((d) => `- [${d.name}](${abs(`domains/${d.slug}/`)}): ${d.tagline} Best for: ${d.uses.slice(0, 2).join('; ')}. Estimated value ${estText(d)}.`).join('\n')).join('\n')}

## ${hosting.label}: ${hosting.product} (secondary offer)
Hosting by ${hosting.provider} on a corporate VIP server in the USA: ${hosting.plans.map((p) => `${p.name} ${money(p.intro)} first month then ${money(p.renew)}/mo (${p.sites} site${p.sites > 1 ? 's' : ''}, ${p.storage})`).join('; ')}. Details: ${abs('hosting/')}

## How to buy
- [How it works](${abs('how-it-works/')}): offer, agree the price, pay through escrow, transfer.
- [FAQ](${abs('faq/')}): payment, currencies, PKNIC transfers, bundles.
- Make an offer on a specific name: ${abs('domains/lend-pk/')}?offer=Lend.pk (replace with any domain page and name).

## Optional
- [Full text for language models](${abs('llms-full.txt')})
- [Machine readable list](${abs('domains.json')})
`);
  write('llms-full.txt', `# ${site.name}: full domain catalogue

${site.description}

${D.map((d) => `## ${d.name}
URL: ${abs(`domains/${d.slug}/`)}
Status: for sale, open to offers
Extension: .${d.tld} | Length: ${d.len} characters | Type: ${d.kind} | Category: ${categories[d.cat].label} | Estimated value: ${estText(d)} (guide, not an appraisal)${d.registered ? ` | Registered: ${d.registered}` : ''}

${d.summary}

Meaning: ${d.meaning}

Uses: ${d.uses.join('; ')}.
Likely buyers: ${d.buyers}

${d.points.map((p) => `- ${p.h}: ${p.t}`).join('\n')}

${domainFaq(d).map((f) => `Q: ${f.q}\nA: ${f.a}`).join('\n\n')}
`).join('\n')}
## Buying questions
${general.map((f) => `Q: ${f.q}\nA: ${f.a}`).join('\n\n')}
`);
  write('domains.json', JSON.stringify({ seller: site.name, url: abs(''), pricing: 'Open to offers', currencies: site.currencies, domains: D.map((d) => ({ name: d.name, url: abs(`domains/${d.slug}/`), extension: '.' + d.tld, length: d.len, type: d.kind, category: categories[d.cat].label, estimatedValueUSD: { low: d.est[0], high: d.est[1] }, registered: d.registered || null, summary: d.summary, uses: d.uses })) }, null, 2));
  write('manifest.webmanifest', JSON.stringify({ name: site.name, short_name: site.shortName, start_url: '/', display: 'standalone', background_color: '#EFEFEC', theme_color: '#EFEFEC', icons: [{ src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/assets/favicon.svg', sizes: 'any', type: 'image/svg+xml' }] }, null, 2));
  write('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
};

home(); D.forEach(domainPage); catKeys.forEach(catPage); hostingPage(); faqPage(); howPage(); notFound(); files();
console.log(`Built ${D.length + 6 + Object.keys(categories).length} pages into dist/ ${PREVIEW ? '(preview links)' : ''}`);
