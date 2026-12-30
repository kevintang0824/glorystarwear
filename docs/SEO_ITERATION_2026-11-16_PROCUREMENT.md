# Procurement guides, discovery and inquiry conversion — 2026-11-16

## Evidence and scope

The authenticated Google Search Console overview read on November 16 showed 475 indexed and 443 not-indexed pages, compared with the November 6 report's 500 and 418. The latest overview's underlying report date and exclusion breakdown were not collected. These counts precede this release; the change does not establish a cause. Snapshot: `outputs/google-overview-baseline-20261116.json`.

Windsor Search Console reads remain blocked by the connected-account limit. The latest complete verified performance export remains October 11–November 7 (22 clicks, 3,518 impressions). It must not be described as current-week performance. The November 6 crawled/not-indexed examples included the MOQ, fabric and sample-approval guides, which makes them candidates for improvement rather than proof of a technical indexing block.

## Changes

- Improved three established procurement guides: private-label activewear MOQ, activewear fabric selection and sportswear sample approval. Updated titles and descriptions, added focused buyer-input and next-decision explanations, and provided relevant native GET inquiry routes. Existing detailed guidance, downloads and canonical URLs remain available.
- MOQ and fabric guides retain the specific inquiry category and offer five development stages. The sample guide offers activewear, gym clothing or teamwear with an undecided development route. Downloading the guides still does not require a lead submission.
- Added contextual links from the resource hub to each guide's inquiry section. Updated the three article dates and resource-library date to November 16, including schema and sitemap entries. Other source sitemap dates remain unchanged.
- Kept the gym clothing quote section ahead of the dynamically inserted product explorer and linked the hero action to that section.
- Fixed quick inquiry actions in the mobile menu and bottom bar: when a page provides a fixed product category, links now preserve it in the localized contact URL. The helper does not depend on browser storage. Contact-page actions retain their local form anchor.
- Reviewed the new content in French, Spanish, Portuguese, Russian and Simplified Chinese; corrected the three Chinese direct-answer headings and explanations. Also corrected the MOQ guide's four-route heading and removed unqualified base-style wording in the edited passages.
- Shared script version: `20261116-1`. Stylesheet version remains `20261109-3`.

## Verification

- English static audit: 150 pages, 147 sitemap URLs, zero errors, no unreachable indexable pages, maximum crawl depth two.
- Locale audit: 750 pages and 735 localized sitemap URLs, zero errors.
- Product-routing regressions cover the real native form markup and contact options in all six languages, including the new guide routes and contextual quick links. Lead-flow, attribution/consent, receipt and secure-connection regressions passed. Six locale-schema and four crawl/sitemap tests passed. JavaScript syntax and whitespace checks passed.
- Browser QA: English MOQ/ODM preserved both selected fields; Chinese mobile fabric quick action preselected material testing; Spanish mobile sample/teamwear preselected that category and the undecided route. Checked desktop and 390 px mobile layouts had no horizontal overflow. Gym quote content appears before the dynamic explorer. No production lead was submitted.
- Local preview proof: `outputs/procurement-quote-20261116.jpg`.

## Release and search notification

- Clean deployment manifest verified: 1,865 regular files; no directory entries, internal documentation, scripts, QA artifacts, Worker source or private configuration.
- Google URL Inspection could not be completed unambiguously while the shared native Chrome session was switching among other site properties. No accepted indexing request for this release is claimed. The observed progress/success dialogs belonging to other domains were excluded from the release record.
- Previous verified production release / rollback reference: `dpl_2L1YzyLwtYj6G5q1Ahd4zT1cKXtm`.

- Deployment: `dpl_7uiCZRUgrzx4EyGZYSuJqxgrmt1h`, Ready, aliased to https://glorystarwears.com . Deployment URL: https://glorystarwear-cqqbrukev-glorystarpack-s-projects.vercel.app . Remote extraction confirmed 1,865 files.
- Content change manifest: 30 HTML pages, one shared script and two sitemaps; 870 other HTML pages receive the script cache-version update only. Artifact: `outputs/procurement-changed-files-20261116.json`.

- Production verification: 47 URL checks passed, including all 30 content-edited HTML pages, the shared script, both sitemaps, six localized contact pages with the current script version, stylesheet, robots, and both guide downloads. Four internal/private/unknown paths returned 404. All expected 200 responses matched the local reviewed files byte for byte. Artifact: `outputs/procurement-live-check-20261116.json`.
- The production `/api/lead` availability GET returned HTTP 200 and `configured: true`. This confirms availability/configuration only; it is not proof of a new lead, inbox notification or qualified inquiry.
- IndexNow accepted the 30 changed canonical HTML URLs after verification. This is separate from Google and does not confirm crawling or indexing. Artifact: `outputs/procurement-indexnow-20261116.json`.
- Production proof: `outputs/procurement-live-20261116.jpg`. Task preview server was stopped after verification.

## Follow-up

Recheck the three guides' Google-selected canonical, last crawl and index state. Compare equal search reporting windows for affected pages and queries after recrawl. Track route selections separately from server-confirmed leads and buyer-qualified inquiries. No new indexing, traffic, inquiry or AI-recommendation improvement is claimed by this release.

Real source-verified samples, production images and customer-approved project evidence remain a separate content need; no such evidence was invented or published here.
