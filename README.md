# Shah Mart Domains: domain sales website

Static site, no framework, no dependencies. Node 18+ builds it.

    node build.mjs            # production build into dist/ (clean URLs)
    node build.mjs --preview  # links end in index.html, for hosts without directory indexes

Deploy `dist/` to any static host (Netlify, Cloudflare Pages, Vercel, GitHub Pages, cPanel).

## Before going live, edit src/data/site.mjs
- `url`: the production domain (canonical, sitemap, Open Graph, schema)
- `email`: inbox for offers
- `form.endpoint` (+ `form.accessKey` for Web3Forms): where offers are posted. Empty = pre-filled email fallback
- `whatsapp` (optional): adds an "Ask on WhatsApp" button on each domain page
- `name` / `shortName`: brand

Domain copy lives in src/data/domains.mjs. Social images are in src/og/ (regenerate with a headless browser if names change).

## SEO / AEO / GEO
- One page per domain with answer-first summary, specs, uses, FAQ
- JSON-LD: Organization, WebSite, ItemList, Product + Offer, BreadcrumbList, FAQPage, HowTo
- sitemap.xml, robots.txt (AI crawlers allowed), llms.txt, llms-full.txt, domains.json
