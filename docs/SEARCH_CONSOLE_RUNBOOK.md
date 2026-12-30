# GloryStarWear Search Console Runbook

Updated: 2026-12-02

The December 2 running apparel release replaced the generic buyer brief with a quote comparison for running clothing manufacturers. It specifies separate garment and sample costs, quantities by style, color and size, garment-specific trims, and the warehouse receiving date. The brief links to the marathon event apparel page and the existing product inquiry remains available. The November 24 Semrush US snapshot estimated 90 monthly searches for `running clothing manufacturers`. Production verification passed for six localized pages and both sitemaps. IndexNow accepted the six updated URLs with HTTP 200.

The Spanish volleyball teamwear page received 276 impressions, zero clicks, and average position 6.87 in the October 28 to November 24 GSC page export. The December 1 update revised the Spanish title, description and main heading to describe customized club and school teamwear. The inquiry copy now asks for team-level quantities and distinguishes player packs, spares, and mid-season additions. The existing Spanish product inquiry route passed the routing tests. The page and language sitemap were verified in production, and IndexNow accepted the updated URL with HTTP 200.

The December 1 release added a wholesale sports bra quote comparison to the product page and five localized editions. Buyers can specify letter sizes or band and cup sizes, the pad size mapping, project minimums, and sample acceptance before opening the existing product brief. The November 26 GSC page export reported 15 impressions, zero clicks, and average position 15.53 for the English product page. The November 24 Semrush US snapshot estimated 110 monthly searches each for `sports bra manufacturers` and `wholesale sports bras`. Both sitemaps and all six changed pages were verified in production. IndexNow accepted the six URLs with HTTP 200.

The November 30 release updated the private label gym leggings page and its five localized editions. The product page now explains what to request when comparing branding on an existing fit with new garment development, including quote scope, sampling, minimums by color and style, and reorder records. The November 26 GSC export showed 31 impressions, zero clicks, and average position 19.16 for `white label leggings` at the property level. Production verification passed for six pages and both sitemaps. IndexNow accepted the six updated URLs with HTTP 200.

The [November 27 leggings iteration](SEO_ITERATION_2026-11-27_LEGGINGS.md) records Google’s successful reread of the English sitemap, the dated Google indexing breakdown, the new phone-pocket wear-test workflow and worksheet, the Bing/IndexNow submission, and two editorial pitches. Both canonical sitemaps are present in production robots.txt.

Latest content iteration: [2026-11-17 French and Spanish OEM/ODM guide review](SEO_ITERATION_2026-11-17_OEM_LOCALIZATION.md). Corrected procurement terminology throughout the two guides, synchronized their visible/structured answers and review dates, corrected shared French/Spanish navigation labels, and resolved desktop navigation overlap. It follows the [low-MOQ quantity planning and inquiry entry](SEO_ITERATION_2026-11-17_LOW_MOQ_SPLIT.md), [submission recovery](SEO_ITERATION_2026-11-17_SUBMISSION_RECOVERY.md) and [source-attribution correction](SEO_ITERATION_2026-11-17_SEARCH_ATTRIBUTION.md). These are implementation improvements; a traffic, indexing or conversion-rate increase has not yet been measured.

Latest verified site-wide overview: the [November 16 procurement iteration](SEO_ITERATION_2026-11-16_PROCUREMENT.md) recorded 475 indexed and 443 not indexed; the underlying report date was not collected. The latest page-filtered AQL read covers October 18–November 14; the latest complete site-wide export covers October 11–November 7. A November 17 read-only secure-form database snapshot returned zero records and excludes WhatsApp/email. Keep all reporting windows and scopes explicit.

The November 17 compression recheck remained crawled/not indexed; its accepted November 16 request was not repeated. The track-page request acceptance remains unconfirmed. No new Google inspection acceptance was verified in the latest content/inquiry releases.

Current Google guidance: the [June 2026 changelog](https://developers.google.com/search/updates#june-2026) records that FAQ rich results stopped appearing May 7. Do not prioritize more FAQ schema as a rich-result growth tactic. Use the [current AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) and [Search traffic-identification guide](https://developers.google.com/search/docs/monitor-debug/identify-google-search-traffic); Google referral origins cannot reliably separate AI Overviews/AI Mode from other Google visits.

## November 26 verified baseline and release

See [the November 26 search-growth report](glorystarwear-search-growth-2026-11-26.html), [baseline JSON](SEARCH_BASELINE_2026-11-26.json), [keyword map](SEO_KEYWORD_OPPORTUNITIES_2026-11-26.csv), [competitor pages](SEMRUSH_COMPETITOR_PAGES_2026-11-26.csv), and [backlink candidates](BACKLINK_PROSPECTS_2026-11-26.csv).

Authenticated GSC Web/text, October 28–November 24: 18 clicks, 3,740 chart impressions, displayed CTR 0.5%, average position 17.7. Page-table totals differ; query exports omit private queries and cannot be joined to pages. Overview: 477 indexed / 441 not indexed; underlying index-report date was not captured. Google accepted one English sitemap resubmission after the old fetch error; clearance remains unconfirmed. Both canonical Bing sitemaps were accepted for processing. Bing AI Performance, August 26–November 25, showed four citations across the Incoterms article (2), homepage (1), and failed-inspection article (1); no grounding-query rows were available.

Three source pages and their five language editions were updated and published to Cloudflare version `47be66e5-4a5f-47d1-a038-e71ca87d046d`. Static and locale audits passed (900 HTML files), along with schema/crawl and existing gateway/inquiry regressions. All 23 focused production checks passed. IndexNow received 18 changed HTML URLs; see the baseline for the actual HTTP status. No new backlink or traffic/lead uplift is claimed. Individual Google indexing-request acceptance was not confirmed.

Earlier iteration records below retain their original dates and scopes.

## Purpose

Use Google Search Console as a weekly decision system, not only as an indexing checkbox. The working loop is:

`crawl and index → impressions → query/page fit → clicks → inquiry events → qualified lead review`

## One-time setup

1. Create a Domain property for `glorystarwears.com`. Domain verification uses a DNS TXT record and covers HTTPS, HTTP, `www`, and non-`www` versions.
2. Submit `https://glorystarwears.com/sitemap.xml`.
3. Confirm the sitemap is processed without fetch or canonical errors.
4. Inspect the priority URLs listed below with URL Inspection.
5. Verify the existing GA4 tag (`G-3QHK9TGCHQ`) and consent-gated inquiry events in the company-owned property. Do not add a duplicate tag. Configuration alone does not establish reporting accuracy.
6. Keep Search Console and analytics access under company-owned accounts with at least two owners.

Do not add a placeholder verification token or analytics ID to the repository. Record the real property ID and account owner in the private company password manager.

## Priority URL inspection set

Inspect these URLs after the first verified deployment and after a significant template change:

1. `https://glorystarwears.com/`
2. `https://glorystarwears.com/sportswear-manufacturer.html`
3. `https://glorystarwears.com/low-moq-sportswear-manufacturer.html`
4. `https://glorystarwears.com/private-label-activewear-manufacturer.html`
5. `https://glorystarwears.com/custom-teamwear-uniforms.html`
6. `https://glorystarwears.com/products/private-label-gym-clothing.html`
7. `https://glorystarwears.com/process.html`
8. `https://glorystarwears.com/one-stop-service.html`
9. `https://glorystarwears.com/products/lookbook.html`
10. `https://glorystarwears.com/products/new-products.html`
11. `https://glorystarwears.com/resources/custom-sportswear-tech-pack.html`
12. `https://glorystarwears.com/products/yoga-wear.html`
13. `https://glorystarwears.com/products/training-wear.html`
14. `https://glorystarwears.com/products/compression-base-layers.html`
15. `https://glorystarwears.com/products/basketball-wear.html`
16. `https://glorystarwears.com/products/football-kits.html`
17. `https://glorystarwears.com/resources/`
18. `https://glorystarwears.com/resources/sportswear-manufacturer-due-diligence-checklist.html`
19. `https://glorystarwears.com/resources/private-label-activewear-moq.html`
20. `https://glorystarwears.com/resources/sportswear-aql-inspection-checklist.html`
21. `https://glorystarwears.com/resources/teamwear-roster-packing-guide.html`
22. `https://glorystarwears.com/blog/activewear-inclusive-sizing-fit-test.html`
23. `https://glorystarwears.com/products/racket-sports-apparel.html`
24. `https://glorystarwears.com/products/tennis-pickleball-apparel.html`
25. `https://glorystarwears.com/products/youth-sportswear.html`
26. `https://glorystarwears.com/blog/youth-team-uniform-sizing-order-checklist.html`
27. `https://glorystarwears.com/products/private-label-sportswear-packaging.html`
28. `https://glorystarwears.com/resources/sportswear-packaging-label-handoff-checklist.html`
29. `https://glorystarwears.com/blog/custom-apparel-packaging-moq-inventory-planning.html`
30. `https://glorystarwears.com/blog/clothing-sample-to-bulk-quality-control.html`
31. `https://glorystarwears.com/blog/volleyball-uniform-rules-checklist.html`
32. `https://glorystarwears.com/products/volleyball-teamwear.html`
33. `https://glorystarwears.com/products/volleyball-uniforms.html`
34. `https://glorystarwears.com/blog/us-clothing-label-requirements-private-label.html`
35. `https://glorystarwears.com/blog/sportswear-sublimation-color-matching-guide.html`
36. `https://glorystarwears.com/blog/apparel-incoterms-exw-fob-ddp-landed-cost.html`
37. `https://glorystarwears.com/blog/apparel-print-wash-test-logo-durability.html`
38. `https://glorystarwears.com/blog/moisture-wicking-quick-dry-activewear-test.html`
39. `https://glorystarwears.com/blog/activewear-odor-resistance-antibacterial-test.html`

For each URL, record:

- URL is on Google: yes/no.
- User-declared canonical and Google-selected canonical.
- Last crawl date and crawler type.
- Page fetch and indexing blockers.
- Enhancements or structured-data errors.
- The next action and review date.

## Weekly review

Use a 28-day period and compare it with the previous 28 days. Segment by country and device before changing a page.

1. Review Pages and Sitemaps for new indexing exclusions.
2. Export Performance data for non-brand queries and landing pages.
3. Identify queries at positions 4–20 with meaningful impressions.
4. Identify pages at positions 1–10 with weak CTR.
5. Confirm whether each query belongs to the ranking page.
6. Improve the direct answer, first-hand evidence, internal links, title, or next action as appropriate.
7. Review `contact_click`, `quote_start`, `whatsapp_click`, `email_click`, and confirmed `lead_submit_success` events by landing page and source channel.
8. Record what changed so the next comparison has a reliable date.

## CSV opportunity report

Export a Search Console table containing:

- Query and/or Page
- Clicks
- Impressions
- CTR
- Position

Then run:

```bash
python3 scripts/analyze_search_console.py path/to/export.csv \
  --output reports/search-console-opportunities.md
```

The script accepts common English Search Console column names, excludes GloryStarWear brand queries from opportunity sections, and produces:

- striking-distance opportunities;
- CTR opportunities;
- visible results with zero clicks;
- current non-brand winners.

For a query-to-page report, use an export or API result that includes both Query and Page columns. A query-only or page-only export is still useful, but cannot diagnose keyword cannibalization by itself.

## Event mapping

Map these existing events into the analytics property:

| Event | Meaning | Conversion status |
| --- | --- | --- |
| `session_landing` | First page and campaign/source classification | Diagnostic |
| `contact_click` | Visitor selected a contact route | Micro conversion |
| `quote_start` | Visitor interacted with the project form | Micro conversion |
| `whatsapp_click` | WhatsApp opened | Contact intent, not confirmed receipt |
| `email_click` | Email application opened | Contact intent, not confirmed receipt |
| `quote_copy_brief` | Project brief copied | Contact intent |
| `lead_submit_success` | Configured receiver confirmed durable acceptance | Primary conversion |
| `resource_download` | Buyer downloaded a planning asset | Content engagement |

Every event includes `traffic_channel`, `traffic_source`, and `referrer_host`. AI-assistant traffic is classified separately from organic search and ordinary referrals.

Google AI Overviews and AI Mode may use an ordinary Google Search referrer, so browser analytics cannot reliably split them from other Google organic visits. Use the generative-AI reporting available in Search Console for Google-specific visibility.

Never send names, email addresses, phone numbers, free-text project details, or document contents to analytics.

## Decision thresholds

Use thresholds as prompts for review, not automatic publishing rules:

- Indexed coverage: investigate any priority URL that is not indexed.
- Position 4–20 with at least 25 impressions: inspect relevance, evidence, and internal links.
- Position 1–10 with weaker-than-expected CTR: review title, snippet, and query intent.
- Clicks without contact intent: improve the next decision or CTA.
- Contact intent without qualified inquiries: review offer clarity, buyer fit, and form friction.
- AI-assistant visits without inquiries: review whether the cited/landing content connects clearly to a commercial next step.

## Monthly record

Keep one row per month with:

- valid indexed pages;
- non-brand clicks and impressions;
- top countries and devices;
- number of priority queries in positions 1–3, 4–10, and 11–20;
- organic-search, AI-assistant, referral, social, paid, and direct sessions;
- contact clicks, quote starts, WhatsApp clicks, email clicks, and confirmed leads;
- qualified inquiries by product and target market;
- pages published, materially updated, consolidated, or redirected;
- verified external mentions and backlinks earned.
