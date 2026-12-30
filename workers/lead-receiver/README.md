# GloryStarWear lead receiver

The private Cloudflare Worker accepts authenticated `POST /leads` events from the website gateway. It validates bounded JSON and rate-limits new inquiries by email hash. D1 stores the inquiry and its pending notification state in one insert. Concurrent or repeated delivery of the same ID returns the original receipt only when the stored content matches. Legacy D1 rows remain readable. Inquiry data and notification metadata expire together after 365 days.

## Notification recovery

The five-minute cron claims up to 10 due rows through conditional D1 updates. A confirmed Cloudflare Email Service response records the provider message ID. Rejected quota-limited sends retry with backoff. A missing or ambiguous provider response, expired in-flight claim, or exhausted quota retry enters `review` for staff reconciliation. Under missing sender configuration the outbox remains pending and the browser still gets a persisted inquiry receipt.

Use the authenticated Cloudflare dashboard to review the inquiry and Email Sending Activity using the inquiry ID shown in the message subject. The following query lists only operational metadata:

```sql
SELECT lead_id, received_at, notification_state, notification_attempts,
       notification_error, notification_message_id
FROM leads
WHERE notification_state IN ('pending', 'sending', 'review')
ORDER BY received_at DESC;
```

After resolving the cause, check the provider log and business mailbox before releasing a review row. If delivery is confirmed, set its state to `sent` and record the provider message ID. If the provider clearly did not accept the notification and the inquiry is still needed, requeue that one reference with a parameterized update:

```sql
UPDATE leads
SET notification_state = 'pending', notification_attempts = 0,
    notification_due_at = 0, notification_error = NULL
WHERE lead_id = ? AND notification_state = 'review'
  AND retention_until > datetime('now');
```

Use the existing private D1 inbox for buyer follow-up. Keep mailbox and database access limited to the sales team. Cloudflare's send receipt confirms provider acceptance. Use its activity log to verify delivery. [Cloudflare Email lifecycle](https://developers.cloudflare.com/email-service/concepts/email-lifecycle/).

See [Lead Form Setup](../../docs/LEAD_FORM_SETUP.md) for release ordering and sender requirements. Run `npm ci`, `npm run types`, and `npx tsc --noEmit` in this directory to verify the Worker locally. The root receiver tests use only synthetic data with network access blocked.
