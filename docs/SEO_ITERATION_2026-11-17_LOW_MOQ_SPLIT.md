# Low-MOQ quantity planning and inquiry entry — 2026-11-17

## Evidence and scope

The verified site-wide Search Console export in `outputs/gsc-performance-28d-20261109.json` covers October 11–November 7, not this release. The English low-MOQ landing page had 42 impressions, one click and an average position of 11.52. This is a small historical sample that supports reviewing an existing commercial entry page; it does not establish current demand or an uplift.

The page already explained procurement routes and linked to the contact page. It lacked the fixed-category introductory routing form used by other commercial pages, leaving shared header/menu/mobile contact actions generic. Its quantity discussion also lacked a concrete numerical comparison connected to the existing collection brief.

## Changes

- Added the existing native GET routing form near the start of `low-moq-sportswear-manufacturer.html`, with hidden `product=low_moq` and the existing five development choices. The primary hero action reaches this section. Existing shared routing can now carry the low-MOQ category from header/menu/mobile actions, while the native form carries both category and development route to the localized contact form.
- Added an explicitly illustrative 240-piece comparison: one style × two colors × four sizes produces two style-color groups and eight size SKUs; three styles × four colors × four sizes produces twelve groups and 48 size SKUs. Group totals are 120 and 20 pieces respectively. The text explains the all-sizes assumption and an uneven 20/40/40/20 example. These are planning calculations, not advertised minimums, size-ratio recommendations, stock, capacity or production commitments.
- Explained how component minimums apply to styles, colors, fabric lots, decoration, labels and packaging. Shared materials do not by themselves establish feasibility.
- Connected the example to the existing English `sportswear-collection-development-brief.csv`, with a native download link and resource-download identifier. Verified the actual `style_code`, `color_code`, `planned_units_by_style_color`, `size_breakdown_reference` and `dependency_or_open_question` fields. Instructions distinguish a style-color total from a separate detailed size file and require removal of the illustrative row.
- Added a contextual return link from the existing MOQ guide to the comparison. Updated landing-page meta/OG/WebPage descriptions in all six editions, retaining the existing title and H1. The materially updated landing page has `dateModified` and sitemap `lastmod` of November 17; the guide's editorial date remains unchanged for its minor link edit.
- Reviewed 31 English copy entries and 155 translations across French, Spanish, Portuguese, Russian and Simplified Chinese. Rebuilt all 750 locale editions; exactly 12 HTML files changed, representing two pages in six languages. Shared script version remains `20261117-8`; JS, CSS, API, receiving service and form requirements are unchanged.

The useful comparison and crawlable contextual links follow [Google's current AI optimization guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) and [link guidance](https://developers.google.com/search/docs/crawling-indexing/links-crawlable). There is no special AI recommendation guarantee, new AI file, extra FAQ schema or fabricated business evidence. The existing five FAQs remain unchanged.

## Verification

- Static audit: 150 English HTML pages, 147 English sitemap URLs, no crawl orphans, maximum crawl depth two, zero errors.
- Locale audit: 750 editions, 735 localized sitemap URLs, zero errors and zero tracked long English copy leaks across the five locales. This is scoped copy coverage, not a full linguistic audit of older content.
- Crawl-route and localized-schema regression suites pass; product routing and `git diff --check` pass.
- Six-edition content checks validate arithmetic, actual CSV fields, category token, contextual guide anchor and description agreement. Both table rows, the unchanged five-FAQ count and the landing page's modified date are checked.
- Local browser QA: the desktop English native form carries `low_moq` and `light_custom` to selected contact values. At 390 × 844, all five locale editions have no document overflow; the 760-pixel table scrolls inside its 349-pixel labeled region. French native continuation carries `low_moq` and `odm` to the correct selected values.
- No real inquiry, CAPTCHA solution, customer notification or outbound message is sent. Availability checks and routing tests do not prove delivery of a real inquiry, analytics ingestion or higher conversion.

An initial live check exposed a stale Open Graph description and a verifier expression that did not accept multiline meta tags. The descriptions were corrected at the English source, regenerated for all five locales and rechecked against both the search description and WebPage schema. The final live verifier accepts multiline tags and explicitly requires all three descriptions to agree. The metadata correction does not change the visible content captured in browser QA.

## Publication

- Final deployment `dpl_C1h8sK659ZxoEELkpwt8ouxPdsrx` is Ready and aliased to https://glorystarwears.com . Deployment URL: https://glorystarwear-4zzyoly9d-glorystarpack-s-projects.vercel.app . The earlier intermediate deployment was superseded after correcting the Open Graph descriptions.
- Package inspection verifies 1,865 regular public files and matching source hashes. Vercel confirms extraction of 1,865 deployment files. Internal documents, outputs, scripts, Worker state and environment files remain excluded.
- All 48 final live checks pass, including all 12 changed pages, six-edition home/contact/quality/esports regressions, shared assets, both sitemaps, robots, the collection/fabric CSV resources and private/unknown-path 404 probes. Every public file checked matches local reviewed bytes. Landing-page meta, Open Graph and WebPage descriptions agree in all six languages.
- `/api/lead` returns HTTP 200 and `configured: true`; the receiving-service health endpoint returns HTTP 200. These verify availability, not delivery of a real inquiry.
- Production browser QA at 390 × 844 confirms the French native continuation selects `Low MOQ launch planning` and `ODM from references and requirements`, with no horizontal document overflow. Desktop QA confirms the Chinese comparison, disclosure and rooted CSV link. Screenshot: `outputs/low-moq-split-live-20261117.jpg`; route evidence: `outputs/low-moq-split-browser-live-20261117.json`. Temporary viewport overrides were reset and the owned preview server was stopped.
- IndexNow accepted notification of the six substantively changed landing-page canonical URLs. This is not a Google indexing request or proof of inclusion by any search engine. The guide's minor contextual-link edit was not separately notified. No new Google inspection/request acceptance was verified.

Artifacts: `outputs/low-moq-split-{before,source-before,change-manifest,content-check,static-audit,locale-audit,mobile-check,local-route,package-check,deploy-manifest,live-check,browser-live,publication}-20261117.json`, reviewed copy TSV, local regression logs and `outputs/low-moq-split-indexnow-20261117.txt`.

Google indexing, traffic, AI citations and inquiry growth remain unmeasured for this release. The next meaningful comparison needs a newer Search Console reporting window and actual inquiry-event/qualified-lead data. Do not reinterpret old visibility or the November 17 secure-form aggregate snapshot as a result of this content change.
