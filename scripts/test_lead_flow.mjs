import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const leadHandler = require("../api/lead.js");

class MockResponse {
  constructor() {
    this.headers = new Map();
    this.statusCode = 200;
    this.body = null;
  }

  setHeader(name, value) {
    this.headers.set(name.toLowerCase(), value);
    return this;
  }

  status(value) {
    this.statusCode = value;
    return this;
  }

  json(value) {
    this.body = value;
    return this;
  }

  end() {
    return this;
  }
}

const request = (method, body = {}, origin = "https://glorystarwears.com") => ({
  method,
  body,
  headers: { origin },
});

const validLead = {
  payloadVersion: 2,
  submissionId: "d5163dbe-7f62-4abf-9a31-2e7be64f4c35",
  turnstileToken: "synthetic-turnstile-token",
  name: "Flow Test",
  email: "flow-test@example.com",
  phone: "",
  buyerType: "Established brand",
  developmentRoute: "OEM from our tech pack",
  briefReadiness: { version: 1, completed: 6, total: 7, level: "review-ready" },
  product: "Tech pack review and development",
  quantity: "100 pcs",
  market: "USA",
  timeline: "Sample first",
  projectDetails: "Synthetic CI project detail. Do not contact or process this request.",
  message: "Synthetic CI request. Do not contact.",
  companyWebsite: "",
  consent: true,
  sourcePage: "Flow test (/resources/custom-sportswear-tech-pack.html)",
  landingPage: "/resources/custom-sportswear-tech-pack.html",
  referrer: "https://www.google.com/",
  trafficChannel: "Organic Search",
  trafficSource: "google",
  campaign: {},
};

const originalFetch = globalThis.fetch;
const previousUrl = process.env.LEAD_WEBHOOK_URL;
const previousSecret = process.env.LEAD_WEBHOOK_SECRET;
const previousTurnstileSecret = process.env.TURNSTILE_SECRET_KEY;
const previousTurnstileSiteKey = process.env.TURNSTILE_SITE_KEY;

process.env.LEAD_WEBHOOK_URL = "https://receiver.example/leads";
process.env.LEAD_WEBHOOK_SECRET = "ci-only-webhook-secret";
process.env.TURNSTILE_SECRET_KEY = "ci-only-turnstile-secret";
process.env.TURNSTILE_SITE_KEY = "0x4AAAAAAACIOnlySiteKey";

try {
  const statusResponse = new MockResponse();
  await leadHandler(request("GET"), statusResponse);
  assert.equal(statusResponse.statusCode, 200);
  assert.deepEqual(statusResponse.body, {
    configured: true,
    turnstileSiteKey: process.env.TURNSTILE_SITE_KEY,
  });

  const deliveryCalls = [];
  const verificationKeys = [];
  globalThis.fetch = async (url, options) => {
    if (String(url).includes("/turnstile/v0/siteverify")) {
      verificationKeys.push(new URLSearchParams(options.body).get("idempotency_key"));
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, hostname: "glorystarwears.com" }),
      };
    }
    deliveryCalls.push({ url: String(url), options });
    return Response.json({ ok: true, leadId: JSON.parse(options.body).lead.leadId }, { status: 201 });
  };

  const successResponse = new MockResponse();
  await leadHandler(request("POST", validLead), successResponse);
  assert.equal(successResponse.statusCode, 201);
  assert.equal(successResponse.body.ok, true);
  assert.equal(successResponse.body.leadId, validLead.submissionId);
  assert.equal(deliveryCalls.length, 1);
  assert.equal(deliveryCalls[0].url, process.env.LEAD_WEBHOOK_URL);
  assert.equal(deliveryCalls[0].options.headers.Authorization, `Bearer ${process.env.LEAD_WEBHOOK_SECRET}`);
  const deliveredEvent = JSON.parse(deliveryCalls[0].options.body);
  assert.equal(deliveredEvent.event, "lead.created");
  assert.equal(deliveredEvent.lead.leadId, validLead.submissionId);
  assert.deepEqual(deliveredEvent.lead.briefReadiness, validLead.briefReadiness);

  const searchAppLead = {
    ...validLead,
    referrer: "android-app://com.google.android.googlequicksearchbox/https/www.google.com",
    trafficChannel: "organic_search",
    trafficSource: "google",
    message: `${validLead.message}\n\nAttribution Basis: referrer`,
  };
  const searchAppResponse = new MockResponse();
  await leadHandler(request("POST", searchAppLead), searchAppResponse);
  assert.equal(searchAppResponse.statusCode, 201);
  const searchAppEvent = JSON.parse(deliveryCalls.at(-1).options.body);
  assert.equal(searchAppEvent.lead.referrer, searchAppLead.referrer);
  assert.equal(searchAppEvent.lead.trafficChannel, "organic_search");
  assert.equal(searchAppEvent.lead.trafficSource, "google");
  assert.ok(searchAppEvent.lead.message.endsWith("Attribution Basis: referrer"));

  assert.match(verificationKeys[0], /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(verificationKeys[0], verificationKeys[1], "The same token and inquiry retain the same verification retry key");
  const renewedLead = { ...validLead, turnstileToken: "synthetic-renewed-token" };
  const renewedResponse = new MockResponse();
  await leadHandler(request("POST", renewedLead), renewedResponse);
  assert.equal(renewedResponse.statusCode, 201);
  const renewedKey = verificationKeys.at(-1);
  assert.notEqual(renewedKey, verificationKeys[0], "A renewed token gets its own validation key");
  assert.equal(JSON.parse(deliveryCalls.at(-1).options.body).lead.leadId, validLead.submissionId, "Verification renewal must not change the persisted inquiry ID");
  const repeatedRenewal = new MockResponse();
  await leadHandler(request("POST", renewedLead), repeatedRenewal);
  assert.equal(repeatedRenewal.statusCode, 201);
  assert.equal(verificationKeys.at(-1), renewedKey);

  const legacyLead = { ...validLead };
  delete legacyLead.payloadVersion;
  delete legacyLead.buyerType;
  delete legacyLead.projectDetails;
  const legacyResponse = new MockResponse();
  await leadHandler(request("POST", legacyLead), legacyResponse);
  assert.equal(legacyResponse.statusCode, 201);
  assert.equal(legacyResponse.body.ok, true);

  let retryCount = 0;
  globalThis.fetch = async (url, options) => {
    if (String(url).includes("/turnstile/v0/siteverify")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, hostname: "glorystarwears.com" }),
      };
    }
    retryCount += 1;
    return retryCount === 1 ? { ok: false, status: 503 } : Response.json({ ok: true, leadId: JSON.parse(options.body).lead.leadId }, { status: 201 });
  };
  const retryResponse = new MockResponse();
  await leadHandler(request("POST", validLead), retryResponse);
  assert.equal(retryResponse.statusCode, 201);
  assert.equal(retryCount, 2);

  const invalidOriginResponse = new MockResponse();
  await leadHandler(request("POST", validLead, "https://attacker.example"), invalidOriginResponse);
  assert.equal(invalidOriginResponse.statusCode, 403);

  const invalidLeadResponse = new MockResponse();
  await leadHandler(request("POST", { ...validLead, consent: false }), invalidLeadResponse);
  assert.equal(invalidLeadResponse.statusCode, 400);

  for (const buyerType of ["", undefined]) {
    const optionalBuyerResponse = new MockResponse();
    await leadHandler(request("POST", { ...validLead, buyerType }), optionalBuyerResponse);
    assert.equal(optionalBuyerResponse.statusCode, 201, "Buyer type is optional for an initial inquiry");
  }

  for (const requiredField of ["name", "email", "product", "message", "projectDetails"]) {
    const missingFieldResponse = new MockResponse();
    await leadHandler(request("POST", { ...validLead, [requiredField]: "" }), missingFieldResponse);
    assert.equal(missingFieldResponse.statusCode, 400);
    assert.equal(missingFieldResponse.body.error, "invalid_lead");
  }

  const missingVerificationResponse = new MockResponse();
  await leadHandler(request("POST", { ...validLead, buyerType: "", turnstileToken: "" }), missingVerificationResponse);
  assert.equal(missingVerificationResponse.statusCode, 400);
  assert.equal(missingVerificationResponse.body.error, "human_verification_required");

  const unsupportedVersionResponse = new MockResponse();
  await leadHandler(request("POST", { ...validLead, payloadVersion: 3 }), unsupportedVersionResponse);
  assert.equal(unsupportedVersionResponse.statusCode, 400);
  assert.equal(unsupportedVersionResponse.body.error, "invalid_lead");

  for (const receipt of [{ ok: true }, { ok: false, leadId: validLead.submissionId }, { ok: true, leadId: "71f0db0e-36a1-4703-a5db-475eb93db043" }]) {
    globalThis.fetch = async (url) => String(url).includes("/siteverify")
      ? Response.json({ success: true, hostname: "glorystarwears.com" })
      : Response.json(receipt, { status: 201 });
    const unconfirmed = new MockResponse();
    await leadHandler(request("POST", validLead), unconfirmed);
    assert.equal(unconfirmed.statusCode, 502);
    assert.equal(unconfirmed.body.leadId, undefined);
  }

  globalThis.fetch = async () => assert.fail("Invalid inquiries must never reach an external service");
  for (const invalid of [{ name: {} }, { name: "  " }, { projectDetails: " ".repeat(4) }, { model: "x".repeat(121) }]) {
    const validation = new MockResponse();
    await leadHandler(request("POST", { ...validLead, ...invalid }), validation);
    assert.equal(validation.statusCode, 400);
  }

  console.log("Lead flow contract tests passed.");
} finally {
  globalThis.fetch = originalFetch;
  if (previousUrl === undefined) delete process.env.LEAD_WEBHOOK_URL;
  else process.env.LEAD_WEBHOOK_URL = previousUrl;
  if (previousSecret === undefined) delete process.env.LEAD_WEBHOOK_SECRET;
  else process.env.LEAD_WEBHOOK_SECRET = previousSecret;
  if (previousTurnstileSecret === undefined) delete process.env.TURNSTILE_SECRET_KEY;
  else process.env.TURNSTILE_SECRET_KEY = previousTurnstileSecret;
  if (previousTurnstileSiteKey === undefined) delete process.env.TURNSTILE_SITE_KEY;
  else process.env.TURNSTILE_SITE_KEY = previousTurnstileSiteKey;
}
