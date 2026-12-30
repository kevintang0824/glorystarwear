# Volleyball search visibility and inquiry routing — 2026-11-09

## Evidence and scope

This release follows the [buyer decision iteration](SEO_ITERATION_2026-11-09_BUYER_DECISION.md). In the authenticated Search Console export for October 11–November 7, the Spanish volleyball teamwear page had 85 impressions, no clicks and average position 2.98. The English volleyball uniforms page appeared among the crawled/not-indexed examples in the November 6 indexing report (last crawl October 29). These observations identify improvement candidates; neither proves the cause of low clicks or exclusion.

The current site-wide baseline remains 500 indexed and 418 not indexed, reported by Google on November 6. It predates this release. No indexing, traffic or inquiry increase is attributed to these changes before new data is available.

## Changes

- Separated the two page intents: custom match uniforms and libero jerseys versus a club or school's full-season teamwear program. Updated titles, descriptions, H1s and matching collection schema; retained canonical URLs.
- Added a concise purchase brief and native GET route selector immediately after each hero. The selector accepts five development stages, including unsure and repeat orders. The existing product explorer now follows this section on explicitly marked pages, keeping the inquiry entry point easy to reach.
- Removed a redundant short specification section from the uniforms page while retaining the detailed garment specification table, eight sample checks, ruleset worksheet and supporting resources. Added descriptive links between the two page roles and to useful sections.
- Fixed product attribution: indoor volleyball uniforms and volleyball season programs previously fell through to “Other custom sportswear.” Both now have explicit values in the home/contact forms and URL-prefill routing. Beach volleyball remains a separate category.
- Added the new content in all five non-English editions. Corrected existing hero/action translations and the shared image-scope paragraph, including misleading translations of match uniforms, lead time, sampling and repeat orders. The shared paragraph correction also improves other localized product pages.
- Updated only the two source pages' substantive editorial dates and their language sitemap entries. The shared JavaScript and stylesheet versions are `20261109-3`; other English pages receive only these cache updates unless explicitly listed above. Added a 96 px scroll margin to quote sections so their controls are not hidden by the fixed header.

## Verification and release

- Static audit: 150 English pages, 147 sitemap URLs, zero errors, zero unreachable indexable pages, maximum crawl depth two.
- Locale audit: 750 pages and 735 sitemap URLs, zero errors. Six schema tests and four crawl/sitemap tests passed.
- Product-routing tests cover both new categories and all five development choices across six languages, including the beach-volleyball boundary. Lead-flow, attribution/consent, receipt and secure-connection regressions passed. `git diff --check` passed.
- Browser QA: English uniforms/OEM and Spanish teamwear/reorder arrived with the correct contact fields; Spanish club/school route retained both product and buyer type. Reviewed Chinese desktop and Spanish 390 px mobile layouts with no horizontal overflow. The quote anchor cleared the fixed header by 96 px. No real lead was submitted.
- Corrected 108 existing Spanish teamwear body strings in addition to the new multilingual content. Shared translation improvements also affect other Spanish pages and navigation.
- Change manifest: 486 HTML files with content changes, 414 with shared-asset cache updates only, two shared assets and two sitemaps. Artifact: `outputs/volleyball-changed-files.json`.
- Reviewed screenshot: `outputs/volleyball-quote-2026-11-09.png`.
- Deployment package: 1,865 regular files, zero directory entries or internal/private paths.

- Production deployment: `dpl_2L1YzyLwtYj6G5q1Ahd4zT1cKXtm`; Vercel returned Ready and aliased https://glorystarwears.com .
- Deployment URL: https://glorystarwear-f7y4ygs5f-glorystarpack-s-projects.vercel.app .
- Previous release / rollback baseline: `dpl_EJWyrTvGairhHnFY6bfZz9h7d1U7`.

- Google URL Inspection confirmed the English uniforms page remains crawled/not indexed, last crawled October 29 at 13:21:34. Crawl and indexing are allowed, the fetch succeeded, and the declared and Google-selected canonical match. This does not establish why Google excluded the page.
- A single new indexing request for that page reached Google's live-test step, then returned “daily quota exceeded.” It was not accepted into the queue. The Spanish teamwear update request was therefore not attempted after this limit; both remain pending for a later session when quota is available.
- The two sitemaps had already been successfully submitted earlier today. Their deployed content is updated; no duplicate sitemap submission or quota retry was made.

- Production verification: 184 checks passed, with 180 files byte-identical to reviewed local source and four private/missing paths returning 404. Coverage includes both volleyball pages, home/contact forms, beach-volleyball boundaries and FAQ cache references in all six languages, both versioned assets, both sitemaps and additional product pages. This is a representative live check, not a claim that every published route was fetched. Artifact: `outputs/volleyball-live-check-20261109.json`.
- The first broad live-check attempt encountered a transient TLS connection reset. Completed checks were retained; the final focused verification added bounded transport retries and finished with zero errors.
- IndexNow accepted the 12 updated volleyball product URLs across six languages after live verification. IndexNow is separate from Google and does not confirm indexing.
- Production screenshot: `outputs/volleyball-live-quote-2026-11-09.png`.

## Follow-up measurement

Compare equal reporting windows after Google recrawls the pages: Spanish teamwear impressions, clicks and CTR; English uniforms URL Inspection state; route selections separately from confirmed lead submissions. Do not count a selected route, download or contact click as a submitted inquiry. Google controls recrawl and indexing timing.

## References

- [Google people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content): useful decision support and clear, accurate content.
- [Google crawlable links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable): descriptive internal links to relevant content.
