# Google, AI and inquiry-source attribution — 2026-11-17

## Problem and evidence

After the [esports product release](SEO_ITERATION_2026-11-17_ESPORTS.md), source-code inspection and reproducible tests found several measurement defects:

- Google's Android search-app referrer was classified as a generic referral.
- A broad Google-domain regex accepted lookalike domains and unrelated Google-service subdomains.
- An unrecognized, explicitly tagged campaign could borrow the browser's Google or AI referrer and appear to be organic/AI traffic.
- Substring matches treated arbitrary campaign names containing an AI brand as an AI source, while some exact known AI names were missed.
- Self-referrals could be reported as external referrals. Some paid-social/display tags could be treated as organic social, and an unspecified paid platform could be incorrectly labeled Microsoft Ads.

[Google's traffic-identification guidance](https://developers.google.com/search/docs/monitor-debug/identify-google-search-traffic), updated November 12, documents web/local origins, the Android app origin, missing referrers and differences from Search Console. The implementation uses the [official supported-domain list](https://www.google.com/supported_domains), reviewed November 17: 187 domains. It performs no additional network request when a buyer visits.

## Changes

- Recognize the documented Android search-app origin and its Google destination, plus reviewed web/local Google domains. Match complete domains rather than arbitrary strings containing `google.`. Mail, Drive, Translate and lookalike origins do not become Google organic merely from their spelling.
- Give explicit campaign sources precedence over unrelated referrers. Recognize the exact configured AI platform names or hostnames; remove broad brand-substring inference.
- Keep tagged paid, email and partner traffic ahead of inferred organic/AI traffic. Distinguish paid social and display from organic sources, preserve explicit ad-click identifiers and use `paid_campaign` when the platform is unspecified.
- Treat known site self-referrals without campaign evidence as direct/unknown external origin. An empty referrer stays direct; its missing source is not guessed.
- Add `traffic_attribution_basis` to consent-gated custom events and confirmed-lead events: `referrer`, `campaign` or `direct`. Add the same basis to the prepared WhatsApp/email brief and the secure inquiry's composed message. Existing receiver fields retain the original referrer and classified source. No database migration, new contact field or receiver deployment is needed.
- Preserve the first touch while the buyer navigates to product/contact pages or defers analytics consent. Repeated consent does not duplicate the landing event; a later internal campaign tag does not replace the first touch. Receipt/lead conversion rules remain server-confirmed.

These are custom attribution parameters. They do not register GA4 custom dimensions, change GA4's built-in channel grouping, authenticate a referrer or retroactively rewrite historical reports. A campaign-tagged AI source is explicitly self-declared, rather than proof of an observed AI referral. A referral from an AI platform is not proof that it endorsed the business.

## Search and AI interpretation

Google referrer origins can include Search, Discover and other services using the same origin; they do not disclose the query. They cannot reliably separate AI Overview/AI Mode clicks from other Google traffic. Referrers or tracking can be missing because of privacy controls, app behavior, consent or blockers; Search Console and analytics are not expected to match one-to-one.

Current guidance also changes the next priorities: [Google's changelog](https://developers.google.com/search/updates#june-2026) records removal of FAQ rich-result documentation and that the feature stopped appearing May 7, 2026. Existing visible answers can still help buyers, but more FAQ markup is not a Google rich-result growth plan. The [current AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) is the reference for future AI/Search work. No new AI text file or schema claim is introduced here.

An exploratory AEO-only FAQ scan in `outputs/faq-consistency-baseline-20261117.json` is labeled as candidate-only: it omits other FAQ sections and absence of optional markup is not an error. Its 46 candidates must not be reported as 46 verified schema defects. No FAQ markup is changed in this release.

## Verification and boundaries

- Fifty-six source-classification cases exercise the actual runtime: local Google domains, Android origins, lookalikes, unrelated Google services, exact AI names, campaign precedence, paid/social/display/email/partner tags, self-referrals and empty referrers.
- Regression tests verify analytics stays unloaded before consent, deferred consent/first-touch continuity, nonduplicated landings, the source/basis on confirmed-lead events, and actual outgoing brief/payload builders without sending anything. An API test verifies the Android origin, Google channel and basis survive the mocked receiving handoff. Receiver persistence/Unicode/request-bound tests also pass.
- Product routing, secure-connection recovery, receipt, lead-flow and JavaScript syntax/whitespace checks pass. Static/locale audits cover all 900 public pages. Copy, canonical/hreflang, options, stylesheet and both sitemaps are unchanged; all HTML changes are only the shared script-cache version, now `20261117-7`.
- No real inquiry, analytics-consent choice in the user's browser, CAPTCHA response, notification or marketing message is sent. No Google indexing/traffic/inquiry growth is measured by these synthetic tests. Live GA4 ingestion and reporting configuration have not been independently verified.

## Publication

- Deployment `dpl_WSVjEfvDjxHA4YUY3E7odCEZbdWm` is Ready and aliased to https://glorystarwears.com . Deployment URL: https://glorystarwear-c4g9932ab-glorystarpack-s-projects.vercel.app . Package inspection and remote extraction confirm exactly 1,865 regular public files; internal documents, scripts, output reports, receiver state and environment files remain excluded.
- All 912 final live file/route checks pass after the alias is Ready. All 900 public HTML pages match workspace bytes and version `20261117-7`; canonical URLs, reviewed product identities and quality-category links remain correct. The shared script/style/robots/sitemaps, two real CSV resources and five private/unknown-path 404 probes also pass.
- A separate check downloads the actual published script, verifies its source hash and executes eight representative source scenarios in isolated synthetic DOM/storage contexts. Android Google, local Google, tagged campaigns, observed/tagged AI, lookalikes, paid social and missing referrers produce their expected channel/source/basis. No Analytics script loads before consent. These are synthetic examples, not recorded visitor counts or a browser/GA4 ingestion test.
- `/api/lead` returns HTTP 200 and `configured: true`; the independent receiver health endpoint returns HTTP 200. Availability does not establish receipt of a real production inquiry or a sales notification.
- Public HTML differs from the previous release only by script cache version. The stylesheet, both sitemap bytes and page editorial dates are unchanged. No indexing notification/request or artificial content freshness is generated for this measurement-only release.

Artifacts: `outputs/search-attribution-before-20261117.json`, the change/deploy manifests, `search-attribution-{static,locale}-audit-20261117.json`, `search-attribution-tests-20261117.txt`, `google-search-domains-20261117.json`, `search-attribution-live-check-20261117.json` and `search-attribution-runtime-live-20261117.json`. This is a measurement correction, not a claim of additional Google indexing, traffic, AI recommendations or qualified inquiries.
