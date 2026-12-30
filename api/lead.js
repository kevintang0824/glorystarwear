const { createHash, randomUUID } = require("node:crypto");

const allowedOrigins = new Set([
  "https://glorystarwears.com",
  "https://www.glorystarwears.com",
  "https://glorystarwear.vercel.app",
  "https://glorystarwear-glorystarpack-s-projects.vercel.app",
]);

const allowedTurnstileHostnames = new Set([
  "glorystarwears.com",
  "www.glorystarwears.com",
  "glorystarwear.vercel.app",
  "glorystarwear-glorystarpack-s-projects.vercel.app",
]);

const isAllowedOrigin = (origin) => {
  if (!origin) return false;
  if (allowedOrigins.has(origin)) return true;

  return /^https:\/\/glorystarwear-[a-z0-9-]+-glorystarpack-s-projects\.vercel\.app$/.test(origin);
};

const readBody = (request) => {
  if (request.body && typeof request.body === "object") return request.body;
  if (typeof request.body !== "string") return {};

  try {
    return JSON.parse(request.body);
  } catch {
    return {};
  }
};

const cleanText = (value, maximumLength) => typeof value === "string" ? value.trim().slice(0, maximumLength) : "";

const cleanInquiryUrl = (value, siteOnly = false) => {
  try {
    const url = new URL(cleanText(value, 500));
    if (!siteOnly && url.protocol === "android-app:" && url.hostname === "com.google.android.googlequicksearchbox") {
      return url.protocol + "//" + url.hostname + url.pathname;
    }
    if (!["https:", "http:"].includes(url.protocol)) return "";
    if (siteOnly && (url.origin !== "https://glorystarwears.com" || !/^\/(?:[a-z0-9.-]+\/)*[a-z0-9.-]*$/.test(url.pathname))) return "";
    return url.origin + url.pathname;
  } catch {
    return "";
  }
};

const cleanCampaign = (campaign) => {
  if (!campaign || typeof campaign !== "object" || Array.isArray(campaign)) return {};

  return Object.fromEntries(
    Object.entries(campaign)
      .slice(0, 8)
      .map(([key, value]) => [cleanText(key, 40), cleanText(value, 160)])
      .filter(([key, value]) => key && value),
  );
};

const cleanBriefReadiness = (readiness) => {
  if (!readiness || typeof readiness !== "object" || Array.isArray(readiness)) return null;
  const completed = Number(readiness.completed);
  const total = Number(readiness.total);
  const level = cleanText(readiness.level, 40);
  const allowedLevels = new Set(["starting", "good-start", "review-ready", "well-scoped", "unavailable"]);
  if (Number(readiness.version) !== 1 || !Number.isInteger(completed) || total !== 7 || completed < 0 || completed > total || !allowedLevels.has(level)) {
    return null;
  }
  return { version: 1, completed, total, level };
};

const isAllowedTurnstileHostname = (hostname) => {
  if (allowedTurnstileHostnames.has(hostname)) return true;
  return /^glorystarwear-[a-z0-9-]+-glorystarpack-s-projects\.vercel\.app$/.test(hostname);
};

// A new verification token is a new validation attempt; the inquiry's stable
// persistence ID must still survive a buyer's explicit retry.
const verificationIdempotencyKey = (leadId, token) => {
  const digest = createHash("sha256").update(leadId).update("\0").update(token).digest();
  digest[6] = (digest[6] & 0x0f) | 0x40;
  digest[8] = (digest[8] & 0x3f) | 0x80;
  const hex = digest.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

const verifyTurnstile = async ({ token, secret, remoteIp, idempotencyKey }) => {
  const formData = new URLSearchParams({
    secret,
    response: token,
    idempotency_key: idempotencyKey,
  });
  if (remoteIp) formData.set("remoteip", remoteIp);

  const verificationResponse = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formData.toString(),
    signal: AbortSignal.timeout(5000),
  });
  if (!verificationResponse.ok) return false;

  const verification = await verificationResponse.json().catch(() => ({}));
  return verification.success === true && isAllowedTurnstileHostname(cleanText(verification.hostname, 240));
};

// Cloudflare supplies request-scoped bindings; Vercel retains its environment default.
module.exports = async function leadHandler(request, response, environment = process.env) {
  const origin = cleanText(request.headers.origin, 240);
  const originAllowed = isAllowedOrigin(origin);
  const webhookUrl = environment.LEAD_WEBHOOK_URL || "";
  const webhookSecret = environment.LEAD_WEBHOOK_SECRET || "";
  const turnstileSecret = environment.TURNSTILE_SECRET_KEY || "";
  const turnstileSiteKey = environment.TURNSTILE_SITE_KEY || "";
  const receiverConfigured = Boolean(webhookUrl && webhookSecret && turnstileSecret && turnstileSiteKey);

  response.setHeader("Cache-Control", "no-store");
  response.setHeader("Vary", "Origin");

  if (originAllowed) {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }

  if (request.method === "OPTIONS") {
    return response.status(originAllowed ? 204 : 403).end();
  }

  if (request.method === "GET") {
    // The availability probe has no parameters and never reads inquiry data.
    return response.status(200).json({
      configured: receiverConfigured,
      turnstileSiteKey: receiverConfigured ? turnstileSiteKey : "",
    });
  }

  if (request.method !== "POST") {
    response.setHeader("Allow", "GET, POST, OPTIONS");
    return response.status(405).json({ ok: false, error: "method_not_allowed" });
  }

  if (!originAllowed) {
    return response.status(403).json({ ok: false, error: "origin_not_allowed" });
  }

  if (!receiverConfigured) {
    return response.status(503).json({ ok: false, error: "lead_service_unconfigured" });
  }

  let parsedWebhookUrl;
  try {
    parsedWebhookUrl = new URL(webhookUrl);
  } catch {
    return response.status(503).json({ ok: false, error: "lead_service_invalid" });
  }

  if (parsedWebhookUrl.protocol !== "https:") {
    return response.status(503).json({ ok: false, error: "lead_service_invalid" });
  }

  const body = readBody(request);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return response.status(400).json({ ok: false, error: "invalid_lead" });
  }
  if (cleanText(body.companyWebsite, 200)) {
    return response.status(202).json({ ok: true });
  }

  const lead = {
    payloadVersion: body.payloadVersion === undefined || body.payloadVersion === null || body.payloadVersion === ""
      ? 1
      : Number(body.payloadVersion),
    leadId: /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(cleanText(body.submissionId, 80))
      ? cleanText(body.submissionId, 80).toLowerCase()
      : randomUUID(),
    receivedAt: new Date().toISOString(),
    name: cleanText(body.name, 120),
    email: cleanText(body.email, 180).toLowerCase(),
    phone: cleanText(body.phone, 80),
    buyerType: cleanText(body.buyerType, 120),
    developmentRoute: cleanText(body.developmentRoute, 180),
    briefReadiness: cleanBriefReadiness(body.briefReadiness),
    product: cleanText(body.product, 120),
    model: cleanText(body.model, 120),
    productUrl: cleanInquiryUrl(body.productUrl, true),
    quantity: cleanText(body.quantity, 120),
    market: cleanText(body.market, 120),
    timeline: cleanText(body.timeline, 160),
    projectDetails: cleanText(body.projectDetails, 3000),
    message: cleanText(body.message, 12000),
    sourcePage: cleanText(body.sourcePage, 500),
    landingPage: cleanInquiryUrl(body.landingPage),
    referrer: cleanInquiryUrl(body.referrer),
    trafficChannel: cleanText(body.trafficChannel, 80),
    trafficSource: cleanText(body.trafficSource, 120),
    campaign: cleanCampaign(body.campaign),
  };

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)
    && typeof body.email === "string" && body.email.trim().length <= 180;
  const fieldsFit = Object.entries({ name: 120, product: 120, model: 120, phone: 80, quantity: 120, market: 120, timeline: 160, projectDetails: 3000, message: 12000 })
    .every(([field, limit]) => body[field] == null || typeof body[field] === "string" && body[field].trim().length <= limit);
  const supportedPayloadVersion = lead.payloadVersion === 1 || lead.payloadVersion === 2;
  const versionedRequiredFieldsPresent = lead.payloadVersion < 2 || Boolean(lead.projectDetails);
  if (!fieldsFit || !supportedPayloadVersion || !lead.name || !validEmail || !versionedRequiredFieldsPresent || !lead.product || !lead.message || body.consent !== true) {
    return response.status(400).json({ ok: false, error: "invalid_lead" });
  }

  const turnstileToken = cleanText(body.turnstileToken, 2400);
  if (!turnstileToken) {
    return response.status(400).json({ ok: false, error: "human_verification_required" });
  }
  const remoteIp = cleanText(request.headers["x-forwarded-for"], 240).split(",")[0].trim();
  try {
    const humanVerified = await verifyTurnstile({
      token: turnstileToken,
      secret: turnstileSecret,
      remoteIp,
      idempotencyKey: verificationIdempotencyKey(lead.leadId, turnstileToken),
    });
    if (!humanVerified) {
      return response.status(400).json({ ok: false, error: "human_verification_failed" });
    }
  } catch {
    return response.status(502).json({ ok: false, error: "human_verification_unavailable" });
  }

  const webhookHeaders = { "Content-Type": "application/json" };
  webhookHeaders.Authorization = `Bearer ${webhookSecret}`;

  try {
    const webhookBody = JSON.stringify({
      event: "lead.created",
      source: "glorystarwears.com",
      lead,
    });
    let deliveryConfirmed = false;

    for (let attempt = 0; attempt < 2 && !deliveryConfirmed; attempt += 1) {
      try {
        const webhookResponse = await fetch(parsedWebhookUrl, {
          method: "POST",
          headers: webhookHeaders,
          body: webhookBody,
          signal: AbortSignal.timeout(3500),
          redirect: "error",
        });
        if (webhookResponse.ok) {
          const receipt = await webhookResponse.json().catch(() => null);
          deliveryConfirmed = receipt?.ok === true && receipt.leadId === lead.leadId;
        } else if (webhookResponse.status < 500) {
          if (webhookResponse.status === 409) return response.status(409).json({ ok: false, error: "inquiry_revision_conflict" });
          if (webhookResponse.status === 429) return response.status(429).json({ ok: false, error: "rate_limited" });
          break;
        }
      } catch {
        // Retry one transient network failure with the same idempotent lead ID.
      }
    }

    if (!deliveryConfirmed) return response.status(502).json({ ok: false, error: "lead_delivery_failed" });
  } catch {
    return response.status(502).json({ ok: false, error: "lead_delivery_failed" });
  }

  return response.status(201).json({ ok: true, leadId: lead.leadId });
};
