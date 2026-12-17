// Site settings. Everything marked TODO must be replaced by the owner before going live.
export const site = {
  name: 'Domain Marketplace',
  shortName: 'Domain Marketplace',
  mark: 'DM',
  // Production URL (canonical, sitemap, OG, schema). Set SITE_URL in the host's env, or it falls back to
  // Vercel's production domain, then to the placeholder.
  url: process.env.SITE_URL
    || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'https://www.example.com'),
  email: 'offers@example.com',               // TODO: inbox that receives offers (mailto fallback)
  whatsapp: '',                              // TODO optional: international format without +, e.g. 923001234567
  // Where the offer form posts. Leave empty to fall back to a pre-filled email.
  // Works with Web3Forms (https://api.web3forms.com/submit + accessKey) or Formspree (https://formspree.io/f/xxxx).
  form: {
    endpoint: '',                            // TODO
    accessKey: '',                           // Web3Forms access key, if using Web3Forms
  },
  location: 'Pakistan',
  description:
    'Premium .pk, .com.pk and .com domain names for sale directly from the owner. Short words, brandables and ready names for fintech, media, tools and sport. Make an offer on any name.',
  currencies: ['USD', 'PKR', 'EUR', 'GBP', 'AED', 'SAR'],
};

// Hosting: secondary offer. Specs and prices from ritedomain.com (checked 2026-12-17). Order links go there.
export const hosting = {
  label: 'Web Hosting',
  product: 'Corporate VIP Server (USA)',
  provider: 'RiteDomain',
  url: 'https://ritedomain.com/hosting-plans/',
  plans: [
    { id: 'bronze', name: 'Bronze', intro: 0.99, renew: 4.99, sites: 1, storage: '1 GB', bandwidth: '10 GB', email: 1, db: 1, freeDomain: false, best: 'One personal site or landing page', order: 'https://ritedomain.com/product/bronze-package/' },
    { id: 'silver', name: 'Silver', intro: 2.99, renew: 9.99, sites: 5, storage: '5 GB', bandwidth: '50 GB', email: 5, db: 5, freeDomain: false, best: 'A small business with a few sites', order: 'https://ritedomain.com/product/silver-package/' },
    { id: 'gold', name: 'Gold', intro: 4.99, renew: 14.99, sites: 10, storage: '10 GB', bandwidth: '100 GB', email: 10, db: 10, freeDomain: true, best: 'Growing brands and online stores', popular: true, order: 'https://ritedomain.com/product/gold-package/' },
    { id: 'diamond', name: 'Diamond', intro: 9.99, renew: 19.99, sites: 50, storage: '50 GB', bandwidth: '500 GB', email: 50, db: 50, freeDomain: true, best: 'Agencies and many client sites', order: 'https://ritedomain.com/product/diamond-package/' },
  ],
  included: ['Corporate VIP server in the USA', 'NVMe SSD storage', 'Free SSL certificate', 'Free virus and malware scan', 'cPanel account', 'One-click WordPress install', 'SitePad site builder', '99.9% uptime', '24/7 support'],
};
