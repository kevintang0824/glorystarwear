# Procurement pages and inquiry recovery — 2026-11-09

## Released changes

- Updated the private-label activewear, private-label gym clothing, and custom teamwear landing pages with visible minimum-order, sample-approval, and delivery-planning answers near the first commercial section. Their FAQ schema uses the same answers. Product-specific quantities and timing remain subject to quotation; no MOQ, capacity, certification, customer, or delivery claim was invented.
- Added native GET selectors with a fixed product category and five development choices, including an undecided route. Selections continue to the contact page in the current language, prefill stable option values, and retain the source-page context. They do not submit a lead.
- Removed the unqualified “proven” base-style claim from the gym page's hero and route introduction.
- Added explicit recovery for failed secure-form initialization. Failed verification scripts and callbacks are cleaned up so another attempt can load. Concurrent initialization shares one request; successful initialization is reused. Failed connection attempts preserve the current form entries and no longer open WhatsApp implicitly when the form is submitted by keyboard.
- Added localized connection messages, translated new content into French, Spanish, Portuguese, Russian, and Simplified Chinese, and regenerated the 750 language pages. Updated shared asset versions across existing pages. Only the three substantively edited English URLs received new sitemap modification dates.

## Verification

- Static audit: 150 HTML pages, 147 sitemap URLs, zero errors.
- Locale audit: five translated editions, 750 pages, zero errors.
- Passed secure-connection recovery, product/guide routing, lead API contract, lead receiver persistence, traffic attribution/consent, and six locale-schema checks; JavaScript syntax and diff whitespace checks also passed.
- Browser QA at desktop and 390 px mobile widths: readable procurement cards; no horizontal overflow on checked pages; English activewear/undecided and Chinese teamwear/OEM selections reached the correct localized contact form. A local API failure retained the synthetic draft, exposed a working retry action, and did not switch channels on Enter.
- Production verification: 26 requests passed. All 18 updated commercial pages, homepage, contact page, shared script/style, both sitemaps, and robots file matched local source. The lead availability endpoint reported configured status and a public verification key. This is not evidence of a newly received production inquiry or sales notification delivery.
- New visible copy has checked-in translations in all five language maps.

## Deployment and search notification

- Production deployment: `dpl_4KPBWm1y9zWWPLF5HMv9EPsxmWgR`.
- Deployment URL: https://glorystarwear-a2n1vfkd1-glorystarpack-s-projects.vercel.app
- Public domain: https://glorystarwears.com/
- Previous production deployment: `dpl_4VuFNuufoAcgdpMDsgp2aDG3pVY9`, https://glorystarwear-i0nncrqj9-glorystarpack-s-projects.vercel.app
- IndexNow accepted the 18 changed commercial URLs after the production content checks. This is a change notification, not confirmation of crawling, indexing, ranking, Google submission, or AI recommendations.
- Deployment input inspection excluded environment files, private configuration, maintenance scripts, documentation, Worker source, and QA artifacts. No Worker deployment or database migration was required.

## Follow-up evidence

No fresh authenticated Search Console or GA4 report was read in this iteration, and no traffic or conversion improvement is claimed. Compare the changed pages' non-brand search clicks, inquiry starts, connection errors, confirmed leads, and qualified inquiries using the actual reporting windows. Verified product/factory media and customer-approved project records are still needed for stronger commercial evidence.
