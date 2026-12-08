/* ------------------------------------------------------------------
   PRICING & CONTENT CONFIG — edit prices here, the whole site updates.
   ------------------------------------------------------------------ */
window.SITE = {
  provider: { name: 'Gipre Naparan', email: '', phone: '' }, // fill email/phone before publishing
  currency: '$',
  minProject: 300,
  validDays: 30,
  // typical US market prices for comparison (approximate)
  market: { freelancerPerPage: 400, freelancerMin: 2000, agencyPerPage: 1000, agencyMin: 6000 },
  multiDiscount: [ { min: 3, pct: 15 }, { min: 2, pct: 10 } ],
  yearlyFreeMonths: 2
};

window.CATALOG = [
  { cat: 'Pages', items: [
    { id: 'home',     name: 'Home page, design + build',            price: 200, pages: 1, info: 'The first impression: hero, services overview, trust signals and a clear call to action.' },
    { id: 'std',      name: 'Standard page',                         price: 80,  unit: 'page', qty: true, pages: 1, info: 'About, Contact, Team, Careers — simple content pages.' },
    { id: 'svc',      name: 'Service page',                          price: 100, unit: 'page', qty: true, pages: 1, info: 'One page per service, written to rank and to convert.' },
    { id: 'land',     name: 'Campaign landing page + form',           price: 180, unit: 'page', qty: true, pages: 1, info: 'A focused page for an ad or email campaign, with its own form. Ready for your tracking code; setting up conversions isn\'t included.' },
    { id: 'blog',     name: 'Blog set-up (layout, categories)',      price: 150, pages: 1, info: 'Blog index, post template and categories.' },
    { id: 'posts',    name: 'Blog post upload / formatting',          price: 20,  unit: 'post', qty: true, info: 'Your articles formatted with headings, images and SEO fields.' },
    { id: 'legal',    name: 'Privacy Policy + Terms pages',           price: 60,  pages: 2, info: 'Linked in the footer and next to every form.' },
    { id: 'thanks',   name: 'Thank-you page',                         price: 30,  pages: 1, info: 'Confirms the form was sent. Ready for your tracking code if you use one.' }
  ]},
  { cat: 'Ready for your tools', items: [
    { id: 'form',     name: 'Contact form (to your email)',           price: 60,  info: 'Styled to the site; every message arrives in your inbox. Built so your CRM can be connected later. The connection itself isn\'t included.' },
    { id: 'book',     name: 'Booking calendar spot (your calendar)',  price: 30,  info: 'I place the booking calendar you already use (GoHighLevel, Calendly…). Setting up the calendar, reminders or workflows isn\'t included.' },
    { id: 'call',     name: 'Click-to-call button',                   price: 20,  info: 'Tap-to-call on phones. Call tracking isn\'t included.' },
    { id: 'chat',     name: 'Chat widget spot (your chat)',           price: 25,  info: 'I add the chat or AI widget code you already have. Building, training or running a chatbot isn\'t included.' },
    { id: 'magnet',   name: 'Opt-in / download section',              price: 60,  info: 'A designed section ready for your email tool\'s signup form. Email delivery and sequences aren\'t included.' },
    { id: 'embed',    name: 'Other tool embed (code you provide)',    price: 25,  unit: 'embed', qty: true, info: 'A widget or code snippet from a tool you use, placed and checked on the page.' }
  ]},
  { cat: 'Sections', items: [
    { id: 'testi',    name: 'Testimonials / reviews',                 price: 40 },
    { id: 'faq',      name: 'FAQ',                                    price: 30 },
    { id: 'team',     name: 'Team / about',                           price: 40 },
    { id: 'logos',    name: 'Logos / partners strip',                 price: 25 },
    { id: 'map',      name: 'Map + location details',                 price: 20 }
  ]},
  { cat: 'SEO-friendly & tracking-ready', items: [
    { id: 'seo',      name: 'SEO-friendly page setup',                price: 15,  unit: 'page', qty: true, info: 'Titles, descriptions, headings and image alt text per page. No ranking promises; SEO tracking isn\'t included.' },
    { id: 'gsc',      name: 'Sitemap + robots file',                  price: 20,  info: 'Generated so search engines can read the site. Submitting and monitoring in Search Console isn\'t included.' },
    { id: 'ga4',      name: 'Analytics / Tag Manager code placement', price: 30,  info: 'I add the Google Analytics or Tag Manager code you provide. Creating accounts, events, conversions and reports isn\'t included.' },
    { id: 'pixel',    name: 'Extra tracking snippet (pixel etc.)',    price: 15,  unit: 'snippet', qty: true, info: 'Your Meta pixel or other snippet placed on every page. Configuring events isn\'t included.' },
    { id: 'speed',    name: 'Speed optimization pass',                price: 90 },
    { id: 'a11y',     name: 'Accessibility pass',                     price: 90 },
    { id: 'cookie',   name: 'Cookie notice / consent banner',         price: 50 }
  ]},
  { cat: 'Content & brand', items: [
    { id: 'copy',     name: 'Copywriting from a short interview',     price: 60,  unit: 'page', qty: true },
    { id: 'logo',     name: 'Logo touch-up / simple brand kit',       price: 150 },
    { id: 'stock',    name: 'Stock photo selection (photos at cost)', price: 40 },
    { id: 'video',    name: 'Handover video, how to edit',            price: 0, always: true }
  ]},
  { cat: 'Setup, launch & moving', items: [
    { id: 'domain',   name: 'Domain connection + SSL',                price: 30 },
    { id: 'migrate',  name: 'Migration + redirects',                  price: 15,  unit: 'page', qty: true },
    { id: 'email',    name: 'Business email DNS records',             price: 40,  info: 'Mail records (MX, SPF) added for your email provider. Creating mailboxes or email campaigns isn\'t included.' },
    { id: 'rev',      name: 'Extra revision round',                   price: 50,  unit: 'round', qty: true },
    { id: 'hours',    name: 'Other requests',                         price: 35,  unit: 'hour', qty: true }
  ]}
];

window.OPTIONS = [
  { id: 'platform', label: 'Platform & hosting', choices: [
    { id: 'ghl',     name: 'In your GoHighLevel account', once: 0,   monthly: 0,  tag: 'Recommended', note: 'Hosting + SSL already in your subscription. Its own forms, calendars and chat are there for you to switch on.' },
    { id: 'wp',      name: 'WordPress, your hosting',     once: 200, monthly: 0,  note: 'Your host and bill (about $10–$30 a month with them). Theme, security, backups set up.' },
    { id: 'managed', name: 'Hosted & managed for you',    once: 0,   monthly: 25, note: 'SSL, daily backups, uptime monitoring. Move it to your account any time, free.' }
  ]},
  { id: 'domain', label: 'Domain', choices: [
    { id: 'connect',  name: 'You own it, I connect it',   once: 0,  monthly: 0, tag: 'Recommended', note: 'Stays in your registrar. I point it to the new site.' },
    { id: 'register', name: 'I register it in your name', once: 40, monthly: 0, note: 'New domain in your company name; yearly fee billed to you at cost.' },
    { id: 'manage',   name: 'You own it, I manage it',    once: 0,  monthly: 5, freeWithCare: true, note: 'DNS, renewals and email records handled. Free with any Care plan.' }
  ]},
  { id: 'upkeep', label: 'Upkeep after the 60 free days', choices: [
    { id: 'self',    name: 'You edit it yourself', once: 0, monthly: 0,  note: 'With the handover video; questions by email.' },
    { id: 'request', name: 'Pay per request',      once: 0, monthly: 0,  note: '$35 an hour, quoted first, minimum 30 minutes.' },
    { id: 'basic',   name: 'Care Basic',           once: 0, monthly: 49, care: true, tag: 'Most chosen', note: 'Monthly checks, 1 hour of edits, updates, domain management.' },
    { id: 'plus',    name: 'Care Plus',            once: 0, monthly: 99, care: true, note: '3 hours of edits, a monthly site check report, a new section each quarter.' }
  ]}
];

const STARTER  = { home:1, std:4, form:1, call:1, ga4:1, seo:5, legal:1, thanks:1, gsc:1, domain:1 };
const BUSINESS = { home:1, std:4, svc:5, form:1, book:1, call:1, chat:1, magnet:1, testi:1, faq:1, team:1,
                   ga4:1, seo:10, gsc:1, legal:1, thanks:1, domain:1 };
const GROWTH   = Object.assign({}, BUSINESS, { blog:1, posts:3, land:2, migrate:15, speed:1, a11y:1, cookie:1, seo:15 });

window.PACKAGES = [
  { id: 'starter',  name: 'Starter',  price: 650,  pages: 'Up to 5 pages',  time: '~2 weeks',  sel: STARTER,
    bullets: ['Home + 4 pages', 'Contact form + click-to-call', 'SEO-friendly pages + sitemap', 'Spot for your analytics code', 'Privacy + Terms, domain + SSL'] },
  { id: 'business', name: 'Business', price: 1250, pages: 'Up to 10 pages', time: '3–4 weeks', sel: BUSINESS, featured: true,
    bullets: ['Everything in Starter', '5 individual service pages', 'Spots for your booking calendar + chat', 'Opt-in / download section', 'Testimonials, FAQ, team'] },
  { id: 'growth',   name: 'Growth',   price: 1950, pages: 'Up to 15 pages', time: '5–6 weeks', sel: GROWTH,
    bullets: ['Everything in Business', 'Blog with 3 starter posts', '2 campaign landing pages', 'Migration + redirects (15 pages)', 'Speed, accessibility, cookie notice'] }
];
