# Multilingual content coverage and quality-inquiry context — 2026-11-17

## Evidence and scope

This follows the [track and outerwear release](SEO_ITERATION_2026-11-17_EVENT_WEATHER.md). A direct comparison of generated main-content text against its English source found 844 unchanged English text occurrences longer than 90 characters across 214 language pages. These included procurement instructions and quality, evidence, customization, process and collection-discovery passages. Short product-inquiry headings also remained in English.

Inspection also found incorrect product-language metadata, including mistranslated running-apparel descriptions. Localized product labels and concise descriptions were reviewed for the affected 33 product families.

[Google's multilingual guidance](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites#make-sure-the-page-language-is-obvious) explains that visible content informs language identification. This release improves actual content language while retaining the site's separate locale URLs, canonical URLs and hreflang links. It does not infer indexing or traffic growth from a successful build.

## Changes

- Corrected all 844 detected long English-copy occurrences in French, Spanish, Portuguese, Russian and Simplified Chinese. The audit now reports zero for every locale.
- Reviewed 164 product-language editions across 33 families: titles, H1s, primary descriptions, hero summaries and associated metadata. The previously reviewed Spanish training primary identity is retained. Reviewed titles have a maximum of 62 characters including the brand; no target title collisions were found within its locale. No reviewed description exceeds 190 characters.
- Completed the associated procurement introductions and operational labels. Spanish product headings use product-specific wording; the other four editions use a consistent localized inquiry-preparation heading. Source product scope remains available in the existing detailed product sections.
- Translated quality and provenance passages while preserving their actual-project, lot, permission and illustrative-media limits. No factory, customer, certification, production, MOQ, price or delivery evidence was invented.
- Added an independent raw-main-content coverage check to `scripts/audit_locales.py`. It includes campaign sections excluded from the older DOM-parity comparison. Any exact source-English text node longer than 90 characters or untranslated product-inquiry heading now fails in all five editions. The check has no legacy exceptions.
- Added the existing `Quality and inspection planning` option to query-prefill mappings with token `quality`. The quality page's two body links and its existing header/menu/quick actions now carry that topic into contact, in all six editions. No product option, required form field, backend or receipt contract was added.
- Browser review exposed pre-existing quote/inquiry mistranslations after the first publication, including a Chinese quotation button rendered as a textual citation and Fabrics rendered as furniture. The final revision also reviews these product CTA headings/instructions, shared quote/checklist labels and static navigation terminology. The static navigation reuses the reviewed runtime labels; the Chinese brand tagline now describes custom sportswear projects.
- Recorded 214 substantive locale corrections in the editorial registry and retained the four earlier Spanish review dates. Only actual locale edits receive these dates. The English sitemap and stylesheet bytes remain unchanged; the quality page's two English contact links also improve. Script version is `20261117-4`, styles remain `20261109-3`.

These checks cover literal unchanged English passages and the reviewed entry text. They are not a claim that every existing translated sentence, short label or CSS-generated caption has received a native-language proofread.

## Measurement baseline

A read-only aggregate query of the dedicated production `glorystarwear-leads` database returned zero stored inquiries. The last 28 complete Asia/Shanghai days, October 20–November 16, likewise contain zero stored inquiries. This is a secure-form persistence baseline; WhatsApp and email inquiries are outside that database count. No names, email addresses or project messages were queried, printed or exported.

The query is recorded in `outputs/lead-aggregate-20261117.json`. No production test inquiry or notification was sent. The earlier Search Console overview remains a historical baseline; no new Google inspection or indexing acceptance is claimed in this release.

## Verification

- Static audit: 150 English pages/147 sitemap URLs, zero errors, no orphaned indexable pages, maximum crawl depth two. Locale audit: 750 pages/735 language URLs, zero errors and zero unchanged long English passages across all five languages.
- All 164 reviewed product identities match their intended visible H1, hero and description; canonical and Open Graph URLs agree. Reviewed product titles are unique among the indexable pages in each locale.
- Two in-memory regressions restore an English running introduction and a French page's shared English procurement paragraph. Both are rejected by the coverage check; actual workspace bytes remain unchanged.
- Six localized-schema and six crawl/date tests pass. Product routing, including the new quality-service context, passes in six editions. Lead-flow, receipt, secure-connection recovery, attribution/consent, JavaScript syntax and whitespace checks pass.
- Browser QA at 1440 px confirms readable Spanish procurement copy, the corrected Chinese running title/summary and the French quality-page category route. Its contact form selects `Quality and inspection planning`. At 390 px, the Chinese quality quick action selects the same stable service value and the French running title/hero/preparation heading render naturally. These checked layouts have no horizontal overflow.
- Artifacts include `outputs/language-coverage-*-audit-20261117.json`, `outputs/language-product-identity-audit-20261117.json`, the reviewed identity/translation files, and `outputs/language-coverage-guard-check-20261117.json`.

## Publication

- Final deployment: `dpl_D3USm2qYPjg9rooxTSbST8a578xg`, Ready and aliased to https://glorystarwears.com . Deployment URL: https://glorystarwear-81vi392ts-glorystarpack-s-projects.vercel.app . Package inspection and remote extraction confirm exactly 1,865 regular public files. Internal reports, scripts, documentation and receiver state remain excluded.
- The initial language publication was `dpl_GVAowEtShFcY1YwEDsTobK3Yrox4`; its 262 live checks passed before the additional CTA/navigation wording review. The final revision includes that review. Its change manifest contains 647 content-changed HTML files and 253 with only the script-cache update. The English sitemap and stylesheet are byte-identical to their pre-release versions.
- All 662 final production checks pass after the final alias is Ready: every content-changed HTML file, home/contact editions as needed, the script, styles, robots, both sitemaps, two actual CSV resources and five private/internal/unknown-path 404 probes. Expected 200 responses match reviewed source bytes. All 164 reviewed title/H1 pairs match their approved identity records, and quality body actions retain the service query.
- `/api/lead` returns HTTP 200 with `configured: true`; the separate receiver health endpoint returns HTTP 200. These are availability checks. No CAPTCHA, real secure submission or notification was sent for testing.
- Production browser QA verifies version `20261117-4`, the quality-service prefill, corrected Chinese running entry/preparation text, readable navigation and the actual quote CTA. Final proof: `outputs/language-coverage-live-final-20261117.jpg`. The viewport override was reset and the final production page remains open.
- IndexNow accepts 215 canonical URLs: the substantive locale updates plus the English quality page. This is a change notification for participating engines, separate from Google crawling/indexing. No new Google acceptance, indexing, traffic or qualified-inquiry outcome is claimed.

## Follow-up

Compare page/query/country performance over a suitable Search Console reporting window and classify received and qualified inquiries separately from route clicks. Continue native-language review of the remaining older copy and obtain the previously requested verified product, production and QC media. Real evidence and genuine buyer traffic remain necessary for evaluating conversion gains.
