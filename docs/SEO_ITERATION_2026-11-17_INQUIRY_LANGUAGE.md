# Inquiry interaction language and Chinese buying terminology — 2026-11-17

## Evidence and changes

This follows the [multilingual content coverage release](SEO_ITERATION_2026-11-17_LANGUAGE_COVERAGE.md). Its static-text checks did not cover English strings created by the shared browser script. Actual contact-page review found untranslated analytics explanations, selected-product panels, planning guidance, file feedback and channel-opening messages. It also exposed incorrect Chinese product options, including football kits, yoga leggings and low-MOQ launch planning.

- Reviewed 54 runtime translation keys in French, Spanish, Portuguese, Russian and Simplified Chinese: 270 language entries. These cover analytics consent explanations, skip/quick-action accessibility labels, context counts, selected-product management, planning prompts and progress, file validation and transfer guidance, and WhatsApp/email/share feedback. Fifty-three keys are new; the existing `file_error` translations now explain unsupported device sharing instead of incorrectly describing file-count limits. The existing translated copy confirmation is reused.
- Corrected Chinese product and service labels in the existing inquiry selector, together with contact-page quotation, sample, reorder, delivery and responsibility explanations, description metadata and image/accessibility text. Shared Chinese product-navigation and footer terminology also receives a focused correction. Product option **values** remain stable for routing, analytics and the receiver.
- Fixed stale readiness feedback after a buyer type automatically suggests a product. Both required-field progress and project-context guidance now refresh from that selected product in the same interaction.
- Clarified that additional project details are optional while the existing required fields still apply. Selected files are not described as uploaded; opening an email client, a chat or a device share menu is not reported as confirmed receipt. No minimum, delivery-time, pricing or production claim was invented.
- Extended the locale audit to validate all 233 runtime UI entries in every generated edition, the 108 literal runtime keys and their substitution slots. Missing/stale payload text or a lost `{completed}`, `{name}` or other required slot fails the audit.

The visible language work supports usability and consistent language identification; it is not a claim that every older translated page has received a full proofread. [Google's multilingual guidance](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites#make-sure-the-page-language-is-obvious) describes the role of visible language. [Google's AI guidance](https://developers.google.com/search/docs/appearance/ai-features) continues to apply ordinary indexing and SEO fundamentals rather than a special AI schema requirement.

## Crawl and measurement boundaries

- Script cache version: `20261117-5`. The 750 generated editions contain updated runtime dictionaries; the 150 English files receive only the cache-version change. English page copy, stylesheet and English sitemap are unchanged.
- Only the substantively reviewed Chinese contact page receives an explicit November 17 editorial revision. Shared navigation/runtime updates do not reset all sitemap dates. Existing canonical, hreflang, route and noindex decisions remain intact.
- No new Google inspection acceptance, indexed-page count, organic-traffic change or inquiry gain was measured in this iteration. The last verified November 16 site overview remains 475 indexed/443 not indexed; it is not a post-release result. The separate read-only secure-form database baseline from the preceding release remains zero stored records and excludes WhatsApp/email.
- Backend contracts, required fields, consent handling and server-confirmed receipt behavior are unchanged. No real inquiry, CAPTCHA response, outbound message or production test notification was sent.

## Verification

- Static audit: 150 source pages, 147 sitemap URLs, zero errors; no orphaned indexable pages and maximum crawl depth two.
- Locale audit: 750 editions/735 language sitemap URLs, zero errors, all 233 runtime entries present; unchanged long English passages remain zero across all five editions.
- Two in-memory regressions remove a required runtime translation or its count substitution. Both are rejected without mutating a deployed page.
- Fifteen localized file-error branches pass across five languages (too many files, unsupported type and combined size). Ten valid/empty-file cases pass. Existing product-routing, analytics consent/attribution, secure-connection recovery, receipt, lead-flow and syntax checks pass. Six crawl/date and six schema tests pass.
- Browser checks confirm the Chinese option corrections, localized privacy explanation, buyer-suggestion readiness synchronization, and a real product-page shortlist click leading to the contact form with the correct product/category. Five mobile language forms retain the running category and render their own guidance. The expanded Russian guidance has no horizontal overflow at 390 px; its quantity prompt opens the correct disclosure and focuses the quantity field.
- Deployment package inspection confirms 1,865 regular public files and excludes internal documentation, reports, scripts, receiver code/state and environment files.

## Publication

- Deployment `dpl_3PA7EMpVP4x2zXMGAH8unJHguqzx` is Ready and aliased to https://glorystarwears.com . Deployment URL: https://glorystarwear-cnwoume2o-glorystarpack-s-projects.vercel.app . Remote extraction also confirms the 1,865 public files.
- All 177 final live checks pass: every Chinese page, six-language home/contact/running entry paths, shared runtime/style/crawl files, two existing CSV resources and private/unknown-path 404 probes. Expected public responses match workspace source bytes; version `20261117-5`, canonical URLs and reviewed product identities match. The quality-service links still retain their category context.
- `/api/lead` returns HTTP 200 and `configured: true`; the independent receiver health endpoint returns HTTP 200. These remain availability checks, not an end-to-end inquiry or notification test.
- Production browser QA confirms a real shortlist interaction reaches Chinese contact with `Running wear`, a localized selected-product count and readable file/planning guidance. At 390 px and 1440 px the checked views have no horizontal overflow. The secure submit button is available. No inquiry was submitted and no CAPTCHA was completed.
- Final screenshot: `outputs/runtime-inquiry-live-20261117.jpg`. The temporary viewport override was reset and the final production contact page remains open. The owned local preview server was stopped.
- IndexNow accepts the single substantively updated Chinese contact canonical URL. This is notification to participating engines, separate from Google. No Google submission acceptance or post-release ranking, index or conversion increase is claimed.

Artifacts: `outputs/runtime-inquiry-{static,locale}-audit-20261117.json`, `runtime-inquiry-payload-guard-20261117.json`, `runtime-inquiry-file-guard-20261117.json`, `runtime-inquiry-browser-local-20261117.json`, the change/deploy manifests, test output and `runtime-inquiry-live-check-20261117.json`. Shared UI changes and selected terminology corrections do not imply a complete native-language review of the remaining site.
