import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

// Exercise the actual consent/attribution code without loading Analytics or
// sending a real inquiry. Page changes reuse the same browser storage.
const script = await readFile(new URL("../script.js", import.meta.url), "utf8");
const trackingSource = script.slice(0, script.indexOf("\nif (isThankYouPage)"));
assert.ok(trackingSource.includes("trackSessionLanding();"));
const storage = () => {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
};

function visit({ path = "/", referrer = "", local = storage(), session = storage() } = {}) {
  const window = { location: new URL(path, "https://glorystarwears.com") };
  const loadedScripts = [];
  const document = {
    referrer,
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: () => null,
    createElement: () => ({ dataset: {} }),
    head: { append: (element) => loadedScripts.push(element) },
  };
  const context = vm.createContext({ window, document, localStorage: local, sessionStorage: session, URL, URLSearchParams });
  vm.runInContext(`${trackingSource}\nglobalThis.tracking = { saveAnalyticsConsent, trackEvent, pageAttribution, pageTrafficAttribution, getPageContext };`, context);
  const events = (name) => window.dataLayer.filter((entry) => entry[0] === "event" && entry[1] === name);
  return { ...context.tracking, events, loadedScripts, window, local, session };
}

const ai = visit({ path: "/private-label-activewear-manufacturer.html", referrer: "https://chatgpt.com/" });
assert.equal(ai.loadedScripts.length, 0, "Analytics must not load before consent");
assert.equal(ai.events("session_landing").length, 0);
ai.saveAnalyticsConsent("granted");
assert.equal(ai.loadedScripts.length, 1);
assert.equal(ai.events("session_landing").length, 1);
assert.equal(ai.events("ai_assistant_landing").length, 1);
assert.equal(ai.events("ai_assistant_landing")[0][2].ai_source, "chatgpt");
ai.saveAnalyticsConsent("granted");
assert.equal(ai.events("ai_assistant_landing").length, 1, "Repeated consent must not duplicate a landing");

const contact = visit({ path: "/contact.html", referrer: "https://glorystarwears.com/private-label-activewear-manufacturer.html", local: ai.local, session: ai.session });
assert.equal(contact.events("session_landing").length, 0, "Navigation must not duplicate a landing");
contact.trackEvent("lead_submit_success", { product_interest: "private_label" });
assert.equal(contact.events("generate_lead")[0][2].traffic_source, "chatgpt");
assert.equal(contact.events("generate_lead")[0][2].traffic_channel, "ai_assistant");
assert.equal(contact.events("generate_lead")[0][2].traffic_attribution_basis, "referrer");

const pending = visit({ path: "/fr/custom-teamwear-uniforms.html", referrer: "https://www.perplexity.ai/" });
pending.saveAnalyticsConsent("denied");
assert.equal(pending.loadedScripts.length, 0);
assert.equal(pending.events("session_landing").length, 0);
const later = visit({ path: "/fr/contact.html", referrer: "https://glorystarwears.com/fr/custom-teamwear-uniforms.html", local: pending.local, session: pending.session });
later.saveAnalyticsConsent("granted");
const deferred = later.events("ai_assistant_landing");
assert.equal(deferred.length, 1);
assert.equal(deferred[0][2].page_path, "/fr/custom-teamwear-uniforms.html");
assert.equal(deferred[0][2].page_type, "commercial_landing");
assert.equal(deferred[0][2].ai_source, "perplexity");
assert.equal(deferred[0][2].traffic_attribution_basis, "referrer");
later.saveAnalyticsConsent("denied");
later.trackEvent("contact_click");
assert.equal(later.events("contact_click").length, 0, "Revoking consent must stop event sends");

const direct = visit();
const internal = visit({ path: "/contact.html?utm_source=internal_banner&utm_medium=referral", referrer: "https://glorystarwears.com/", session: direct.session });
assert.equal(internal.pageAttribution.referrer, "", "An empty first referrer is a valid direct visit");
assert.equal(internal.pageTrafficAttribution.channel, "direct");
assert.equal(Object.keys(internal.pageAttribution.campaign).length, 0, "Later UTMs must not overwrite first touch");

const campaign = visit({ path: "/?utm_source=chatgpt.com&utm_medium=referral" });
const changedCampaign = visit({ path: "/contact.html?utm_source=google&utm_medium=cpc", session: campaign.session });
assert.equal(changedCampaign.pageTrafficAttribution.source, "chatgpt");
assert.equal(changedCampaign.pageAttribution.campaign.utm_source, "chatgpt.com");
assert.equal(changedCampaign.getPageContext("/zh-cn/").pageType, "home");
assert.equal(changedCampaign.getPageContext("/es/products/").pageType, "product_hub");
assert.equal(changedCampaign.getPageContext("/ru/resources/").pageType, "resource_hub");

let sourceCases = 0;
const expectSource = (input, channel, source, basis) => {
  const page = visit(input);
  assert.equal(page.pageTrafficAttribution.channel, channel, JSON.stringify(input));
  assert.equal(page.pageTrafficAttribution.source, source, JSON.stringify(input));
  assert.equal(page.pageTrafficAttribution.basis, basis, JSON.stringify(input));
  assert.equal(page.loadedScripts.length, 0, "Classifying traffic must not load Analytics without consent");
  sourceCases += 1;
  return page;
};

// Official web origins, legacy image/mobile hosts and the native Android
// origin documented by Google. Local domains must not require a broad regex.
for (const referrer of [
  "https://www.google.com/", "https://google.co.uk/", "https://www.google.co.jp/",
  "https://www.google.com.br/", "https://www.google.co.za/", "https://www.google.com.hk/",
  "https://www.google.es/", "https://m.google.com/", "https://images.google.com/",
  "android-app://com.google.android.googlequicksearchbox/https/www.google.com",
  "android-app://com.google.android.googlequicksearchbox/https/www.google.co.jp/",
]) expectSource({ referrer }, "organic_search", "google", "referrer");

for (const referrer of [
  "https://google.com.evil.example/", "https://www.google.invalid/",
  "https://notgoogle.com/", "https://google.search.example/",
  "https://mail.google.com/", "https://translate.google.com/", "https://drive.google.com/",
  "https://com.google.android.googlequicksearchbox/https/www.google.com",
  "android-app://com.google.android.googlequicksearchbox.evil/https/www.google.com",
  "android-app://com.google.android.googlequicksearchbox/https/google.com.evil.example",
  "android-app://com.google.android.googlequicksearchbox/https/example.com",
]) {
  const host = new URL(referrer).hostname.replace(/^www\./, "");
  expectSource({ referrer }, "referral", host, "referrer");
}

for (const source of ["chatgpt", "perplexity", "gemini", "copilot", "claude", "meta_ai", "deepseek", "qwen", "kimi"]) {
  const tagged = expectSource({ path: `/?utm_source=${source}&utm_medium=referral` }, "ai_assistant", source, "campaign");
  tagged.saveAnalyticsConsent("granted");
  assert.equal(tagged.events("ai_assistant_landing")[0][2].traffic_attribution_basis, "campaign");
}
expectSource({ path: "/?utm_source=chatgpt.com&utm_medium=referral" }, "ai_assistant", "chatgpt", "campaign");

for (const source of ["newsletter", "partner", "notchatgpt", "claude-offer", "chatgpt.com.evil.example"]) {
  for (const referrer of ["https://www.google.com/", "https://chatgpt.com/"]) {
    const page = expectSource({ path: `/?utm_source=${source}&utm_medium=referral`, referrer }, "campaign", source, "campaign");
    page.saveAnalyticsConsent("granted");
    assert.equal(page.events("ai_assistant_landing").length, 0, "An unrelated campaign must not inherit an AI referrer");
  }
}

expectSource({ path: "/?utm_source=google&utm_medium=organic", referrer: "https://chatgpt.com/" }, "organic_search", "google", "campaign");
expectSource({ path: "/?gclid=synthetic-click-id", referrer: "https://chatgpt.com/" }, "paid_search", "google_ads", "campaign");
expectSource({ path: "/?msclkid=synthetic-click-id", referrer: "https://www.google.com/" }, "paid_search", "microsoft_ads", "campaign");
expectSource({ path: "/?utm_medium=cpc", referrer: "https://chatgpt.com/" }, "paid_search", "paid_campaign", "campaign");
expectSource({ path: "/?utm_source=facebook&utm_medium=cpc" }, "paid_social", "facebook", "campaign");
expectSource({ path: "/?utm_source=linkedin.com&utm_medium=paid_social" }, "paid_social", "linkedin.com", "campaign");
expectSource({ path: "/?utm_source=chatgpt&utm_medium=paid_social" }, "paid_social", "chatgpt", "campaign");
expectSource({ path: "/?utm_source=banner&utm_medium=display", referrer: "https://www.google.com/" }, "display", "banner", "campaign");
expectSource({ path: "/?utm_source=facebook&utm_medium=cpc&gclid=synthetic-click-id" }, "paid_search", "facebook", "campaign");
expectSource({ path: "/?utm_source=weekly&utm_medium=email", referrer: "https://www.google.com/" }, "email", "weekly", "campaign");
expectSource({ path: "/?utm_source=supplier&utm_medium=partner", referrer: "https://chatgpt.com/" }, "partner", "supplier", "campaign");
for (const referrer of ["https://glorystarwears.com/products/", "https://www.glorystarwears.com/zh-cn/"]) {
  expectSource({ path: "/contact.html", referrer }, "direct", "direct", "direct");
}
expectSource({}, "direct", "direct", "direct");

// A real first touch remains the source on later product/contact pages, even
// when consent is deferred or the next URL contains unrelated campaign tags.
const appLanding = visit({ path: "/products/esports-jerseys.html", referrer: "android-app://com.google.android.googlequicksearchbox/https/www.google.com" });
const appContact = visit({ path: "/contact.html?utm_source=internal&utm_medium=referral", referrer: "https://glorystarwears.com/products/esports-jerseys.html", session: appLanding.session, local: appLanding.local });
appContact.saveAnalyticsConsent("granted");
appContact.trackEvent("lead_submit_success", { product_interest: "Custom esports jerseys" });
const appLead = appContact.events("generate_lead")[0][2];
assert.equal(appLead.traffic_source, "google");
assert.equal(appLead.traffic_channel, "organic_search");
assert.equal(appLead.traffic_attribution_basis, "referrer");
assert.equal(appContact.events("session_landing")[0][2].page_path, "/products/esports-jerseys.html");
appContact.saveAnalyticsConsent("granted");
assert.equal(appContact.events("session_landing").length, 1);

// Exercise the actual outgoing brief builders without sending anything.
const briefSource = script.slice(script.indexOf("const getInquiryProductContext ="), script.indexOf("const setFormNote ="));
const formValues = new Map(Object.entries({ name: "Synthetic Test", email: "test@example.com", product: "Custom esports jerseys", message: "Synthetic local regression; never submit.", consent: "on" }));
const form = { querySelector: () => null };
const briefContext = vm.createContext({
  URL,
  document: { referrer: "https://glorystarwears.com/es/products/esports-jerseys.html?private=omit" },
  window: { location: { origin: "https://glorystarwears.com", pathname: "/es/contact.html" } },
  siteOrigin: "https://glorystarwears.com",
  readInquirySource: () => null,
  parseProductPagePath: (path) => path.includes("/products/") ? { path, slug: "esports-jerseys" } : null,
  FormData: class { get(key) { return formValues.get(key) ?? ""; } },
  readAttribution: () => appContact.pageAttribution,
  pageAttribution: appContact.pageAttribution,
  classifyAttribution: () => appContact.pageTrafficAttribution,
  isContactPage: true, readStoredProductDirection: () => null,
  readStoredProductShortlist: () => [], readStoredFabricShortlist: () => [],
  getInquirySource: () => "/products/esports-jerseys.html",
  getQuoteReadiness: () => ({ completedCount: 1, totalCount: 7, level: { key: "starting" } }),
  quoteSubmissionIds: new WeakMap(), turnstileStates: new WeakMap(),
  crypto: { randomUUID: () => "db153e2d-1ab5-4ee0-93d0-543bfac83f3e" },
});
vm.runInContext(`${briefSource}\nglobalThis.builders = { getInquiryLines, getInquiryPayload };`, briefContext);
assert.ok(briefContext.builders.getInquiryLines(form).includes("Attribution Basis: referrer"));
const brief = briefContext.builders.getInquiryLines(form);
assert.ok(brief.includes("Site: GloryStarWear (glorystarwears.com)"));
assert.ok(brief.includes("Model / SKU: esports-jerseys"));
assert.ok(brief.includes("Product URL: https://glorystarwears.com/es/products/esports-jerseys.html"));
assert.ok(brief.includes(formValues.get("message")));
assert.ok(!brief.join(" ").includes("private=omit"));
const payload = briefContext.builders.getInquiryPayload(form);
assert.equal(payload.productUrl, "https://glorystarwears.com/es/products/esports-jerseys.html");
assert.equal(payload.model, "esports-jerseys");
assert.equal(payload.trafficChannel, "organic_search");
assert.equal(payload.trafficSource, "google");
assert.equal(payload.projectDetails, formValues.get("message"));
assert.ok(payload.message.endsWith("Attribution Basis: referrer"));

console.log(`${sourceCases} source classifications and inquiry-source continuity checks passed.`);
console.log("Traffic attribution and consent regression checks passed.");
