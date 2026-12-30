# Esports jersey search intent and inquiry routing — 2026-11-17

## Evidence and scope

This follows the [inquiry-language release](SEO_ITERATION_2026-11-17_INQUIRY_LANGUAGE.md). The verified Search Console export read November 9, covering October 11–November 7, includes the English esports product page with 55 impressions, one click and average position 30.47; the Russian edition has 28 impressions, one click and position 6.54. These small historical samples support reviewing the existing pages, not a current demand forecast or a claimed optimization result.

Inspection found a concrete conversion gap: esports links selected `Other custom sportswear`. The page also contained a generic procurement block, awkward Russian buying terminology, and four visible answers but only three FAQ schema entries.

The content work follows Google's [helpful-content guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) and [crawlable-link guidance](https://developers.google.com/search/docs/crawling-indexing/links-crawlable): add useful product decisions and contextual, descriptive HTML links on existing pages. No new product pages or supposed AI-ranking markup were created.

## Changes

- Added an esports-specific direct answer and an early native GET inquiry route. A buyer can choose the existing light-custom, ODM, OEM, reorder or unsure starting point without first completing a tech pack.
- Replaced the generic procurement block with a four-row comparison of player, staff/creator, fan-store and reorder records. Added exact gamertag character/length proofs, sponsor-layout versions, seated-fit sample checks and packing decisions. The English main text grows from 662 to 1,177 words through these concrete additions and replacements.
- Reused the existing teamwear roster CSV. The instructions identify its actual `player_id`, `display_name`, `artwork_version`, `pack_id` and `player_number` fields, require deleting its illustrative row and distinguish planning from artwork/order approval. No new download, fabricated roster or customer example was added.
- Rewrote and synchronized six visible questions with six FAQ schema entries: team versus retail groups, name/sponsor approval, one-piece/MOQ assumptions, decoration selection, quotation inputs and reorder controls. FAQ markup is kept consistent with the visible page; this is not a promise of a Google rich result.
- Added two contextual links to esports jerseys from the fan-merchandise page and roster guide, inherited by the five language editions. These connect browsing and operational guidance to the product's specific inquiry route.
- Added `esports_jerseys` → `Custom esports jerseys` and the corresponding option to both existing home/contact selectors in all six editions. There are now 66 options including the placeholder. Header/menu/mobile actions, body links, product-reference actions and the native continuation use the exact category. The receiving contract and required inquiry fields do not change.
- Reviewed 62 copy entries across five languages (310 translation entries) and corrected 30 additional Russian body entries. The Russian body now uses natural terminology for jersey ranges, sponsor artwork, fit, labels, packing and creator releases. Shared-label corrections can appear on other Russian pages; they do not constitute a complete review of those pages.
- Retained the accurate existing title/H1 and canonical URLs. Revised the esports descriptions, CollectionPage `dateModified` and its source sitemap date to November 17. Language sitemap dates follow that substantive source update. The two new context links and shared cache changes do not reset all page dates.
- Script version is `20261117-6`; the stylesheet is unchanged. No new public page, image, CSV, schema product offer, MOQ number, turnaround promise or verified factory/customer evidence was invented.

## Verification

- Static and locale audits cover 150 English pages and 750 generated editions, including canonical/hreflang, source/sitemap routes, option parity and runtime UI. Maximum source crawl depth remains two with no orphaned indexable pages.
- Six-edition content checks verify all six visible/schema question-answer pairs, the four table rows, translated metadata, the exact inquiry token, translated option labels and both contextual inbound links.
- Product routing tests now require the exact esports category in all six language paths. Existing consent/attribution, secure-connection recovery, receipt and lead-flow tests pass. Six crawl/date and six localized-schema tests pass. Tests do not submit a real inquiry.
- Desktop browser QA verifies the native order form precedes the runtime explorer and continues with `esports_jerseys` plus ODM, selecting `Custom esports jerseys` and `ODM from references and requirements` at contact. At 390 px, the Russian table scrolls within its labeled region without page overflow; the French product CTA selects `Maillots esport personnalisés` on contact, with all 66 options intact.

## Publication and measurement

- Deployment `dpl_8rEtkr15h6o1zTTZssuC13Wztd3w` is Ready and aliased to https://glorystarwears.com . Deployment URL: https://glorystarwear-cxml4qrv5-glorystarpack-s-projects.vercel.app . Both package inspection and remote extraction confirm 1,865 regular public files, excluding internal reports, documentation, scripts, worker state and environment files.
- The change manifest contains 71 HTML files with content changes and 829 with only a script-cache change. The 71 include the product/context/contact editions and incidental shared Russian terminology corrections. The stylesheet is byte-identical to the previous release.
- All 87 final live checks pass after the alias is Ready: every content-changed HTML file, four unchanged-content regressions, shared script/style/robots/sitemaps, two existing CSV resources and private/unknown-path 404 probes. Public files match source bytes, canonical URLs agree, all six esports editions have the exact category and six FAQ entries, and their CollectionPage modification date is November 17.
- `/api/lead` returns HTTP 200 and `configured: true`; the independent receiver health endpoint returns HTTP 200. These confirm availability, not an end-to-end production inquiry or notification.
- Production browser QA confirms version `20261117-6`, the existing roster download route, six visible questions, the exact header category and a native OEM continuation selecting `Custom esports jerseys` plus `OEM from our tech pack` on contact. Its 66 options remain intact. The final Chinese table renders all four rows without horizontal page overflow. No real inquiry, CAPTCHA completion or outbound message was sent.
- Final screenshot: `outputs/esports-live-20261117.jpg`. Temporary viewport settings were reset, the final production page remains open and the owned local server was stopped.
- IndexNow accepted 18 canonical URLs: the esports product, fan-merchandise context and roster-guide context in six editions. This is notification to participating engines, separate from Google. No Google URL-inspection acceptance or new indexed/traffic/inquiry count was measured.

Artifacts include `outputs/esports-search-baseline-20261117.json`, source/change/deploy manifests, reviewed copy tables, `esports-{static,locale}-audit-20261117.json`, `esports-content-check-20261117.json`, crawl/schema output, `esports-live-check-20261117.json` and the IndexNow receipt. New Google indexing, organic traffic and inquiry outcomes require subsequent Search Console and real receipt evidence; existing site and secure-form snapshots remain historical baselines.
