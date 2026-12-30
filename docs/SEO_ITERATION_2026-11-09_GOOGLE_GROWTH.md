# Google indexing, organic clicks, and inquiry entry — 2026-11-09

## Authenticated evidence

Windsor reporting was unavailable in the previous iteration. This iteration read the authenticated Google Search Console session for `sc-domain:glorystarwears.com` and downloaded native CSV exports. These figures are a baseline, not a result of today's release.

- Search window: 2026-10-11 through 2026-11-07, Web search. 22 clicks, 3,518 impressions, displayed CTR 0.6%, average position 16.6.
- Page export: AQL guide 1,046 impressions, 0 clicks, position 6.44; private-label gym clothing 508 impressions, 1 click, position 33.27; OEM/ODM guide 155 impressions, 0 clicks, position 17.77.
- The filtered AQL screen displayed 1,050 impressions, 0 clicks, position 6.4, and only two visible query rows (7 impressions). These totals differ slightly from the page export; the visible queries cannot explain the whole page's traffic. No proven cause for low CTR is claimed.
- Index report last updated 2026-10-23: 515 indexed, 402 not indexed. Reasons: 366 discovered/not indexed, 7 crawled/not indexed, 14 alternate canonical URLs, 6 noindex, 6 redirects, 3 not found. The seven crawled/not-indexed entries include two CSV downloads and an RSS feed, rather than seven commercial pages.
- Discovered export: English 28, Spanish 63, French 70, Portuguese 66, Russian 70, Simplified Chinese 69. 338 of 366 are localized URLs.
- Sitemaps both Success: English last read 2026-11-06 with 147 URLs; localized last read 2026-11-01 with 735 URLs.
- Reported 404s: `/products/basketball-uniforms.html`, `/fr/assets/downloads/teamwear-roster-packing-template.csv`, `/ru/assets/downloads/teamwear-roster-packing-template.csv`.

Exports are retained in Downloads as `glorystarwears.com-Performance-on-Search-2026-11-09.zip` and `glorystarwears.com-Coverage-Drilldown-2026-11-09.zip`; parsed data is in ignored `outputs/gsc-performance-28d-20261109.json` and `outputs/gsc-discovered-20261109.json`.

## Changes

- Added permanent redirects for 40 localized homepage/directory aliases to their actual canonical URLs. Checked aliases such as `/fr/products/index.html` and `/zh-cn/resources` previously returned 200 duplicate pages.
- Recovered the old basketball-uniform path to the relevant basketball program, preserving locale. Recovered localized roster-template download paths to the shared English CSV. Unrelated missing URLs retain 404 behavior.
- Localized sitemap entries inherit the maintained English source's substantive editorial date. Builds do not stamp today's date onto every URL; missing or invalid dates are omitted. Noindex pages remain excluded. This dates changes for 735 existing localized URLs without adding URLs.
- Updated the AQL guide's title, description, headline, template explanation, and inquiry entry in six languages. The existing free English CSV is accurately described as 15 checklist rows and 12 columns, with no signup. The page explains that it does not calculate sample sizes or reproduce ISO tables.
- Added category-specific native GET routes to the localized contact form, preserving product and source context. No submission or analytics JavaScript changed.
- Updated the AQL visible date, Article schema, matching FAQ answers, and sitemap date. Other English editorial dates remain unchanged.

## Validation

- Four crawl-route regression tests cover canonical aliases, relevant legacy destinations, final sitemap URLs, and reproducible source dates with missing/invalid handling.
- Product routing covers all six editions, including the AQL entry; six locale-schema tests passed. Static and locale audits passed with zero errors: 150 English pages and 750 translated pages.
- Desktop and 390 px mobile browser checks: English teamwear and Chinese private-label selections prefilled the correct localized form. No horizontal overflow on the checked mobile page.
- Downloaded the CSV through its visible link; verified byte equality with source, 15 rows, and 12 columns. No live inquiry was submitted for QA.
- Screenshot: `outputs/google-growth-aql-2026-11-09.jpg`.

## References

- [Google: permanent redirects](https://developers.google.com/search/docs/crawling-indexing/301-redirects) — consolidate alternative or moved URLs to relevant canonical destinations.
- [Google: sitemap dates](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) — significant-update dates, not build timestamps.
- [Google: recrawl requests](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl) — requests do not guarantee indexing; repeated requests do not accelerate a URL.
- [ISO 2859-1:2026](https://www.iso.org/standard/2859-1) — verified the existing edition reference; no licensed tables were reproduced.

## Release and Search Console

Prior production: `dpl_2jgNtkg1ALz8LaaQGGLrm6JFkZzM`.

- Production deployment: `dpl_C6r4oeyVG8Y7FHviGBxXDtZgR3Bm`, https://glorystarwear-7vo6pjc9h-glorystarpack-s-projects.vercel.app , aliased to https://glorystarwears.com . Upload manifest: 1,865 files, zero directory entries, no internal or QA files.
- 102 production checks passed, including all 58 non-host redirect rules and their destination content, the six AQL pages, both sitemaps, CSV download, and configured lead endpoint. Unknown pages, QA export paths, and Worker development configuration return 404. Results: `outputs/google-growth-live-check-20261109.json`.
- Both sitemaps were submitted once in Search Console after release. The UI confirmed success and last-read dates of 2026-11-09, with 147 English and 735 localized URLs. Screenshot: `outputs/google-sitemaps-success-2026-11-09.png`.
- URL Inspection confirmed the English AQL guide was already indexed. After the substantive update, one recrawl request succeeded and Google confirmed it was added to the priority crawl queue. Screenshot: `outputs/google-aql-indexing-request-2026-11-09.png`. This is not evidence that Google has indexed the new version yet.
- IndexNow accepted the six changed AQL URLs as a supplementary notification; the Google actions above were performed directly in Search Console.
- After confirming all three reported broken URLs redirect to their relevant live destinations, started the 404 validation once. Search Console displayed “Validation started” with start date 2026-11-09. Google's subsequent validation is pending; the historical 404 count has not yet been cleared.
- Saved a compact comparison baseline in `outputs/google-search-baseline-20261109.csv`. No post-release traffic or lead uplift is claimed. Compare equivalent reporting windows after Google recrawls; keep successful website submissions distinct from downloads and WhatsApp clicks.
