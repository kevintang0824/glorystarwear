# Quote checklist and inquiry follow-up — 2026-11-09

## Changes

- Separated first contact, scoped quotation, and bulk approval on the quote checklist. Added four product-category inquiry routes that preserve the current language and prefill the contact form, including an undecided development route. Added the three visible stage answers to matching FAQ structured data and updated this page's sitemap modification date.
- Retained recent inquiry receipts across refresh and language changes for their original 15-minute lifetime. A new receipt requires a successful server response and a valid UUID v4 inquiry ID. Honeypot acknowledgements without an ID do not create lead conversions. Legacy receipts remain valid only for their original lifetime during rollout.
- Added inquiry reference display, reference-bearing email/WhatsApp follow-up links, and a reminder that selected local files have not been uploaded. Neutral guidance on an unconfirmed page asks buyers to check an earlier inquiry before resubmitting.
- Translated new page copy and runtime confirmations into French, Spanish, Portuguese, Russian, and Simplified Chinese. Privacy copy describes the limited receipt metadata. Confirmation and privacy pages remain noindex. Shared asset version is `20261109-2`.

## Verification

- Static audit: 150 English HTML pages and 147 sitemap URLs, zero errors. Locale audit: 750 generated pages and 735 localized sitemap URLs, zero errors.
- Passed receipt lifecycle and six-language rendering tests, product/guide routing, secure connection recovery, consent/traffic attribution, lead API contract, and six schema tests. JavaScript syntax and diff whitespace checks passed.
- Browser checks at 1280 px and 390 px widths: English packaging and Chinese gym selections prefilled the expected categories and undecided development route. Chinese mobile pages had no horizontal overflow. A local synthetic receipt survived refresh and a language change, displayed the same reference, and showed the pending-file reminder. No production inquiry was submitted for this test.
- QA screenshot: `outputs/buyer-handoff-2026-11-09.jpg`. The local receipt fixture under `outputs/` is excluded from deployment.

## Reporting limitation

Windsor connection discovery identified the site's GA4 property and domain/URL Search Console properties. Requests for page, query, and daily search data were rejected because nine accounts were connected while the Free plan allowed one. No accounts were disconnected and no plan changes were made. No fresh traffic figures were obtained and no traffic, ranking, inquiry, or AI-recommendation uplift is claimed.

## Deployment

Previous production deployment: `dpl_4KPBWm1y9zWWPLF5HMv9EPsxmWgR`.

- New release: `dpl_2jgNtkg1ALz8LaaQGGLrm6JFkZzM`, https://glorystarwear-3tnju717o-glorystarpack-s-projects.vercel.app . The clean release archive contained exactly 1,865 deployment files.
- The first normal upload hit Vercel's 5,000 file-upload request limit. An archive retry exposed a CLI exclusion edge case: five ignored directory entries were recursively packed. The remote build completed before it could be cancelled. Production was rolled back to the prior release and that intermediate deployment (`dpl_CYyTbH66vcyeE7rAM5bgGWmZFXdi`) was removed. It is not a release or rollback target.
- The replacement was staged from the regular-file manifest, with no documentation, scripts, QA outputs, or Worker source. The local Worker development secret was compared privately with the production webhook secret and did not match. No secrets were logged, and the temporary comparison file was removed.
- Corrected the five directory rules in `.vercelignore`; another dry run now returns 1,865 entries with zero directories, preventing archive recursion into excluded folders. This packaging correction and local release notes do not affect published page content.
- Promoted the clean release to the existing production domain and verified the domain resolves to `dpl_2jgNtkg1ALz8LaaQGGLrm6JFkZzM` in Ready state.
- Production checks passed for 26 requests: all 18 changed language pages, homepage, contact page, shared script/style, sitemaps, and robots match local content; the lead endpoint reports configured status and a public verification key. This does not demonstrate a newly received production inquiry or sales-notification delivery.
- Four exclusion probes on the final domain returned 404: the local receipt fixture, release notes, receipt test script, and Worker development configuration.
- IndexNow accepted the six updated quote-checklist URLs. Confirmation and privacy pages were not submitted. This is an update notification, not confirmation of Google indexing, rankings, or AI recommendations.
