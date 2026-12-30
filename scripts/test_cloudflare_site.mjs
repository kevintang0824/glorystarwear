import assert from "node:assert/strict";
import site, { handleLead } from "../workers/site/index.js";
import www from "../workers/site/www-redirect.js";

const env = {
  LEAD_WEBHOOK_URL: "https://receiver.example/leads",
  LEAD_WEBHOOK_SECRET: "synthetic-receiver-secret",
  TURNSTILE_SECRET_KEY: "synthetic-verification-secret",
  TURNSTILE_SITE_KEY: "synthetic-public-key",
};
const originalFetch = globalThis.fetch;
const calls = [];
globalThis.fetch = async (url, options) => {
  calls.push({ url: String(url), options });
  if (String(url).includes("siteverify")) return Response.json({ success: true, hostname: "glorystarwears.com" });
  return Response.json({ ok: true, leadId: JSON.parse(options.body).lead.leadId }, { status: 201 });
};
const payload = {
  payloadVersion: 2, submissionId: "d5163dbe-7f62-4abf-9a31-2e7be64f4c35",
  name: "Synthetic migration test", email: "migration@example.com",
  product: "Training wear", projectDetails: "Local migration regression only.",
  message: "Local migration regression only.", consent: true, turnstileToken: "synthetic-token",
};
const request = (value, origin = "https://glorystarwears.com", extra = {}) => new Request("https://glorystarwears.com/api/lead", {
  method: "POST", headers: { "Content-Type": "application/json", Origin: origin, ...extra },
  body: typeof value === "string" ? value : JSON.stringify(value),
});

try {
  // Per-request bindings must not bleed into a concurrent site's environment.
  const [configured, unconfigured] = await Promise.all([
    handleLead(new Request("https://glorystarwears.com/api/lead"), env),
    handleLead(new Request("https://glorystarwears.com/api/lead"), {}),
  ]);
  assert.equal((await configured.json()).configured, true);
  assert.equal((await unconfigured.json()).configured, false);

  const accepted = await handleLead(request(payload, undefined, { "CF-Connecting-IP": "192.0.2.1", "X-Forwarded-For": "198.51.100.1" }), env);
  assert.equal(accepted.status, 201);
  assert.equal((await accepted.json()).leadId, payload.submissionId);
  assert.equal(calls.length, 2);
  assert.equal(new URLSearchParams(calls[0].options.body).get("remoteip"), "192.0.2.1");
  assert.equal(calls[1].options.headers.Authorization, `Bearer ${env.LEAD_WEBHOOK_SECRET}`);
  assert.equal(accepted.headers.get("Cache-Control"), "no-store");
  assert.equal(accepted.headers.get("Access-Control-Allow-Origin"), "https://glorystarwears.com");

  calls.length = 0;
  for (const [req, expected] of [
    [request(payload, "https://attacker.example"), 403],
    [request({ ...payload, consent: false }), 400],
    [request({ ...payload, turnstileToken: "" }), 400],
    [request("{broken"), 400],
    [request("[]"), 400],
    [request("x".repeat(128 * 1024 + 1)), 413],
    [request(payload, undefined, { "Content-Type": "text/plain" }), 415],
  ]) assert.equal((await handleLead(req, env)).status, expected);
  assert.equal(calls.length, 0, "Invalid requests cannot verify or deliver an inquiry");

  const preflight = await handleLead(new Request("https://glorystarwears.com/api/lead", {
    method: "OPTIONS", headers: { Origin: "https://glorystarwears.com" },
  }), env);
  assert.equal(preflight.status, 204);
  assert.equal(await preflight.text(), "");
  assert.equal((await site.fetch(new Request("https://glorystarwears.com/api/lead.js"), env)).status, 404);
  const redirect = www.fetch(new Request("http://www.glorystarwears.com/fr/products/yoga-wear.html?utm_source=test"));
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get("Location"), "https://glorystarwears.com/fr/products/yoga-wear.html?utm_source=test");
  console.log("Cloudflare adapter passed: request isolation, confirmed delivery, IP forwarding, rejection paths, byte limits, CORS and www redirects.");
} finally {
  globalThis.fetch = originalFetch;
}
