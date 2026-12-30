# Site-wide product routing and localized buying controls — 2026-11-17

## Evidence and scope

This follows the [product-brief release](SEO_ITERATION_2026-11-16_PRODUCT_BRIEFS.md). That release's accepted Google compression-page request is not resubmitted. The latest verified site-wide overview remains 475 indexed/443 not indexed; the latest page-filtered AQL snapshot covers October 18–November 14. Implementation and browser QA were prepared on November 16; production publication is on November 17. No new traffic or indexing increase is inferred between these adjacent releases.

Source review identified two conversion defects: several existing category labels had no query-prefill token, and existing header/mobile-menu actions were not updated by the earlier code that only created missing actions. Thus fixing the bottom bar on pages with a brief form did not cover the existing mobile-menu button or the wider product catalog.

The product explorer also exposed English controls in translated pages and five repeated missing-evidence rows before buyers reached other content. This release improves that shared interface while retaining the media limitations and evidence requirements.

## Changes

- Added query-token mappings for 13 existing broad categories. No new contact-form product options or backend changes were required.
- Added product context to 154 existing quote links on 78 English product pages and regenerated their language editions. Existing explicit product selections, buyer-specific query strings, downloads and other channels remain intact.
- Synchronize existing header, mobile-menu and bottom-bar actions with the page's fixed category or product taxonomy. The helper does not use browser storage. General hubs retain their general inquiry route; contact-page actions retain their form anchor.
- Added 60 reviewed runtime UI strings in French, Spanish, Portuguese, Russian and Simplified Chinese. These cover buyer profiles, quote actions, gallery controls, evidence labels and shortlist counts/actions/status. Product-group analytics identifiers remain based on stable English section keys.
- Corrected eight shared product terms, including sports bras and high-waist leggings, in all five language maps. Existing body copy outside these terms has not been fully reviewed.
- Put the five evidence-view slots behind a native disclosure. The evidence heading, link and illustration disclosure remain visible, and the full evidence requirements remain available when expanded. No verified photos, stock, capacity or customer records were invented.
- Fixed all three shared runtime download URLs to use the root `/assets/downloads/` path. Two representative Spanish legacy paths were verified returning 404 on production. Added ten exact permanent redirects for the remaining five-language planner/brief aliases; the five roster aliases already existed. Redirects target actual files and do not mask unknown paths.
- Script version: `20261117-1`. No stylesheet changes, new pages or downloads. Source and language sitemap bytes and editorial dates remain unchanged because this iteration changes routing and interface text.

## Verification

- Static audit: 150 English pages, 147 sitemap URLs, no unreachable indexable pages, maximum crawl depth two, zero errors.
- Locale audit: 750 pages and 735 localized sitemap URLs, zero errors.
- Product-routing tests exercise 19 representative categories in six languages, existing header/mobile actions, explicit selections and foreign channels. Every static product quote link in all six editions is checked against supported contact options. Lead flow, attribution/consent, receipt and secure-connection regressions passed; six schema and four crawl/sitemap tests passed. JavaScript syntax and whitespace checks passed.
- Browser QA: Spanish desktop product references, evidence expansion, gallery switching, translated shortlist add/count/remove controls and established-brand/Yoga Wear inquiry; Chinese mobile menu/Training Wear; French mobile bottom-bar/baseball-softball teamwear. All selected categories and the checked buyer profile reached the contact form. Checked 1440 px and 390 px layouts had no horizontal overflow.
- Preview proof: `outputs/site-routing-preview-20261116.jpg`. No real inquiry was submitted.

- The initial interface publication was `dpl_GmUmCxg6m54NVnEhmyeRM8wFfxtH`. Live verification then identified the pre-existing download-path defect above; the final publication includes its repair.
- Previous verified release before this iteration: `dpl_5Ry534DoCw7DkrzcykRdH9rTpRW7`.
- On November 17, Google URL Inspection still reported the compression page crawled/not indexed. Its already accepted November 16 request was not repeated.

- Final deployment: `dpl_29oEgPAvGwWMQcVqZNZzLFNLtTtu`, Ready and aliased to https://glorystarwears.com . Deployment URL: https://glorystarwear-de96sth8o-glorystarpack-s-projects.vercel.app . Remote extraction confirmed 1,865 files.
- Change manifest: 828 HTML pages with content/interface changes, 72 with only the cache-version update, one shared script and redirect configuration. Artifacts prepared during implementation retain November 16 filenames; the final manifest is `outputs/site-routing-changed-files-20261117.json`.

- Production verification: 119 checks passed with zero errors, covering 13 broad product categories in all six languages, home/contact pages, the versioned script, styles, robots, both unchanged sitemaps, three real CSV files, priority English products and four private/internal/unknown 404 probes. All expected 200 responses matched reviewed source bytes; all 15 legacy download paths returned permanent redirects to the actual shared files.
- `/api/lead` availability returned HTTP 200 and `configured: true`. No production inquiry, sales notification or qualified lead was created for testing.
- Production browser QA confirmed the root-level Spanish CSV link, product-prefilled header, and translated shortlist add/remove/count/status transitions. Proof: `outputs/site-routing-live-20261117.jpg`.

- IndexNow accepted the 78 verified canonical URLs representing 13 product categories across six languages. This is a change notification, separate from Google crawling and indexing. Artifact: `outputs/site-routing-indexnow-20261117.json`.

- Google URL Inspection showed the track-and-field page crawled/not indexed. One indexing request was attempted after the reviewed page was live. No verifiable acceptance confirmation was observed: the native accessibility representation continued to show a live test while the later screenshot showed the inspection page. The request remains unconfirmed and is not counted as queued or indexed. No repeat request was made. Record: `outputs/track-field-google-request-20261117.json`.
- The temporary preview server was stopped and the reviewed final production page was opened in Codex.

## Follow-up

Review successful product-prefilled inquiries, buyer profile selections, shortlist usage and confirmed leads separately. Check priority product-page crawling/indexing after Google has processed updates; do not treat route clicks or indexing requests as qualified leads or completed indexing.

Source-verified sample, production and QC media and customer-approved cases remain the material evidence gap. The earlier request for their existing location is still pending; independent routing and interface work proceeded without inventing that evidence.
