// Site settings. Everything marked TODO must be replaced by the owner before going live.
export const site = {
  name: 'Shah Mart Domains',                 // TODO: brand name shown in the header and titles
  shortName: 'Shah Mart',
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
