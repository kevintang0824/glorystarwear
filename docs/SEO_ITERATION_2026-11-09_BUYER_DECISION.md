# Search visibility and buyer decision paths — 2026-11-09

## Evidence and scope

This is a continuation of the [Google growth release](SEO_ITERATION_2026-11-09_GOOGLE_GROWTH.md), using the authenticated Search Console export for 2026-10-11 through 2026-11-07. The OEM/ODM guide had 155 impressions, no clicks and average position 17.77. The one-stop service page was in the earlier crawled/not-indexed examples. These observations identify candidates for improvement; they do not prove why a URL is excluded or receives no clicks.

A fresh native Search Console check during this release showed a newer index report, updated 2026-11-06: 500 indexed, 418 not indexed, including 365 discovered/not indexed, 21 crawled/not indexed, 17 alternate canonicals, six noindex, six redirects and three 404s. The prior 404 validation remains started. This replaces the older October 23 indexing baseline. The report predates today's deployments and is not a measurement of their effect. Snapshot: `outputs/google-index-baseline-20261109-updated.json`.

The 21 crawled/not-indexed examples were expanded in the native UI: 18 HTML pages, two CSV downloads and one RSS feed. The service page remains on the list (last crawl September 8). Its URL Inspection detail confirmed crawl allowed, successful fetch, indexing allowed, and matching declared/Google canonical, so there was no observed technical blocking directive to remove. Preserve the exported URL list for subsequent prioritization rather than treating all 21 as commercial HTML pages.

## Published changes

- OEM/ODM guide: aligned title and description with development cost, MOQ and sample decisions; added concise cost, MOQ and timing explanations, relevant commercial-guide links, and two matching visible/schema FAQ answers. No invented price, MOQ, production capacity or delivery guarantee was added.
- Its main action now opens the route selector. Buyers without a chosen development route can select “Not sure yet” and continue to the localized contact form.
- One-stop service: added four product categories and five development stages, buyer-input/review/production-approval explanations, and relevant OEM/ODM and sample-to-bulk control links. Both primary page actions lead to the selector. The existing native GET route preserves the selected product and stage without requiring JavaScript for navigation.
- Resources hub: clarified the OEM/ODM and service links and linked directly to their relevant sections. Canonical URLs remain unchanged.
- Five non-English editions: translated the new content and fixed an existing untranslated commercial-guidance section. Reviewed the one-stop hero and primary actions in all five languages; corrected Chinese production, fabric, packaging and lead-time terminology. Shared copy corrections also affected five localized contact pages and four other Chinese pages.
- Updated substantive editorial dates for the three English sources and their language editions. Other source sitemap dates remain unchanged. Updated schema dates and maintained static-audit date expectations together.

## Verification

- Static audit: 150 English pages, 147 sitemap URLs, no unreachable indexable pages, maximum crawl depth two, zero errors. Existing English links already target final routes; no additional redirect rules were needed.
- Locale audit: 750 pages, 735 sitemap URLs, zero errors. Six schema tests and four existing canonical/sitemap tests passed.
- Expanded product-routing checks cover all six languages, the service page's 20 product/stage combinations and the guide's eight combinations. These exercise the actual contact-field values and generated form markup.
- Browser QA: English service → gym clothing/reorder, Chinese mobile service → teamwear/unsure, English OEM/ODM guide → private label/unsure. Actual contact fields matched all selections. The checked desktop and 390 px mobile layouts had no horizontal overflow. No real lead was submitted.
- Reviewed desktop screenshot: `outputs/buyer-decision-service-2026-11-09.jpg`.
- Production verification: 33 URL checks passed. All 27 changed HTML pages and two sitemap files exactly match the reviewed local files; private output/Worker paths and an unknown page return 404. Output: `outputs/buyer-decision-live-check-20261109.json`.

## Release

- Deployment: `dpl_EJWyrTvGairhHnFY6bfZz9h7d1U7`.
- Production: https://glorystarwears.com . Deployment URL: https://glorystarwear-7zhjnh03b-glorystarpack-s-projects.vercel.app . CLI returned Ready and the production alias.
- Previous release / rollback baseline: `dpl_C6r4oeyVG8Y7FHviGBxXDtZgR3Bm`.
- Archive manifest verified 1,865 regular files, no directory entries, internal files or private configuration. The remote build confirmed extraction of 1,865 files.
- IndexNow accepted the 27 changed canonical HTML URLs after live verification. This is separate from Google indexing.
- Google accepted one URL Inspection indexing request for the updated English service page and confirmed it entered the priority crawl queue. The page remains unindexed until Google processes it. Proof: `outputs/google-service-indexing-request-2026-11-09.png`.
- Google URL Inspection confirmed the English OEM/ODM guide was already indexed with a valid breadcrumb result. Its single update request was also accepted into the priority crawl queue. This confirms the requests, not that the new versions have been indexed.
- Sitemaps were already submitted successfully earlier today; this release updates their contents and does not repeatedly submit the same files.

## Follow-up measurement

Compare equal reporting windows after recrawling: page impressions/clicks/CTR for the OEM/ODM guide; current URL Inspection state for the service page; `inquiry_route_selected` and confirmed lead submissions separately. Do not count route selections, downloads or WhatsApp clicks as submitted inquiries. No post-release indexing, traffic or lead improvement is claimed.

## References

- [Google title links](https://developers.google.com/search/docs/appearance/title-link): concise, descriptive titles aligned with visible content.
- [Google internal links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable): crawlable anchors and relevant, descriptive link text.
- [Google people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content): useful decision support and transparent content rather than expansion for search engines alone.
