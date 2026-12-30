# Spanish buying-page quality and editorial dates — 2026-11-17

## Evidence and scope

This follows the [site-routing release](SEO_ITERATION_2026-11-17_SITE_ROUTING.md). Source inspection found substantial Spanish mistranslations on existing gym, yoga and training landing pages: gym clothing was called swimwear in a breadcrumb, product construction terms changed meaning, and a full training procurement section remained in English. Contact options and submission labels also contained literal translations unrelated to a commercial inquiry. These are observed content and conversion defects; this release does not infer Spanish keyword demand from English-page impressions.

The four main-content reviews are `/es/products/private-label-gym-clothing.html`, `/es/products/yoga-wear.html`, `/es/products/training-wear.html` and `/es/contact.html`. Shared Spanish navigation, footer, product labels and form terms also improve the other Spanish pages. Those other pages have **not** received a complete body-copy review.

The latest verified Google overview before this release remains 475 indexed and 443 not indexed. No new traffic, ranking, qualified-lead or indexing increase is claimed from publishing these edits.

## Changes

- Reviewed the existing Spanish product descriptions, white-label/private-label/OEM distinctions, fabric and fit decisions, sample approvals, FAQs, internal-link labels and inquiry actions. Preserved the English product scope, project-specific commercial confirmation and illustrative-media disclosures.
- Rewrote titles and search descriptions for all four reviewed pages. Titles are 55–65 characters including the brand; descriptions are 154–161 characters. H1, Open Graph copy, page descriptions and visible FAQ-derived schema use the reviewed terminology.
- Corrected Spanish product options, form labels, optional-detail instructions, consent wording, submission actions and next-step descriptions. Machine-readable option values, required inputs, receiving endpoints and receipt rules remain unchanged. The form accurately explains that secure submission records filenames, not file attachments.
- Reviewed shared Spanish header/menu and footer labels. Gym-clothing CSV download copy explicitly states that the actual workbook is in English; no unavailable translated download is advertised.
- The persisted map contains 504 changed Spanish entries used by the English source. These update shared text on 150 Spanish editions; the other 750 HTML files change only their shared-script cache version, verified against the before-release hashes.
- Added `scripts/locales/reviewed-lastmods.json`. A locale may now record an explicit editorial review date. The generator uses the later valid source or locale-review date for that edition's sitemap entry and current page schema; it never uses the execution clock. The four fully reviewed Spanish pages have November 17 dates. The English sitemap and other language dates are unchanged.
- Fixed two shared runtime localization gaps: translated illustrative-image descriptions no longer receive a duplicate English prefix, and failed secure submissions use the existing localized error message while keeping unconfirmed inquiries unreceived.
- Shared script version: `20261117-2`; stylesheet unchanged at `20261109-3`. No new landing pages, product options, downloads, stock, certificates, customer stories or commercial guarantees were created.

Accurate significant-update dates follow [Google's sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap#additional-notes-about-xml-sitemaps). Four locale-specific dates describe the substantive reviews; shared label edits do not refresh all language timestamps.

## Verification

- English audit: 150 pages, 147 sitemap URLs, zero errors, no orphaned indexable pages, maximum crawl depth two. Locale audit: 750 pages, 735 localized sitemap URLs, zero errors.
- Six localized-schema tests and six crawl/date tests passed. Added coverage verifies that a Spanish review does not refresh other editions, a later source update wins, and nested linked pages retain their own schema dates.
- Product routing in all six languages, lead flow, receipt handling, secure-connection recovery, attribution/consent, JavaScript syntax and whitespace checks passed.
- Browser QA at 1440 px: gym-clothing development choice `oem` and category arrive at the Spanish contact form; corrected option labels and file instructions are visible. At 390 px: Yoga Wear bottom-bar action selects `Yoga wear` / `Ropa de yoga`; training page has the Spanish procurement section and correct inquiry route. No horizontal overflow or console errors in these checks. No inquiry or sales notification was submitted.
- Review/change artifacts: `outputs/es-quality-reviewed-strings-20261117.json`, `outputs/es-quality-change-manifest-20261117.json`, and the two `es-quality-*-audit-20261117.json` reports.

## Publication

- Deployment `dpl_8wiD6FHd1sv2qxTCMTw2cps5dAx8` is Ready and aliased to https://glorystarwears.com . Deployment URL: https://glorystarwear-naah6p9a1-glorystarpack-s-projects.vercel.app . The reviewed archive contained exactly 1,865 regular public files; internal documentation, scripts, reports and receiver state remain excluded.
- All 164 live checks passed with zero errors: 147 Spanish indexable URLs, contact pages in the other five editions, script/styles/robots/both sitemaps, two actual CSV downloads, and five private/internal/unknown-path 404 probes. Expected 200 responses match reviewed source bytes. The four reviewed page schemas expose Spanish and the November 17 revision date. `/api/lead` returned HTTP 200 and `configured: true`.
- Production browser QA confirmed the reviewed gym title, single Spanish illustrative-image description, cache version and absence of horizontal overflow. Choosing OEM led to the Spanish inquiry form with `Private label gym clothing` and `OEM from our tech pack` correctly selected and naturally labeled in Spanish. No real inquiry was submitted. Screenshot: `outputs/es-quality-live-20261117.jpg`.
- IndexNow accepted the four canonical reviewed-page URLs. This is a change notification to participating engines, separate from Google crawling/indexing. The already submitted Google sitemap remains in place with the four accurate Spanish dates. No new Google acceptance or indexing outcome is claimed in this release.
- Temporary responsive viewport settings were reset. The production inquiry page remains open as the reviewed result.

## Follow-up

Measure non-brand clicks, impressions, CTR and confirmed inquiries for these Spanish landing pages over a comparable reporting window. Keep contact-intent clicks separate from received and qualified leads. Continue native-language review of the remaining bodies and collect the previously requested real sample, production and QC evidence; no verified media has been supplied in this turn.
