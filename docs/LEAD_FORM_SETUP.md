# GloryStarWear Server Lead Form Setup

Updated: 2026-12-30

Production hosting moved to Cloudflare Workers Static Assets on 2026-11-25. `/api/lead` now runs through `workers/site/index.js`, which adapts Web Requests to the existing validation and delivery contract in `api/lead.js` using request-scoped bindings. The Turnstile widget, private receiver, D1 database, and confirmed inquiry receipt contract are retained. The receiver now queues a sales notification during the same D1 insert. Historical Vercel references below describe the prior deployment; see `CLOUDFLARE_HOSTING.md` for current operations.

## Current behavior

- The Contact page starts with five essentials: name, email, product interest, a short project description, and inquiry consent. Buyer type, development route, order details, reference materials, and contact preferences are optional.
- The secure server submit button is displayed only when the website endpoint reports that the receiving webhook and Cloudflare Turnstile are configured and the verification widget initializes.
- A failed availability check or verification-script load exposes a localized retry button. Retrying preserves the current form entries, shares an in-flight initialization, and reloads a failed verification script with a fresh callback. Pressing Enter does not silently switch the buyer to WhatsApp when secure submission is unavailable.
- Secure submission requires a valid Turnstile token. The website Worker checks the allowed origin, required fields, consent, token verification, and the verification hostname before forwarding the inquiry.
- The authenticated Worker stores the inquiry in D1 before returning success. Its email-hash rate limit allows at most five attempts per 15-minute bucket, and stored inquiries expire after 365 days.
- `lead_submit_success` requires a successful server response with `ok: true` and a valid UUID v4 `leadId`; GA4 receives `generate_lead` only with analytics consent. A honeypot acknowledgement without an ID is not a confirmed lead. The Thank You page reads a receipt valid for 15 minutes in the same tab; reloads and language changes retain it without extending its lifetime or generating another lead conversion. If browser storage is unavailable, localized confirmation is shown on the form instead.
- The receipt stores only its version, random inquiry ID, confirmation timestamp, source page, and pending local file count. It contains no buyer contact information, message text, filenames, or file contents. Confirmed pages offer WhatsApp and email follow-up with the inquiry reference. If local files were selected, a visible reminder explains that the actual files must still be sent separately. Legacy v1 receipts remain readable during their original 15-minute lifetime when an already-open pre-deployment form submits.
- The homepage and Contact forms use a native POST action with secure submit disabled until JavaScript initializes. A transmission failure preserves the form fields and attachments. An unchanged retry keeps the same receipt ID. An edited retry receives a new ID so the earlier version cannot confirm the revised brief. If the earlier version had already reached D1, both versions can exist under their own references.
- The email and WhatsApp actions prepare a brief with the website, product, model or reference, product URL and requirements. A buyer who opens Contact directly gets the localized catalog URL and selected category. Email opens the buyer's local email application. Opening either application or copying a brief records contact intent.
- Cloudflare Email Service sends the sales mailbox the buyer's name and email address, inquiry reference, product context and project description. Optional brief fields, campaign parameters, and reference-file metadata are kept in D1 and omitted from the automatic notification when supplied through the current form.

The shared runtime classifies Google/AI and campaign sources with an explicit `referrer`, `campaign`, or `direct` basis. That basis is included in the prepared brief and secure composed message, while existing source/referrer fields remain unchanged. GA4 custom events receive `traffic_attribution_basis` only with analytics consent; this parameter does not create a GA4 custom dimension or prove an AI endorsement. See [source attribution verification](SEO_ITERATION_2026-11-17_SEARCH_ATTRIBUTION.md).

Secure availability and submission deadlines include the JSON body (4 and 18 seconds respectively). Concurrent submits share one operation per form. A server-confirmed inquiry cannot be turned into a failed inquiry by optional telemetry/navigation errors; inline fallback includes its inquiry reference. Verification messages preserve pending/confirmed status. Repeated validation of the same inquiry/token uses the same validation key, while a renewed token gets a separate key and keeps the persistence inquiry ID. See [submission recovery](SEO_ITERATION_2026-11-17_SUBMISSION_RECOVERY.md).

## Website Worker environment

The website Worker uses the following existing variables and secrets:

- `LEAD_WEBHOOK_URL`: required HTTPS URL of the owned receiving Worker.
- `LEAD_WEBHOOK_SECRET`: required bearer token sent to the Worker; it must match the Worker's secret of the same name.
- `TURNSTILE_SECRET_KEY`: required server-side Cloudflare verification secret.
- `TURNSTILE_SITE_KEY`: public widget key returned by the endpoint when all required settings exist.

Keep secrets in deployment configuration, never in HTML, source control, logs, or a public response. The receiver returns HTTP 2xx only after D1 accepts the inquiry or confirms the same lead ID was already stored. The gateway checks the exact receipt ID returned by the receiver. The buyer confirmation means the inquiry was persisted. Email is processed independently by the receiver cron.

## Request contract and limits

The browser sends `payloadVersion: 2`. In addition to `name`, a valid `email`, `product`, composed `message`, and `consent: true`, v2 requires nonempty `projectDetails`. `buyerType` may be blank or absent. Legacy v1 requests remain supported; unknown versions are rejected.

`projectDetails` is limited to 3,000 characters. The composed `message` carries the project description plus buyer type, development route, reference links, selected filenames, and other supplied context. Both the gateway and receiver retain up to 12,000 characters of that message. The Worker enforces a 128 KiB actual-body limit while streaming, before JSON parsing, including when `Content-Length` is missing or inaccurate.

The Worker stores buyer type, development route, and reference details inside the composed message. The current receiver stores `projectDetails`, `model`, and `productUrl` in separate fields. The readiness score remains transient.

## Webhook payload

```json
{
  "event": "lead.created",
  "source": "glorystarwears.com",
  "lead": {
    "payloadVersion": 2,
    "leadId": "generated UUID",
    "receivedAt": "ISO timestamp",
    "name": "Buyer name",
    "email": "buyer@example.com",
    "phone": "Optional phone",
    "buyerType": "Optional buyer type",
    "developmentRoute": "Optional development route",
    "product": "Product category",
    "model": "Model or site product reference",
    "productUrl": "Canonical site product or catalog URL",
    "quantity": "Optional quantity",
    "market": "Optional market",
    "timeline": "Optional timeline",
    "projectDetails": "The buyer's short project description",
    "message": "Project description and composed supporting context",
    "sourcePage": "Page where the inquiry started",
    "landingPage": "First landing URL",
    "referrer": "First referrer",
    "trafficChannel": "ai_assistant",
    "trafficSource": "chatgpt",
    "campaign": {
      "utm_source": "example"
    }
  }
}
```

## Release requirements

1. Keep the current website Worker, receiver, D1 database, Turnstile widget and authenticated webhook. Apply receiver migration `0002_inquiry_notifications.sql` before switching to this receiver code. Pre-migration leads remain readable and are not added to the mail queue.
2. Verify that the site's published business mailbox `kevin@glorystarwears.com` is a verified Cloudflare Email Service destination. Set `LEAD_NOTIFICATION_FROM` to an existing, approved address on an onboarded sending domain for this account. The sender must differ from the mailbox. The repository pins the recipient in both the Worker binding and the application. If an approved sender is unavailable, leave notifications pending until the operator approves and completes outbound sender setup. Preserve website DNS, existing inbound MX and authentication records. [Cloudflare send bindings](https://developers.cloudflare.com/email-service/configuration/send-bindings/) · [Outbound setup](https://developers.cloudflare.com/email-service/get-started/send-emails/).
3. Preserve the existing encrypted webhook and Turnstile secrets. Keep email-provider access in Cloudflare. No API key is required for the Worker binding.
4. Release the receiver before the website so browser receipts use the migrated D1 contract. Keep the five-minute notification cron and the existing daily D1 retention cron. Keep receiver and website observability free of inquiry bodies and buyer data.
5. Run the local regression suite with synthetic inquiry data and mocked external requests. A future production validation needs approval and should compare the browser receipt, D1 row, provider message ID and receipt in the business mailbox.

Use `node scripts/test_lead_receiver.mjs` to verify the real migrations and receiver SQL against an in-memory SQLite database with an injected mail binding. Run `node scripts/test_lead_flow.mjs`, `node scripts/test_cloudflare_site.mjs`, `node scripts/test_secure_connection.mjs`, `node scripts/test_submission_recovery.mjs`, `node scripts/test_lead_receipt.mjs`, and `node scripts/test_traffic_attribution.mjs` for public API and browser recovery contracts.

## Source classification

The browser derives a non-personal source classification from the first referrer and campaign tags. The same values are added to vendor-neutral data-layer events and to a prepared inquiry:

- `organic_search`: Google, Bing, Yahoo, DuckDuckGo, Yandex, or Baidu.
- `ai_assistant`: ChatGPT, Perplexity, Gemini, Copilot, Claude, or You.com.
- `organic_social`: LinkedIn, YouTube, Facebook, Instagram, Pinterest, Reddit, X, or TikTok.
- `paid_search`, `email`, `partner`, `campaign`, `referral`, or `direct`.

Treat this as attribution evidence, not proof that a particular answer or recommendation mentioned the brand. Referrer suppression, in-app browsers, redirects, and privacy controls can cause visits to be classified as direct or referral traffic.

Google AI Overviews and AI Mode can arrive with a normal Google Search referrer and are therefore classified as `organic_search` here. Use the Search Console reports actually available in the account, including a dedicated generative-AI report where offered. Record its date range and metric name; AI-feature impressions are not recommendation, click, or inquiry counts. Browser referral events and ordinary Web search totals do not isolate these impressions.

## Reference files and links

The secure form accepts a view-only reference link and records selected local filenames inside the message. It does not upload the files. The local chooser allows up to five files and 20 MB total; supported devices can pass the selected files through the system share menu. Otherwise the buyer must attach them separately in email or WhatsApp. Keep this distinction visible before sending.

Direct uploads need a separately configured owned storage destination and appropriate file validation, access, retention, and deletion behavior. No upload storage is configured by the current form.
