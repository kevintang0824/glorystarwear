type Lead = {
  leadId: string;
  receivedAt: string;
  name: string;
  email: string;
  phone: string;
  product: string;
  model: string;
  productUrl: string;
  projectDetails: string;
  quantity: string;
  market: string;
  timeline: string;
  message: string;
  sourcePage: string;
  landingPage: string;
  referrer: string;
  trafficChannel: string;
  trafficSource: string;
  campaign: Record<string, string>;
};

type LeadEvent = {
  event: "lead.created";
  source: "glorystarwears.com";
  lead: Lead;
};

// Match the public API's composed-message limit. The byte limit also allows
// UTF-8 project text and JSON escaping without trusting Content-Length alone.
const MAX_MESSAGE_LENGTH = 12_000;
const MAX_REQUEST_BYTES = 128 * 1024;

class RequestBodyTooLarge extends Error {}

const readBoundedJson = async (request: Request): Promise<unknown> => {
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError("Missing request body");
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: false });
  let totalBytes = 0;
  let text = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_REQUEST_BYTES) {
        await reader.cancel();
        throw new RequestBodyTooLarge("Request body exceeds the byte limit");
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return JSON.parse(text);
  } finally {
    reader.releaseLock();
  }
};

const json = (body: Record<string, unknown>, status = 200) => Response.json(body, {
  status,
  headers: {
    "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
  },
});

const sha256Hex = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
};

const secretsMatch = async (provided: string, expected: string) => {
  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(providedHash, expectedHash);
};

const cleanText = (value: unknown, maximumLength: number) =>
  typeof value === "string" ? value.trim().slice(0, maximumLength) : "";

const cleanProductUrl = (value: unknown) => {
  try {
    const url = new URL(cleanText(value, 500));
    if (url.origin === "https://glorystarwears.com" && /^\/(?:[a-z0-9.-]+\/)*[a-z0-9.-]*$/.test(url.pathname)) {
      return url.origin + url.pathname;
    }
  } catch { /* Use the canonical contact URL below. */ }
  return "https://glorystarwears.com/contact.html";
};

const cleanCampaign = (value: unknown) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  return Object.fromEntries(
    Object.entries(value)
      .slice(0, 8)
      .map(([key, entry]) => [cleanText(key, 40), cleanText(entry, 160)])
      .filter(([key, entry]) => key && entry),
  );
};

const readLeadEvent = (value: unknown): LeadEvent | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const payload = value as Record<string, unknown>;
  if (payload.event !== "lead.created" || payload.source !== "glorystarwears.com") return null;
  if (!payload.lead || typeof payload.lead !== "object" || Array.isArray(payload.lead)) return null;

  const input = payload.lead as Record<string, unknown>;
  const lead: Lead = {
    leadId: cleanText(input.leadId, 80).toLowerCase(),
    receivedAt: cleanText(input.receivedAt, 40),
    name: cleanText(input.name, 120),
    email: cleanText(input.email, 180).toLowerCase(),
    phone: cleanText(input.phone, 80),
    product: cleanText(input.product, 120),
    model: cleanText(input.model, 120),
    productUrl: cleanProductUrl(input.productUrl),
    projectDetails: cleanText(input.projectDetails, 3000),
    quantity: cleanText(input.quantity, 120),
    market: cleanText(input.market, 120),
    timeline: cleanText(input.timeline, 160),
    message: cleanText(input.message, MAX_MESSAGE_LENGTH),
    sourcePage: cleanText(input.sourcePage, 500),
    landingPage: cleanText(input.landingPage, 500),
    referrer: cleanText(input.referrer, 500),
    trafficChannel: cleanText(input.trafficChannel, 80),
    trafficSource: cleanText(input.trafficSource, 120),
    campaign: cleanCampaign(input.campaign),
  };

  const validLeadId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(lead.leadId);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email);
  const validReceivedAt = Number.isFinite(Date.parse(lead.receivedAt));
  if (!validLeadId || !validEmail || !validReceivedAt || !lead.name || !lead.product || !lead.message) return null;

  return { event: "lead.created", source: "glorystarwears.com", lead };
};

const checkRateLimit = async (env: Env, email: string) => {
  const bucketStart = Math.floor(Date.now() / 900_000);
  const bucketKey = await sha256Hex(email);
  const results = await env.DB.batch<{ request_count: number }>([
    env.DB.prepare(
      `INSERT INTO lead_rate_limits (bucket_key, bucket_start, request_count)
       VALUES (?, ?, 1)
       ON CONFLICT(bucket_key, bucket_start)
       DO UPDATE SET request_count = request_count + 1`,
    ).bind(bucketKey, bucketStart),
    env.DB.prepare(
      "SELECT request_count FROM lead_rate_limits WHERE bucket_key = ? AND bucket_start = ?",
    ).bind(bucketKey, bucketStart),
  ]);

  const count = Number(results[1]?.results?.[0]?.request_count || 0);
  return count <= 5;
};

const saveLead = (env: Env, lead: Lead, payloadHash: string) => env.DB.prepare(
  `INSERT OR IGNORE INTO leads (
    lead_id, received_at, retention_until, name, email, phone, product, quantity, market,
    timeline, message, source_page, landing_page, referrer, traffic_channel, traffic_source,
    campaign_json, model, product_url, project_details, payload_hash, notification_state
  ) VALUES (
    ?, ?, datetime(?, '+365 days'), ?, ?, ?, ?, ?, ?,
    ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending'
  )`,
).bind(
  lead.leadId,
  lead.receivedAt,
  lead.receivedAt,
  lead.name,
  lead.email,
  lead.phone,
  lead.product,
  lead.quantity,
  lead.market,
  lead.timeline,
  lead.message,
  lead.sourcePage,
  lead.landingPage,
  lead.referrer,
  lead.trafficChannel,
  lead.trafficSource,
  JSON.stringify(lead.campaign),
  lead.model,
  lead.productUrl,
  lead.projectDetails,
  payloadHash,
).run();

type ReceiverEnv = Env & {
  LEAD_WEBHOOK_SECRET?: string;
  SITE_LEAD_WEBHOOK_SECRET?: string;
  LEAD_NOTIFICATION_FROM?: string;
};

const notificationTo = "kevin@glorystarwears.com";
const retryableMailErrors = new Set(["E_RATE_LIMIT_EXCEEDED", "E_DAILY_LIMIT_EXCEEDED"]);
type Notification = {
  lead_id: string;
  name: string;
  email: string;
  product: string;
  model: string;
  product_url: string;
  project_details: string;
  message: string;
  notification_attempts: number;
};

const finishNotification = (env: ReceiverEnv, lead: Notification, state: string, dueAt: number, error: string | null, messageId: string | null) =>
  env.DB.prepare(`UPDATE leads SET notification_state = ?, notification_due_at = ?, notification_error = ?, notification_message_id = ?
    WHERE lead_id = ? AND notification_state = 'sending' AND notification_attempts = ?`)
    .bind(state, dueAt, error, messageId, lead.lead_id, lead.notification_attempts).run();

const sendPendingNotifications = async (env: ReceiverEnv) => {
  const now = Math.floor(Date.now() / 1000);
  // An interrupted send may already have reached the provider. Review its
  // outcome before releasing it for another attempt.
  await env.DB.prepare(`UPDATE leads SET notification_state = 'review', notification_error = 'send_interrupted'
    WHERE notification_state = 'sending' AND notification_due_at <= ?`).bind(now).run();

  const mail = env.LEAD_NOTIFICATION_EMAIL;
  const from = env.LEAD_NOTIFICATION_FROM?.trim();
  if (!mail || !from || from.toLowerCase() === notificationTo) {
    console.warn("Lead email notification configuration is unavailable");
    return;
  }

  const { results: pending } = await env.DB.prepare(`SELECT lead_id FROM leads
    WHERE notification_state = 'pending' AND notification_due_at <= ? AND retention_until > datetime('now')
    ORDER BY notification_due_at, received_at LIMIT 10`).bind(now).all<{ lead_id: string }>();

  for (const { lead_id } of pending) {
    const lead = await env.DB.prepare(`UPDATE leads SET notification_state = 'sending',
      notification_attempts = notification_attempts + 1, notification_due_at = ?
      WHERE lead_id = ? AND notification_state = 'pending' AND notification_due_at <= ? AND retention_until > datetime('now')
      RETURNING lead_id, name, email, product, model, product_url, project_details, message, notification_attempts`)
      .bind(now + 900, lead_id, now).first<Notification>();
    if (!lead) continue;

    let messageId: string;
    try {
      const result = await mail.send({
        from,
        to: notificationTo,
        subject: `GloryStarWear inquiry ${lead.lead_id}`,
        text: [
          "Website: GloryStarWear (glorystarwears.com)",
          `Inquiry reference: ${lead.lead_id}`,
          `Product: ${lead.product}`,
          `Model / SKU: ${lead.model || lead.product}`,
          `Product URL: ${lead.product_url}`,
          `Buyer: ${lead.name} <${lead.email}>`,
          "",
          "Requirements:",
          lead.project_details || lead.message,
        ].join("\n"),
      });
      if (!result?.messageId) {
        await finishNotification(env, lead, "review", 0, "missing_provider_receipt", null);
        continue;
      }
      messageId = result.messageId;
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? error.code : null;
      const retryableCode = typeof code === "string" && retryableMailErrors.has(code) ? code : null;
      const retry = retryableCode && lead.notification_attempts < 5;
      const delay = 900 * 2 ** (lead.notification_attempts - 1);
      await finishNotification(env, lead, retry ? "pending" : "review", retry ? now + delay : 0,
        retryableCode || "provider_review_required", null);
      continue;
    }
    await finishNotification(env, lead, "sent", 0, null, messageId);
  }
};

const readExistingLead = (env: Env, leadId: string) =>
  env.DB.prepare("SELECT payload_hash, email, product, message FROM leads WHERE lead_id = ?")
    .bind(leadId).first<{ payload_hash: string | null; email: string; product: string; message: string }>();

const duplicateReceipt = (existing: NonNullable<Awaited<ReturnType<typeof readExistingLead>>>, lead: Lead, payloadHash: string) => {
  const matches = existing.payload_hash === null
    ? existing.email === lead.email && existing.product === lead.product && existing.message === lead.message
    : existing.payload_hash === payloadHash;
  return matches
    ? json({ ok: true, leadId: lead.leadId, duplicate: true })
    : json({ ok: false, error: "inquiry_revision_conflict" }, 409);
};

const handleRequest = async (request: Request, env: ReceiverEnv) => {
  const url = new URL(request.url);

  if (request.method === "GET" && url.pathname === "/health") {
    await env.DB.prepare("SELECT 1 AS healthy").first();
    return json({ ok: true, service: "glorystarwear-lead-receiver", storage: "d1" });
  }

  if (request.method !== "POST" || url.pathname !== "/leads") {
    return json({ ok: false, error: "not_found" }, 404);
  }

  const providedSecret = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") || "";
  // The migrated site has its own credential; keep the prior gateway's key
  // valid so moving hosting does not invalidate the existing rollback path.
  const expectedSecrets = [env.LEAD_WEBHOOK_SECRET, env.SITE_LEAD_WEBHOOK_SECRET].filter((value): value is string => Boolean(value));
  const matches = providedSecret
    ? await Promise.all(expectedSecrets.map((expected) => secretsMatch(providedSecret, expected)))
    : [];
  if (!matches.some(Boolean)) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }

  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return json({ ok: false, error: "request_too_large" }, 413);
  }
  if (request.headers.get("Content-Type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
    return json({ ok: false, error: "invalid_request" }, 400);
  }

  let input: unknown;
  try {
    input = await readBoundedJson(request);
  } catch (error) {
    if (error instanceof RequestBodyTooLarge) {
      return json({ ok: false, error: "request_too_large" }, 413);
    }
    return json({ ok: false, error: "invalid_json" }, 400);
  }

  const event = readLeadEvent(input);
  if (!event) return json({ ok: false, error: "invalid_lead" }, 400);

  const { lead } = event;
  const { receivedAt: _receivedAt, ...content } = lead;
  const payloadHash = await sha256Hex(JSON.stringify(content));
  const existing = await readExistingLead(env, lead.leadId);
  if (existing) return duplicateReceipt(existing, lead, payloadHash);

  if (!(await checkRateLimit(env, lead.email))) {
    const concurrentlyStored = await readExistingLead(env, lead.leadId);
    return concurrentlyStored ? duplicateReceipt(concurrentlyStored, lead, payloadHash) :
      json({ ok: false, error: "rate_limited" }, 429);
  }

  const result = await saveLead(env, lead, payloadHash);
  if (!result.success) return json({ ok: false, error: "internal_error" }, 500);
  if (!result.meta.changes) {
    const concurrentlyStored = await readExistingLead(env, lead.leadId);
    return concurrentlyStored ? duplicateReceipt(concurrentlyStored, lead, payloadHash) :
      json({ ok: false, error: "internal_error" }, 500);
  }
  return json({ ok: true, leadId: lead.leadId, duplicate: false }, 201);
};

export default {
  async fetch(request: Request, env: ReceiverEnv): Promise<Response> {
    try {
      return await handleRequest(request, env);
    } catch {
      console.error("Lead receiver request failed");
      return json({ ok: false, error: "internal_error" }, 500);
    }
  },

  async scheduled(controller: ScheduledController, env: ReceiverEnv): Promise<void> {
    if (controller.cron === "*/5 * * * *") {
      await sendPendingNotifications(env);
      return;
    }
    const results = await env.DB.batch([
      env.DB.prepare("DELETE FROM leads WHERE retention_until <= datetime('now')"),
      env.DB.prepare("DELETE FROM lead_rate_limits WHERE bucket_start < ?").bind(Math.floor(Date.now() / 900_000) - 96),
    ]);
    console.log(JSON.stringify({
      message: "lead retention cleanup complete",
      deletedLeads: Number(results[0]?.meta.changes || 0),
      deletedRateLimitBuckets: Number(results[1]?.meta.changes || 0),
    }));
  },
} satisfies ExportedHandler<ReceiverEnv>;
