# Cloudflare hosting

Migration date: 2026-11-25 (Asia/Shanghai).

Production is live at `https://glorystarwears.com`. Website version: `ed1933ff-80ae-4b62-8ec7-538782cda170`; www redirect version: `0888566b-b769-482c-8095-7a8186202ae9`. The dashboard confirmed Workers Free, with no paid subscription created. Apex and www certificates are active; zone-level Always Use HTTPS is enabled.

Local, staging and production checks each passed 978 checks. Production checks selected the reachable `172.67.128.139` edge address while retaining the normal TLS hostname because the local command-line network intermittently reset TLS connections to the other advertised IPv4 address. Normal Chrome access and real form submission succeeded independently. Reports are in ignored `outputs/cloudflare-{local,staging,production}-check-20261125.json`.

The user approved completing the real Turnstile checkbox and submitting a clearly labelled test inquiry. Chrome reached the confirmed Thank You page, and D1 contained the same receipt `a79d6e8c-9996-44db-adec-6b0ce3362d7b`, received at `2026-11-25T06:51:38.132Z`. The test requested no sales follow-up and was marked closed after verification. No email or WhatsApp message was sent. This confirms real inquiry persistence, not an analytics or notification integration.

## Production services

- Canonical website: `https://glorystarwears.com`, Worker `glorystarwear-site`.
- `www.glorystarwears.com`: Worker `glorystarwear-www`, permanent redirect preserving path and query.
- Inquiry availability and submission: same-origin `/api/lead`.
- Private receiver: `glorystarwear-lead-receiver`, existing custom domain `lead-webhook.glorystarwears.com`.
- Existing database: `glorystarwear-leads`. The inquiry notification release adds migration `0002_inquiry_notifications.sql`. See [Lead Form Setup](LEAD_FORM_SETUP.md) for release ordering and mail configuration.
- Existing Turnstile widget: `glorystarwears.com secure inquiry`.

The website uses Workers Static Assets with asset-first routing. Static HTML, images, stylesheets and scripts do not invoke the public gateway. Only `/api/*` runs the gateway first. Exact `.html` routes and directory canonicals are preserved using `html_handling: none` plus generated `_redirects` rewrites. This avoids Cloudflare's default redirects from `.html` to extensionless URLs.

Static asset requests are free and unlimited; gateway, redirect Worker, receiver and D1 requests retain their own plan limits. This migration does not subscribe to a paid plan or change any existing account subscription. See the current [static asset billing documentation](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) and [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/).

## Secrets

Keep credentials in encrypted Cloudflare secrets. Do not put values in source, public assets, shell arguments or reports.

- Website Worker: `LEAD_WEBHOOK_SECRET`, `TURNSTILE_SECRET_KEY`.
- Receiver: `SITE_LEAD_WEBHOOK_SECRET` matches the website's `LEAD_WEBHOOK_SECRET`.
- Receiver's original `LEAD_WEBHOOK_SECRET` is preserved for the prior gateway and rollback.
- Public configuration: `LEAD_WEBHOOK_URL` and `TURNSTILE_SITE_KEY` in `workers/site/wrangler.jsonc`.

The receiver accepts either gateway credential with constant-time comparisons. All public submissions still require allowed origin, valid required fields, consent, Turnstile verification, receiver authentication, rate limits and successful database persistence. No secret is returned by `/api/lead`. The public adapter bounds actual request bytes at 128 KiB and accepts JSON only.

## Deploy

Use the existing authenticated Wrangler installation. If dependencies are missing, run `npm ci --prefix workers/lead-receiver`.

```bash
python3 scripts/build_cloudflare_site.py
node scripts/test_cloudflare_site.mjs
node scripts/test_lead_flow.mjs
node scripts/test_submission_recovery.mjs
node scripts/test_lead_receiver.mjs
workers/lead-receiver/node_modules/.bin/wrangler deploy --config workers/site/wrangler.jsonc
```

Deploy redirect code only when it changes:

```bash
workers/lead-receiver/node_modules/.bin/wrangler deploy --config workers/site/wrangler-www.jsonc
```

Deploy receiver code separately, after its regression and TypeScript checks:

```bash
workers/lead-receiver/node_modules/.bin/tsc --noEmit --project workers/lead-receiver/tsconfig.json
workers/lead-receiver/node_modules/.bin/wrangler deploy --config workers/lead-receiver/wrangler.jsonc
```

Only `dist/` is an asset directory. The whitelist build excludes all server source and private files, and checks the per-asset size limit. It generates deployment manifests under ignored `outputs/`. Stop a running local asset preview before rebuilding `dist/`, then restart it to avoid stale local asset manifests.

## Verify

```bash
python3 scripts/check_cloudflare_site.py https://glorystarwears.com --configured --report outputs/cloudflare-production-check-20261125.json
```

This checks sitemap paths, permanent redirects, representative source hashes, private-path 404s and public API configuration. It does not submit an inquiry. Verify a real controlled form submission separately in the browser and confirm its exact receipt ID in D1; configuration and synthetic tests alone do not prove receipt. WhatsApp/email launch behavior and analytics consent remain the existing frontend behavior.

## Rollback

Use Wrangler deployment history and rollback commands for the exact affected Worker, preserving secret bindings. Record version IDs before a rollback. The original receiver version before migration was `dbd5f7a2-4df9-4605-a9f7-64b7ef62d57d`.

The DNS export before migration is stored privately at `outputs/cloudflare-dns-before-20261125.txt`. It includes the two former Vercel A records and former `www` CNAME. Email MX, SPF, DKIM, DMARC and Google verification records must remain unchanged. Returning DNS to Vercel will not restore availability while Vercel's account pause remains in effect.

The previous web DNS records were also retained in Cloudflare by renaming the two A records to `vercel-backup.glorystarwears.com` and the CNAME to `vercel-www-backup.glorystarwears.com`. The original values remain available for a reversible rollback; these backup names are not production entry points.

The Vercel project and source have not been deleted. The prior receiver key remains valid, so the old gateway can be used again after its account restriction is resolved.
