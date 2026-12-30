const header = document.querySelector("[data-header]");
const menuToggle = document.querySelector("[data-menu-toggle]");
const mobileNav = document.querySelector("[data-mobile-nav]");
const quoteForms = document.querySelectorAll("[data-quote-form]");
const catalogGrid = document.querySelector("[data-catalog-grid]");
const siteOrigin = "https://glorystarwears.com";
const salesEmail = "kevin@glorystarwears.com";
const whatsappNumber = "8618020755949";
const isContactPage = window.location.pathname.endsWith("/contact.html");
const isThankYouPage = window.location.pathname.endsWith("/thank-you.html");
const localePrefix = window.location.pathname.match(/^\/(fr|es|pt|ru|zh-cn)(?=\/|$)/)?.[1] || "";
const localizedSitePath = (path) => `${localePrefix ? `/${localePrefix}` : ""}${path}`;
const localeUi = (() => {
  try { return JSON.parse(document.getElementById("locale-ui")?.textContent || "{}"); } catch { return {}; }
})();
const localeText = (key, fallback) => localeUi[key] || fallback;
const inquirySourceKey = "glorystarwear-inquiry-source";
const buyerPathStorageKey = "glorystarwear-buyer-path";
const productDirectionStorageKey = "glorystarwear-product-direction";
const productShortlistStorageKey = "glorystarwear-product-shortlist";
const fabricShortlistStorageKey = "glorystarwear-fabric-shortlist";
const attributionStorageKey = "glorystarwear-attribution";
const leadReceiptStorageKey = "glorystarwear-lead-receipt";
const quoteSubmissionIds = new WeakMap();
const turnstileStates = new WeakMap();
let turnstileScriptPromise = null;
let turnstileLoadSequence = 0;
const leadReceiptLifetimeMilliseconds = 15 * 60 * 1000;
const googleAnalyticsMeasurementId = "G-3QHK9TGCHQ";
const analyticsConsentStorageKey = "glorystarwear-analytics-consent-v1";
const analyticsConsentOptions = new Set(["granted", "denied"]);
const campaignParameterNames = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "msclkid",
];

window.dataLayer = window.dataLayer || [];
window.siteDataLayer = window.siteDataLayer || [];
window.gtag = window.gtag || function gtag() {
  window.dataLayer.push(arguments);
};

const readAnalyticsConsent = () => {
  try {
    const preference = localStorage.getItem(analyticsConsentStorageKey) || "";
    return analyticsConsentOptions.has(preference) ? preference : "";
  } catch {
    return "";
  }
};

let analyticsConsentPreference = readAnalyticsConsent();
let googleAnalyticsLoaded = false;

window.gtag("consent", "default", {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "denied",
  wait_for_update: 500,
});

if (analyticsConsentPreference) {
  window.gtag("consent", "update", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: analyticsConsentPreference,
  });
}

const loadGoogleAnalytics = () => {
  if (googleAnalyticsLoaded || analyticsConsentPreference !== "granted") return;
  googleAnalyticsLoaded = true;

  const googleTag = document.createElement("script");
  googleTag.async = true;
  googleTag.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(googleAnalyticsMeasurementId)}`;
  googleTag.dataset.googleAnalytics = googleAnalyticsMeasurementId;
  document.head.append(googleTag);

  window.gtag("js", new Date());
  window.gtag("config", googleAnalyticsMeasurementId, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_flags: "SameSite=Lax;Secure",
    send_page_view: true,
  });
};

if (analyticsConsentPreference === "granted") {
  loadGoogleAnalytics();
}

const saveAnalyticsConsent = (preference) => {
  analyticsConsentPreference = analyticsConsentOptions.has(preference) ? preference : "denied";
  try {
    localStorage.setItem(analyticsConsentStorageKey, analyticsConsentPreference);
  } catch {
    // The choice remains active for this page when browser storage is unavailable.
  }

  window.gtag("consent", "update", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: analyticsConsentPreference,
  });

  if (analyticsConsentPreference === "granted") {
    loadGoogleAnalytics();
    trackSessionLanding();
    window.gtag("event", "analytics_consent_update", {
      consent_state: "granted",
      page_path: window.location.pathname,
    });
  }
};

const setupAnalyticsConsentControls = () => {
  const banner = document.createElement("div");
  banner.className = "analytics-consent-banner";
  banner.setAttribute("data-analytics-consent-banner", "");
  banner.setAttribute("role", "dialog");
  banner.setAttribute("aria-modal", "false");
  banner.setAttribute("aria-labelledby", "analytics-consent-title");
  banner.hidden = true;
  banner.innerHTML = `
    <div>
      <p class="eyebrow">${localeText("analytics_optional", "Optional analytics")}</p>
      <h2 id="analytics-consent-title">${localeText("analytics_heading", "Help us understand which pages are useful")}</h2>
      <p>${localeText("analytics_description", "With your permission, Google Analytics measures page visits and actions such as quote starts, confirmed inquiries, contact clicks, and checklist downloads. We do not send contact names, email addresses, phone numbers, or message text to Analytics.")}</p>
      <a href="${new URL(localizedSitePath("/privacy.html"), window.location.href).href}">${localeText("nav_privacy", "Read the privacy details")}</a>
    </div>
    <div class="analytics-consent-actions">
      <button class="button primary" type="button" data-analytics-accept>${localeText("analytics_allow", "Allow analytics")}</button>
      <button class="button secondary" type="button" data-analytics-decline>${localeText("analytics_decline", "Decline")}</button>
    </div>
  `;
  document.body.append(banner);

  const openConsentControls = () => {
    banner.hidden = false;
    window.requestAnimationFrame(() => banner.querySelector("[data-analytics-accept]")?.focus());
  };

  const closeConsentControls = () => {
    banner.hidden = true;
  };

  banner.querySelector("[data-analytics-accept]")?.addEventListener("click", () => {
    saveAnalyticsConsent("granted");
    closeConsentControls();
  });
  banner.querySelector("[data-analytics-decline]")?.addEventListener("click", () => {
    saveAnalyticsConsent("denied");
    closeConsentControls();
  });

  document.querySelectorAll("[data-manage-analytics-consent]").forEach((control) => {
    control.addEventListener("click", openConsentControls);
  });

  if (!analyticsConsentPreference) {
    openConsentControls();
  }
};

// Google supported domains, reviewed 2026-11-17: https://www.google.com/supported_domains
const googleSearchDomains = new Set([
  "google.com", "google.ad", "google.ae", "google.com.af", "google.com.ag", "google.al",
  "google.am", "google.co.ao", "google.com.ar", "google.as", "google.at", "google.com.au",
  "google.az", "google.ba", "google.com.bd", "google.be", "google.bf", "google.bg",
  "google.com.bh", "google.bi", "google.bj", "google.com.bn", "google.com.bo", "google.com.br",
  "google.bs", "google.bt", "google.co.bw", "google.by", "google.com.bz", "google.ca",
  "google.cd", "google.cf", "google.cg", "google.ch", "google.ci", "google.co.ck",
  "google.cl", "google.cm", "google.cn", "google.com.co", "google.co.cr", "google.com.cu",
  "google.cv", "google.com.cy", "google.cz", "google.de", "google.dj", "google.dk",
  "google.dm", "google.com.do", "google.dz", "google.com.ec", "google.ee", "google.com.eg",
  "google.es", "google.com.et", "google.fi", "google.com.fj", "google.fm", "google.fr",
  "google.ga", "google.ge", "google.gg", "google.com.gh", "google.com.gi", "google.gl",
  "google.gm", "google.gr", "google.com.gt", "google.gy", "google.com.hk", "google.hn",
  "google.hr", "google.ht", "google.hu", "google.co.id", "google.ie", "google.co.il",
  "google.im", "google.co.in", "google.iq", "google.is", "google.it", "google.je",
  "google.com.jm", "google.jo", "google.co.jp", "google.co.ke", "google.com.kh", "google.ki",
  "google.kg", "google.co.kr", "google.com.kw", "google.kz", "google.la", "google.com.lb",
  "google.li", "google.lk", "google.co.ls", "google.lt", "google.lu", "google.lv",
  "google.com.ly", "google.co.ma", "google.md", "google.me", "google.mg", "google.mk",
  "google.ml", "google.com.mm", "google.mn", "google.com.mt", "google.mu", "google.mv",
  "google.mw", "google.com.mx", "google.com.my", "google.co.mz", "google.com.na", "google.com.ng",
  "google.com.ni", "google.ne", "google.nl", "google.no", "google.com.np", "google.nr",
  "google.nu", "google.co.nz", "google.com.om", "google.com.pa", "google.com.pe", "google.com.pg",
  "google.com.ph", "google.com.pk", "google.pl", "google.pn", "google.com.pr", "google.ps",
  "google.pt", "google.com.py", "google.com.qa", "google.ro", "google.ru", "google.rw",
  "google.com.sa", "google.com.sb", "google.sc", "google.se", "google.com.sg", "google.sh",
  "google.si", "google.sk", "google.com.sl", "google.sn", "google.so", "google.sm",
  "google.sr", "google.st", "google.com.sv", "google.td", "google.tg", "google.co.th",
  "google.com.tj", "google.tl", "google.tm", "google.tn", "google.to", "google.com.tr",
  "google.tt", "google.com.tw", "google.co.tz", "google.com.ua", "google.co.ug", "google.co.uk",
  "google.com.uy", "google.co.uz", "google.com.vc", "google.co.ve", "google.co.vi", "google.com.vn",
  "google.vu", "google.ws", "google.rs", "google.co.za", "google.co.zm", "google.co.zw",
  "google.cat",
]);

const attributionHostGroups = {
  ai_assistant: [
    ["chatgpt", ["chatgpt.com", "chat.openai.com"]],
    ["perplexity", ["perplexity.ai"]],
    ["gemini", ["gemini.google.com"]],
    ["copilot", ["copilot.microsoft.com"]],
    ["claude", ["claude.ai"]],
    ["you.com", ["you.com"]],
    ["meta_ai", ["meta.ai"]],
    ["deepseek", ["chat.deepseek.com", "deepseek.com"]],
    ["qwen", ["qwen.ai", "tongyi.aliyun.com"]],
    ["kimi", ["kimi.com", "moonshot.cn"]],
  ],
  organic_search: [
    ["google", ["google.com", "google.co.uk", "google.ca", "google.com.au", "google.de", "google.fr"]],
    ["bing", ["bing.com"]],
    ["yahoo", ["search.yahoo.com"]],
    ["duckduckgo", ["duckduckgo.com"]],
    ["yandex", ["yandex.com", "yandex.ru"]],
    ["baidu", ["baidu.com"]],
  ],
  organic_social: [
    ["linkedin", ["linkedin.com", "lnkd.in"]],
    ["youtube", ["youtube.com", "youtu.be"]],
    ["facebook", ["facebook.com", "m.facebook.com"]],
    ["instagram", ["instagram.com"]],
    ["pinterest", ["pinterest.com"]],
    ["reddit", ["reddit.com"]],
    ["x", ["x.com", "twitter.com", "t.co"]],
    ["tiktok", ["tiktok.com"]],
  ],
};

const getHostname = (value) => {
  if (!value) return "";

  try {
    return new URL(value).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
};

const hostnameMatches = (hostname, domain) =>
  hostname === domain || hostname.endsWith(`.${domain}`);

// The reviewed Google supported-domain list is defined beside the host groups.
// Match complete domains, not arbitrary hosts containing "google.".
const isGoogleSearchHostname = (hostname) => googleSearchDomains.has(hostname) ||
  ["www.", "m.", "images."].some((prefix) =>
    hostname.startsWith(prefix) && googleSearchDomains.has(hostname.slice(prefix.length)));

const isGoogleSearchAppReferrer = (value) => {
  try {
    const referrer = new URL(value);
    if (referrer.protocol !== "android-app:" || referrer.hostname !== "com.google.android.googlequicksearchbox") return false;
    const path = referrer.pathname.match(/^\/https?\/([^/]+)\/?$/);
    return Boolean(path && isGoogleSearchHostname(path[1].toLowerCase()));
  } catch {
    return false;
  }
};

const findAttributionHost = (hostname, group) => {
  if (!hostname) return "";
  if (group === "organic_search" && isGoogleSearchHostname(hostname)) {
    return "google";
  }

  const match = attributionHostGroups[group].find(([platform, domains]) =>
    platform !== "google" && domains.some((domain) => hostnameMatches(hostname, domain)));
  return match?.[0] || "";
};

const classifyAttribution = (attribution) => {
  const campaign = attribution?.campaign || {};
  const source = String(campaign.utm_source || "").trim().toLowerCase();
  const medium = String(campaign.utm_medium || "").trim().toLowerCase();
  const referrerHost = getHostname(attribution?.referrer);
  const campaignHost = getHostname(
    source.includes(".") ? `https://${source.replace(/^https?:\/\//, "")}` : "",
  );
  // Explicit campaign sources take precedence even when they are plain names,
  // rather than domains. Do not borrow an unrelated browser referrer.
  const sourceHost = source ? campaignHost : referrerHost;
  const namedCampaignSource = (group) =>
    attributionHostGroups[group].find(([platform]) => platform === source)?.[0] || "";
  const hasCampaignSource = Boolean(source || medium || campaign.gclid || campaign.msclkid);
  const result = (channel, platform) => ({
    channel,
    source: platform,
    referrerHost,
    basis: hasCampaignSource ? "campaign" : referrerHost ? "referrer" : "direct",
  });
  const searchReferrerSource = isGoogleSearchAppReferrer(attribution?.referrer)
    ? "google" : findAttributionHost(referrerHost, "organic_search");
  const aiSource = findAttributionHost(sourceHost, "ai_assistant") ||
    namedCampaignSource("ai_assistant");

  if (
    campaign.gclid ||
    campaign.msclkid ||
    /^(cpc|ppc|paid|paid_search|paidsearch|paid_social|paid-social|paidsocial|display|cpm)$/.test(medium)
  ) {
    const paidSocial = /^(paid_social|paid-social|paidsocial)$/.test(medium) ||
      /^(cpc|ppc|paid)$/.test(medium) && Boolean(
        findAttributionHost(sourceHost, "organic_social") || namedCampaignSource("organic_social"));
    const channel = campaign.gclid || campaign.msclkid ? "paid_search"
      : paidSocial ? "paid_social" : /^(display|cpm)$/.test(medium) ? "display" : "paid_search";
    const platform = source || (campaign.gclid ? "google_ads" : campaign.msclkid ? "microsoft_ads" : "paid_campaign");
    return result(channel, platform);
  }

  if (/^(email|newsletter)$/.test(medium)) {
    return result("email", source || "email");
  }

  if (/^(affiliate|partner)$/.test(medium)) {
    return result("partner", source || referrerHost);
  }

  if (/^(social|organic_social)$/.test(medium)) {
    return result("organic_social", source || findAttributionHost(referrerHost, "organic_social") || referrerHost);
  }

  if (/^(organic|organic_search)$/.test(medium)) {
    return result("organic_search", source || searchReferrerSource || referrerHost);
  }

  const siteHosts = new Set(["glorystarwears.com", getHostname(window.location.href)]);
  if (!hasCampaignSource && siteHosts.has(referrerHost)) {
    return { channel: "direct", source: "direct", referrerHost: "", basis: "direct" };
  }

  if (aiSource) {
    return result("ai_assistant", aiSource);
  }

  const socialSource = findAttributionHost(sourceHost, "organic_social") || namedCampaignSource("organic_social");
  if (socialSource) {
    return result("organic_social", socialSource);
  }

  const searchSource = source
    ? findAttributionHost(campaignHost, "organic_search") || namedCampaignSource("organic_search")
    : searchReferrerSource;
  if (searchSource) {
    return result("organic_search", searchSource);
  }

  if (source || medium) {
    return result("campaign", source || medium);
  }

  if (referrerHost) {
    return result("referral", referrerHost);
  }

  return result("direct", "direct");
};

const readAttribution = () => {
  try {
    return JSON.parse(sessionStorage.getItem(attributionStorageKey));
  } catch {
    return null;
  }
};

const captureAttribution = () => {
  const storedAttribution = readAttribution();
  const searchParameters = new URLSearchParams(window.location.search);
  const campaign = Object.fromEntries(
    campaignParameterNames
      .filter((name) => searchParameters.has(name))
      .map((name) => [name, searchParameters.get(name).slice(0, 160)]),
  );
  const attribution = {
    landingPage: storedAttribution?.landingPage ?? window.location.href,
    referrer: storedAttribution?.referrer ?? document.referrer ?? "",
    firstSeenAt: storedAttribution?.firstSeenAt ?? new Date().toISOString(),
    campaign: storedAttribution?.campaign ?? campaign,
    analyticsLandingSent: storedAttribution?.analyticsLandingSent === true,
  };

  try {
    sessionStorage.setItem(attributionStorageKey, JSON.stringify(attribution));
  } catch {
    // Attribution remains available for this page when storage is unavailable.
  }

  return { attribution, isNewSession: !storedAttribution };
};

const { attribution: pageAttribution, isNewSession: isNewAttributionSession } = captureAttribution();
const pageTrafficAttribution = classifyAttribution(pageAttribution);

const getPageContext = (pathname = window.location.pathname) => {
  const path = pathname.toLowerCase().replace(/^\/(fr|es|pt|ru|zh-cn)(?=\/|$)/, "") || "/";
  if (path === "/" || path.endsWith("/index.html") && !path.includes("/blog/") && !path.includes("/products/") && !path.includes("/resources/")) {
    return { pageType: "home", contentGroup: "home" };
  }
  if (path === "/blog/" || path.endsWith("/blog/index.html")) {
    return { pageType: "blog_hub", contentGroup: "editorial" };
  }
  if (path.includes("/blog/")) {
    return { pageType: "blog_article", contentGroup: "editorial" };
  }
  if (path === "/products/" || path.endsWith("/products/index.html")) {
    return { pageType: "product_hub", contentGroup: "product_catalog" };
  }
  if (path.includes("/products/")) {
    return { pageType: "product_page", contentGroup: "product_catalog" };
  }
  if (path === "/resources/" || path.endsWith("/resources/index.html")) {
    return { pageType: "resource_hub", contentGroup: "buyer_resources" };
  }
  if (path.includes("/resources/")) {
    return { pageType: "resource_guide", contentGroup: "buyer_resources" };
  }
  if (/\/(contact|quote-checklist|thank-you)\.html$/.test(path)) {
    return { pageType: "conversion_page", contentGroup: "conversion" };
  }
  if (/\/(about-factory|certificates|case-studies|factory-video|editorial-policy)\.html$/.test(path)) {
    return { pageType: "trust_page", contentGroup: "trust" };
  }
  if (/\/(process|quality|fabrics|customization|one-stop-service)\.html$/.test(path)) {
    return { pageType: "operations_page", contentGroup: "operations" };
  }
  if (/\/(sportswear-manufacturer|private-label-activewear-manufacturer|custom-teamwear-uniforms|low-moq-sportswear-manufacturer)\.html$/.test(path)) {
    return { pageType: "commercial_landing", contentGroup: "manufacturing_services" };
  }
  return { pageType: "site_page", contentGroup: "site_information" };
};

const pageContext = getPageContext();

const trackEvent = (eventName, details = {}) => {
  const eventDetails = {
    event: eventName,
    page_path: window.location.pathname,
    page_type: pageContext.pageType,
    content_group: pageContext.contentGroup,
    traffic_channel: pageTrafficAttribution.channel,
    traffic_source: pageTrafficAttribution.source,
    traffic_attribution_basis: pageTrafficAttribution.basis,
    referrer_host: pageTrafficAttribution.referrerHost,
    ...details,
  };
  window.siteDataLayer.push(eventDetails);

  if (analyticsConsentPreference !== "granted") return;
  window.dataLayer.push({ ...eventDetails, event: `gsw_${eventName}` });
  const { event: _dataLayerEvent, ...googleEventDetails } = eventDetails;
  window.gtag("event", eventName, googleEventDetails);

  if (eventName === "lead_submit_success") {
    window.gtag("event", "generate_lead", {
      lead_source: "website_form",
      form_location: details.form_location || window.location.pathname,
      product_interest: details.product_interest || "",
      page_type: pageContext.pageType,
      content_group: pageContext.contentGroup,
      traffic_channel: pageTrafficAttribution.channel,
      traffic_source: pageTrafficAttribution.source,
      traffic_attribution_basis: pageTrafficAttribution.basis,
    });
  }

  if (eventName === "catalog_search" && details.search_term) {
    window.gtag("event", "search", { search_term: details.search_term });
  }
};

const validLeadId = (value) => typeof value === "string"
  && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const isConfirmedLeadResponse = (response, result, submissionId) => response?.ok === true
  && result?.ok === true && validLeadId(result.leadId) && (!submissionId || result.leadId === submissionId);

const storeLeadReceipt = ({ leadId, pendingFileCount = 0 } = {}) => {
  if (!validLeadId(leadId)) return false;
  try {
    sessionStorage.setItem(
      leadReceiptStorageKey,
      JSON.stringify({
        version: 2,
        confirmedAt: Date.now(),
        sourcePath: window.location.pathname,
        leadId,
        pendingFileCount: Number.isInteger(pendingFileCount) && pendingFileCount >= 0 && pendingFileCount <= 5 ? pendingFileCount : 0,
      }),
    );
    return true;
  } catch {
    return false;
  }
};

const readLeadReceipt = () => {
  try {
    const storedReceipt = sessionStorage.getItem(leadReceiptStorageKey);
    if (!storedReceipt) return null;

    const receipt = JSON.parse(storedReceipt);
    const receiptAge = Date.now() - receipt?.confirmedAt;
    // v1 receipts from an already-open page remain readable during deployment.
    const isValid = (receipt?.version === 1 || receipt?.version === 2 && validLeadId(receipt.leadId)) &&
      Number.isFinite(receipt?.confirmedAt) &&
      receiptAge >= 0 &&
      receiptAge <= leadReceiptLifetimeMilliseconds;
    if (!isValid) {
      sessionStorage.removeItem(leadReceiptStorageKey);
      return null;
    }
    return {
      version: receipt.version,
      confirmedAt: receipt.confirmedAt,
      sourcePath: /^(?:\/(?:fr|es|pt|ru|zh-cn))?\/(?:contact\.html|index\.html)?$/.test(receipt.sourcePath) ? receipt.sourcePath : "",
      leadId: receipt.version === 2 ? receipt.leadId : "",
      pendingFileCount: receipt.version === 2 && Number.isInteger(receipt.pendingFileCount) && receipt.pendingFileCount >= 0 && receipt.pendingFileCount <= 5 ? receipt.pendingFileCount : 0,
    };
  } catch {
    try { sessionStorage.removeItem(leadReceiptStorageKey); } catch { /* Storage may be disabled. */ }
    return null;
  }
};

// Record the first landing once, after consent, including when consent is
// granted on a later page. Keep its original source and page context together.
const trackSessionLanding = () => {
  if (analyticsConsentPreference !== "granted" || pageAttribution.analyticsLandingSent) return;
  let landingPath = window.location.pathname;
  try { landingPath = new URL(pageAttribution.landingPage).pathname; } catch { /* Use the current path. */ }
  const landingContext = getPageContext(landingPath);
  const landingDetails = {
    page_path: landingPath,
    page_type: landingContext.pageType,
    content_group: landingContext.contentGroup,
  };
  trackEvent("session_landing", {
    ...landingDetails,
    campaign_source: pageAttribution.campaign.utm_source || "",
    campaign_medium: pageAttribution.campaign.utm_medium || "",
    campaign_name: pageAttribution.campaign.utm_campaign || "",
  });

  if (pageTrafficAttribution.channel === "ai_assistant") {
    trackEvent("ai_assistant_landing", {
      ...landingDetails,
      ai_source: pageTrafficAttribution.source,
      ai_referrer_host: pageTrafficAttribution.referrerHost,
    });
  }
  pageAttribution.analyticsLandingSent = true;
  try {
    sessionStorage.setItem(attributionStorageKey, JSON.stringify(pageAttribution));
  } catch {
    // The in-memory flag still prevents duplicates on this page.
  }
};

trackSessionLanding();

const renderLeadReceipt = (leadReceipt) => {
  if (!leadReceipt) return;
  document.title = `${localeText("receipt_title", "Inquiry Received")} | GloryStarWear`;
  document.querySelector('meta[name="description"]')?.setAttribute(
    "content",
    localeText("receipt_message", "Your project brief was received. Keep your inquiry reference for follow-up. Samples, pricing, and timing will be confirmed after reviewing your request."),
  );

  const eyebrow = document.querySelector("[data-thank-you-eyebrow]");
  const heading = document.querySelector("[data-thank-you-heading]");
  const message = document.querySelector("[data-thank-you-message]");
  const breadcrumb = document.querySelector("[data-thank-you-breadcrumb]");
  const primaryAction = document.querySelector("[data-thank-you-primary]");
  const primaryActionLabel = primaryAction?.querySelector("span");
  const unconfirmedGuidance = document.querySelector("[data-thank-you-unconfirmed]");
  const confirmedGuidance = document.querySelector("[data-thank-you-confirmed]");

  if (eyebrow) eyebrow.textContent = localeText("receipt_eyebrow", "Inquiry received");
  if (heading) heading.textContent = localeText("receipt_heading", "Thank You — Your Inquiry Was Received");
  if (message) {
    message.textContent = localeText("receipt_message", "Your project brief was received. Keep your inquiry reference for follow-up. Samples, pricing, and timing will be confirmed after reviewing your request.");
  }
  if (breadcrumb) breadcrumb.textContent = localeText("receipt_title", "Inquiry Received");
  const reference = document.querySelector("[data-thank-you-reference]");
  const referenceValue = document.querySelector("[data-thank-you-reference-value]");
  if (reference && referenceValue) {
    referenceValue.textContent = leadReceipt.leadId || "";
    reference.hidden = !leadReceipt.leadId;
  }
  const fileReminder = document.querySelector("[data-thank-you-files]");
  if (fileReminder) fileReminder.hidden = !leadReceipt.pendingFileCount;
  const followupText = leadReceipt.leadId ? `${localeText("receipt_reference", "Inquiry reference")}: ${leadReceipt.leadId}` : "";
  if (primaryAction) {
    primaryAction.href = `https://wa.me/${whatsappNumber}${followupText ? `?text=${encodeURIComponent(followupText)}` : ""}`;
    primaryAction.target = "_blank";
    primaryAction.rel = "noreferrer";
    primaryAction.classList.remove("primary");
    primaryAction.classList.add("whatsapp");
  }
  if (primaryActionLabel) primaryActionLabel.textContent = localeText("receipt_whatsapp", "Add Details on WhatsApp");
  const emailAction = document.querySelector("[data-thank-you-email]");
  if (emailAction) emailAction.href = `mailto:${salesEmail}?subject=${encodeURIComponent(`GloryStarWear ${followupText || localeText("receipt_title", "Inquiry Received")}`)}`;
  if (unconfirmedGuidance) unconfirmedGuidance.hidden = true;
  if (confirmedGuidance) confirmedGuidance.hidden = false;
};

if (isThankYouPage) {
  const leadReceipt = readLeadReceipt();
  renderLeadReceipt(leadReceipt);
  if (leadReceipt) {
    trackEvent("thank_you_view", { confirmation_source: "recent_receipt", submission_source_path: leadReceipt.sourcePath });
  }
}

const mainContent = document.querySelector("main");
if (mainContent && !document.querySelector(".skip-link")) {
  if (!mainContent.id) mainContent.id = "main-content";
  if (!mainContent.hasAttribute("tabindex")) mainContent.tabIndex = -1;
  const skipLink = document.createElement("a");
  skipLink.className = "skip-link";
  skipLink.href = `#${mainContent.id}`;
  skipLink.textContent = localeText("skip_main", "Skip to main content");
  document.body.prepend(skipLink);
}

document.documentElement.classList.add("has-enhanced-contact");
if (catalogGrid) {
  document.documentElement.classList.add("has-enhanced-catalog");
}

let headerSyncScheduled = false;

const syncHeader = () => {
  header?.classList.toggle("is-scrolled", window.scrollY > 24);
  headerSyncScheduled = false;
};

const scheduleHeaderSync = () => {
  if (headerSyncScheduled) return;
  headerSyncScheduled = true;
  window.requestAnimationFrame(syncHeader);
};

window.addEventListener("scroll", scheduleHeaderSync, { passive: true });
scheduleHeaderSync();

menuToggle?.setAttribute("aria-expanded", "false");
if (mobileNav && !mobileNav.id) {
  mobileNav.id = "mobile-navigation";
}
if (mobileNav?.id) {
  menuToggle?.setAttribute("aria-controls", mobileNav.id);
}
mobileNav?.setAttribute("aria-hidden", "true");

const normalizeChromePath = (href) => {
  try {
    const target = new URL(href, window.location.href);
    if (target.origin !== window.location.origin) return "";
    const normalized = target.pathname.replace(/\/index\.html$/, "/");
    return normalized.length > 1 ? normalized.replace(/\/$/, "/") : normalized;
  } catch {
    return "";
  }
};

const currentChromePath = normalizeChromePath(window.location.href);
document.querySelectorAll("[data-site-chrome] a[href]").forEach((link) => {
  const linkPath = normalizeChromePath(link.href);
  if (linkPath && linkPath === currentChromePath) {
    link.setAttribute("aria-current", "page");
  }
});

const productsNavigationLink = document.querySelector('.nav-trigger[href="/products/"]');
productsNavigationLink?.classList.toggle(
  "is-section-current",
  currentChromePath.startsWith("/products/"),
);
const resourcesNavigationLink = document.querySelector('.desktop-nav > a[href="/resources/"]');
resourcesNavigationLink?.classList.toggle(
  "is-section-current",
  currentChromePath.startsWith("/resources/") || currentChromePath.startsWith("/blog/"),
);

const desktopNavDropdowns = [...document.querySelectorAll("[data-nav-dropdown]")];
const desktopNavigationQuery = window.matchMedia("(min-width: 1281px)");
const hoverNavigationQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

const setDesktopNavDropdown = (dropdown, isOpen, isDismissed = false) => {
  dropdown.classList.toggle("is-open", isOpen);
  dropdown.classList.toggle("is-dismissed", !isOpen && isDismissed);
  dropdown.querySelector(".nav-trigger")?.setAttribute("aria-expanded", String(isOpen));
};

const closeDesktopNavDropdowns = (restoreFocus = false, isDismissed = false) => {
  desktopNavDropdowns.forEach((dropdown) => {
    const containedFocus = dropdown.contains(document.activeElement);
    if (restoreFocus && containedFocus) {
      dropdown.querySelector(".nav-trigger")?.focus();
    }
    setDesktopNavDropdown(dropdown, false, isDismissed);
  });
};

desktopNavDropdowns.forEach((dropdown) => {
  const trigger = dropdown.querySelector(".nav-trigger");
  dropdown.addEventListener("mouseenter", () => setDesktopNavDropdown(dropdown, true));
  dropdown.addEventListener("mouseleave", () => {
    if (!dropdown.contains(document.activeElement)) setDesktopNavDropdown(dropdown, false);
  });
  dropdown.addEventListener("focusin", () => setDesktopNavDropdown(dropdown, true));
  dropdown.addEventListener("focusout", () => {
    window.requestAnimationFrame(() => {
      if (!dropdown.contains(document.activeElement)) setDesktopNavDropdown(dropdown, false);
    });
  });
  trigger?.addEventListener("click", (event) => {
    const firstTouchOpen = desktopNavigationQuery.matches
      && !hoverNavigationQuery.matches
      && !dropdown.classList.contains("is-open");
    if (!firstTouchOpen) return;
    event.preventDefault();
    closeDesktopNavDropdowns();
    setDesktopNavDropdown(dropdown, true);
  });
});

document.addEventListener("click", (event) => {
  if (!event.target.closest("[data-nav-dropdown]")) closeDesktopNavDropdowns();
});

const getContextualContactHref = () => {
  if (isContactPage) return "#quote-form";
  const target = new URL(localizedSitePath("/contact.html#quote-form"), window.location.href);
  const pageProduct = /^(?:\/(?:fr|es|pt|ru|zh-cn))?\/quality\.html$/.test(new URL(window.location.href).pathname) ? "quality" : "";
  const fixedProduct = document.querySelector('[data-inquiry-route-form] input[name="product"]')?.value || pageProduct;
  if (/^[a-z][a-z_]{0,39}$/.test(fixedProduct)) target.searchParams.set("product", fixedProduct);
  return target.href;
};

const contactUrl = getContextualContactHref();

const synchronizeQuoteLinks = () => {
  let destination = new URL(getContextualContactHref(), window.location.href);
  if (!destination.searchParams.has("product") && parseProductPagePath(window.location.pathname)) {
    destination = new URL(getProductQuoteHref(window.location.pathname), window.location.href);
  }
  document.querySelectorAll(".header-cta, .mobile-nav-actions a, [data-mobile-quote-bar] a").forEach((link) => {
    const target = new URL(link.href, window.location.href);
    if (target.origin !== destination.origin || target.pathname !== destination.pathname || target.search || target.hash !== "#quote-form") return;
    link.href = isContactPage ? "#quote-form" : destination.href;
  });
};
const parseProductPagePath = (path) => {
  if (typeof path !== "string") return null;
  const match = path.match(/^\/(?:(fr|es|pt|ru|zh-cn)\/)?products\/([a-z0-9]+(?:-[a-z0-9]+)*)\.html$/);
  return match ? { path, locale: match[1] || "", slug: match[2] } : null;
};

const currentPageTopic = document.title.split("|")[0].trim() || "custom sportswear";
const contextualWhatsAppText = [
  `Hi GloryStarWear, I am interested in ${currentPageTopic}.`,
  `Product model or page reference: ${parseProductPagePath(window.location.pathname)?.slug || currentPageTopic}`,
  `Page: ${siteOrigin}${window.location.pathname}`,
  "Requirements: Please share MOQ, sample cost, lead time, and quote details.",
].join("\n");
const defaultWhatsAppText = encodeURIComponent(contextualWhatsAppText);

const getCtaLocation = (element) => {
  if (element.closest("[data-quote-form]")) return "form";
  if (element.closest("[data-mobile-quote-bar], .floating-contact")) return "sticky";
  if (element.closest(".site-header, [data-mobile-nav]")) return "header";
  if (element.closest(".product-hero, .hero")) return "hero";
  if (element.closest(".site-footer")) return "footer";
  return "content";
};

if (mobileNav && !mobileNav.querySelector(".mobile-nav-actions")) {
  const actions = document.createElement("div");
  actions.className = "mobile-nav-actions";
  actions.innerHTML = `
    <a class="button primary" href="${contactUrl}"><i data-lucide="send"></i>${localeText("quote", "Get Quote")}</a>
    <a class="button whatsapp" href="https://wa.me/${whatsappNumber}?text=${defaultWhatsAppText}" target="_blank" rel="noreferrer"><i data-lucide="message-circle"></i>WhatsApp</a>
  `;
  mobileNav.prepend(actions);
}

if (!document.querySelector("[data-mobile-quote-bar]")) {
  const bar = document.createElement("nav");
  bar.className = "mobile-quote-bar";
  bar.setAttribute("data-mobile-quote-bar", "");
  bar.setAttribute("aria-label", localeText("quick_actions_label", "Quick product actions"));
  bar.innerHTML = `
    <a href="${contactUrl}"><i data-lucide="send"></i><span>${localeText("quote", "Get Quote")}</span></a>
    <a href="https://wa.me/${whatsappNumber}?text=${defaultWhatsAppText}" target="_blank" rel="noreferrer"><i data-lucide="message-circle"></i><span>WhatsApp</span></a>
  `;
  document.body.append(bar);
}

const mobileQuoteBar = document.querySelector("[data-mobile-quote-bar]");
if (mobileQuoteBar && quoteForms.length && "IntersectionObserver" in window) {
  const visibleQuoteForms = new Set();
  const mobileQuoteBarObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) visibleQuoteForms.add(entry.target);
      else visibleQuoteForms.delete(entry.target);
    });
    const shouldSuppress = visibleQuoteForms.size > 0;
    mobileQuoteBar.classList.toggle("is-suppressed", shouldSuppress);
    mobileQuoteBar.setAttribute("aria-hidden", String(shouldSuppress));
    mobileQuoteBar.toggleAttribute("inert", shouldSuppress);
  }, { threshold: 0.05 });
  quoteForms.forEach((form) => mobileQuoteBarObserver.observe(form));
}

document.querySelectorAll(".footer-links").forEach((footerLinks) => {
  if (!footerLinks.querySelector('a[href$="/privacy.html"], a[href="./privacy.html"]')) {
    const privacyLink = document.createElement("a");
    privacyLink.href = new URL(localizedSitePath("/privacy.html"), window.location.href).href;
    privacyLink.textContent = localeText("nav_privacy", "Privacy");
    footerLinks.append(privacyLink);
  }

  if (!footerLinks.querySelector("[data-manage-analytics-consent]")) {
    const analyticsChoiceButton = document.createElement("button");
    analyticsChoiceButton.className = "footer-choice-link";
    analyticsChoiceButton.type = "button";
    analyticsChoiceButton.setAttribute("data-manage-analytics-consent", "");
    analyticsChoiceButton.textContent = localeText("analytics_choices", "Analytics Choices");
    footerLinks.append(analyticsChoiceButton);
  }
});

setupAnalyticsConsentControls();

document.querySelectorAll(`a[href^="https://wa.me/${whatsappNumber}"]`).forEach((link) => {
  const target = new URL(link.href);
  if (!target.searchParams.has("text")) {
    target.searchParams.set("text", contextualWhatsAppText);
    link.href = target.toString();
  }
});

if (parseProductPagePath(window.location.pathname)) {
  document.querySelectorAll(`a[href="mailto:${salesEmail}"]`).forEach((link) => {
    link.href = `mailto:${salesEmail}?subject=${encodeURIComponent(`GloryStarWear inquiry - ${currentPageTopic}`)}&body=${defaultWhatsAppText}`;
  });
}

const setMobileMenu = (isOpen) => {
  mobileNav?.classList.toggle("is-open", isOpen);
  document.body.classList.toggle("menu-open", isOpen);
  menuToggle?.setAttribute("aria-expanded", String(isOpen));
  mobileNav?.setAttribute("aria-hidden", String(!isOpen));
};

menuToggle?.addEventListener("click", () => {
  setMobileMenu(!mobileNav?.classList.contains("is-open"));
});

mobileNav?.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    setMobileMenu(false);
  }
});

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link) return;
  if (event.defaultPrevented) return;

  try {
    const target = new URL(link.href, window.location.href);
    const navigationArea = link.closest(".desktop-nav")
      ? "desktop"
      : link.closest("[data-mobile-nav]")
        ? "mobile"
        : "";
    if (navigationArea) {
      trackEvent("navigation_select", {
        navigation_area: navigationArea,
        navigation_group: link.closest(".nav-menu-group, .mobile-nav-group")?.querySelector("strong")?.textContent.trim().slice(0, 50) || "primary",
        link_path: target.pathname,
        link_text: link.textContent.trim().slice(0, 80),
      });
    }
    const ctaLocation = getCtaLocation(link);
    const contactMethod = target.protocol === "tel:"
      ? "phone"
      : target.protocol === "mailto:"
        ? "email"
        : target.hostname === "wa.me"
          ? "whatsapp"
          : target.pathname.endsWith("/contact.html") || target.hash === "#quote-form"
            ? "quote_page"
            : "";

    if (contactMethod) {
      trackEvent("contact_click", {
        contact_method: contactMethod,
        cta_location: ctaLocation,
        link_text: link.textContent.trim().slice(0, 80),
      });

      if (contactMethod === "whatsapp" || contactMethod === "email" || contactMethod === "phone") {
        trackEvent(`${contactMethod}_click`, {
          link_context: "site_link",
          cta_location: ctaLocation,
          link_text: link.textContent.trim().slice(0, 80),
        });
      }
    }

    if (link.dataset.resourceDownload) {
      trackEvent("resource_download", {
        resource_name: link.dataset.resourceDownload.slice(0, 80),
        file_name: target.pathname.split("/").pop()?.slice(0, 120) || "",
      });
    }

    if (!isContactPage && target.pathname.endsWith("/contact.html")) {
      if (!link.closest(".sku-card-actions, .product-detail-actions, .product-detail-shortlist")) {
        sessionStorage.removeItem(productDirectionStorageKey);
      }
      sessionStorage.setItem(
        inquirySourceKey,
        JSON.stringify({
          title: document.title,
          path: window.location.pathname,
          savedAt: Date.now(),
        }),
      );
    }
  } catch {
    // Browsing still works when storage is unavailable.
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeDesktopNavDropdowns(true, true);
    setMobileMenu(false);
  }
});

const readInquirySource = () => {
  try {
    const source = JSON.parse(sessionStorage.getItem(inquirySourceKey));
    const isRecent = source?.savedAt && Date.now() - source.savedAt < 2 * 60 * 60 * 1000;
    if (source?.title && source?.path && isRecent) {
      return source;
    }
    if (source) {
      sessionStorage.removeItem(inquirySourceKey);
    }
  } catch {
    // Continue without source context when storage is unavailable or invalid.
  }

  return null;
};

const getInquirySource = () => {
  const source = isContactPage ? readInquirySource() : null;
  if (source) return `${source.title} (${source.path})`;

  return `${document.title} (${window.location.pathname})`;
};

const getShortPageTitle = (title) => title.split("|")[0].trim();

const inquiryPrefillOptions = {
  buyer: {
    startup_brand: "Startup brand",
    established_brand: "Established brand",
    dealer_distributor: "Dealer or distributor",
    club_school_team: "Club, school, or team",
  },
  development: {
    unsure: "Not sure yet — recommend a route",
    light_custom: "Light customization from an existing direction",
    oem: "OEM from our tech pack",
    odm: "ODM from references and requirements",
    reorder: "Repeat or reorder of an approved style",
  },
  product: {
    private_label: "Private label activewear program",
    teamwear: "Custom teamwear program",
    esports_jerseys: "Custom esports jerseys",
    gym_clothing: "Private label gym clothing",
    packaging: "Packaging and one-stop service",
    sublimated_teamwear: "Custom sublimated teamwear",
    low_moq: "Low MOQ launch planning",
    supplier_capability: "Supplier capability review",
    fabric: "Fabric selection and performance testing",
    quality: "Quality and inspection planning",
    fishing: "Custom fishing apparel",
    rowing: "Custom rowing uniforms",
    pilates: "Pilates activewear",
    flag_football: "Flag football uniforms",
    baseball: "Baseball uniforms",
    softball: "Softball uniforms",
    rugby: "Rugby uniforms",
    field_hockey: "Field hockey uniforms",
    running_shorts: "Custom running shorts",
    badminton: "Badminton uniforms",
    gym_leggings: "Private label gym leggings",
    boxing: "Custom boxing apparel",
    handball: "Custom handball uniforms",
    padel: "Custom padel apparel",
    futsal: "Custom futsal uniforms",
    table_tennis: "Custom table tennis uniforms",
    bowling: "Custom bowling shirts",
    darts: "Custom darts shirts",
    ultimate: "Custom ultimate jerseys",
    weightlifting: "Custom weightlifting singlets",
    team_polo: "Custom team polo shirts",
    cycling_skinsuit: "Custom cycling skinsuits",
    triathlon_suit: "Custom triathlon suits",
    beach_volleyball: "Custom beach volleyball uniforms",
    motocross: "Custom motocross jerseys",
    referee_uniform: "Custom referee uniforms",
    yoga_leggings: "Yoga leggings",
    seamless_activewear: "Seamless activewear",
    soccer_uniforms: "Soccer uniforms",
    volleyball_uniforms: "Volleyball uniforms",
    volleyball_teamwear: "Volleyball teamwear program",
    sports_bras: "Custom sports bras",
    compression_layers: "Custom compression base layers",
    track_field_uniforms: "Custom track and field uniforms",
    outdoor_outerwear: "Custom outdoor training outerwear",
    yoga_wear: "Yoga wear",
    training_wear: "Training wear",
    athleisure: "Athleisure",
    basketball_wear: "Basketball wear",
    football_kits: "Football kits",
    running_wear: "Running wear",
    racket_sports: "Tennis and pickleball apparel",
    golf_apparel: "Golf apparel",
    baseball_softball: "Baseball and softball teamwear",
    water_sports: "Swimwear and water sports",
    combat_sports: "Combat sports apparel",
    accessories: "Accessories",
    other_sportswear: "Other custom sportswear",
  },
};

const productSuggestionsByBuyerType = {
  "Startup brand": "Low MOQ launch planning",
  "Established brand": "Private label activewear program",
  "Dealer or distributor": "Supplier capability review",
  "Club, school, or team": "Custom teamwear program",
};

const readStoredBuyerPath = () => {
  try {
    const stored = JSON.parse(sessionStorage.getItem(buyerPathStorageKey));
    const isRecent = stored?.savedAt && Date.now() - stored.savedAt < 2 * 60 * 60 * 1000;
    if (stored?.buyerPath && isRecent) return stored.buyerPath;
    if (stored) sessionStorage.removeItem(buyerPathStorageKey);
  } catch {
    // Continue without a stored buyer path when storage is unavailable.
  }
  return "";
};

const readStoredProductDirection = () => {
  try {
    const stored = JSON.parse(sessionStorage.getItem(productDirectionStorageKey));
    const isRecent = stored?.savedAt && Date.now() - stored.savedAt < 2 * 60 * 60 * 1000;
    const hasValidSource = Boolean(parseProductPagePath(stored?.sourcePath));
    if (stored?.label && hasValidSource && isRecent) {
      return {
        label: String(stored.label).replace(/[\r\n\t]/g, " ").slice(0, 100),
        sourcePath: stored.sourcePath,
      };
    }
    if (stored) sessionStorage.removeItem(productDirectionStorageKey);
  } catch {
    // Continue without a stored product direction when storage is unavailable.
  }
  return null;
};

const readStoredProductShortlist = () => {
  try {
    const stored = JSON.parse(sessionStorage.getItem(productShortlistStorageKey));
    const isRecent = stored?.savedAt && Date.now() - stored.savedAt < 2 * 60 * 60 * 1000;
    const items = [];
    if (Array.isArray(stored?.items)) {
      stored.items.slice(0, 4).forEach((item) => {
        const slug = String(item?.slug || "").toLowerCase();
        const label = String(item?.label || "").replace(/[\r\n\t]/g, " ").trim().slice(0, 100);
        const path = String(item?.path || "");
        const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
        if (!validSlug || !label || parseProductPagePath(path)?.slug !== slug) return;
        if (!items.some((candidate) => candidate.slug === slug)) items.push({ slug, label, path });
      });
    }
    if (items.length && isRecent) return items;
    if (stored) sessionStorage.removeItem(productShortlistStorageKey);
  } catch {
    // Continue without a product shortlist when storage is unavailable or invalid.
  }
  return [];
};

const saveStoredProductShortlist = (items) => {
  try {
    if (!items.length) {
      sessionStorage.removeItem(productShortlistStorageKey);
      return;
    }
    sessionStorage.setItem(productShortlistStorageKey, JSON.stringify({
      items: items.slice(0, 4),
      savedAt: Date.now(),
    }));
  } catch {
    // The visible shortlist still works when session storage is unavailable.
  }
};

const readStoredFabricShortlist = () => {
  try {
    const stored = JSON.parse(sessionStorage.getItem(fabricShortlistStorageKey));
    const isRecent = stored?.savedAt && Date.now() - stored.savedAt < 2 * 60 * 60 * 1000;
    const items = Array.isArray(stored?.items)
      ? stored.items
        .slice(0, 4)
        .map((item) => ({
          id: String(item?.id || "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 16),
          name: String(item?.name || "").replace(/[\r\n\t]/g, " ").trim().slice(0, 100),
        }))
        .filter((item) => item.id && item.name)
      : [];
    if (items.length && isRecent) return items;
    if (stored) sessionStorage.removeItem(fabricShortlistStorageKey);
  } catch {
    // Continue without a stored fabric shortlist when storage is unavailable or invalid.
  }
  return [];
};

const readInquiryPrefill = () => {
  if (!isContactPage) return { values: {}, hasValues: false, source: "" };
  const parameters = new URLSearchParams(window.location.search);
  const storedBuyerPath = readStoredBuyerPath();
  const queryBuyerPath = parameters.get("buyer") || "";
  const values = Object.fromEntries(
    Object.entries(inquiryPrefillOptions)
      .map(([name, options]) => {
        const requestedValue = name === "buyer"
          ? queryBuyerPath || storedBuyerPath
          : parameters.get(name);
        return [name, options[requestedValue] || ""];
      })
      .filter(([, value]) => value),
  );
  const source = queryBuyerPath && values.buyer
    ? "buyer_quote_link"
    : values.product
      ? "product_quote_link"
      : values.development
        ? "development_quote_link"
        : storedBuyerPath && values.buyer ? "buyer_path" : "";
  return { values, hasValues: Object.keys(values).length > 0, source };
};

const inquiryPrefill = readInquiryPrefill();

const applyInquiryPrefill = (form) => {
  const fieldNames = { buyer: "buyerType", development: "developmentRoute", product: "product" };
  Object.entries(inquiryPrefill.values).forEach(([parameterName, value]) => {
    const field = form.elements.namedItem(fieldNames[parameterName]);
    if (!field || field.value || ![...field.options].some((option) => option.value === value)) return;
    field.value = value;
    field.dataset.queryPrefilled = value;
  });
};

quoteForms.forEach(applyInquiryPrefill);

const setupInquiryRouteForms = () => {
  document.querySelectorAll("[data-inquiry-route-form]").forEach((form) => {
    form.addEventListener("submit", () => {
      const product = form.elements.namedItem("product")?.value || "";
      const development = form.elements.namedItem("development")?.value || "";
      if (!Object.hasOwn(inquiryPrefillOptions.product, product)
        || !Object.hasOwn(inquiryPrefillOptions.development, development)) return;
      try {
        sessionStorage.removeItem(productDirectionStorageKey);
        sessionStorage.setItem(inquirySourceKey, JSON.stringify({
          title: document.title,
          path: window.location.pathname,
          savedAt: Date.now(),
        }));
      } catch {
        // The native GET form remains usable without browser storage.
      }
      trackEvent("inquiry_route_selected", {
        product_interest: inquiryPrefillOptions.product[product],
        development_route: inquiryPrefillOptions.development[development],
      });
    });
  });
};
setupInquiryRouteForms();

if (inquiryPrefill.hasValues) {
  trackEvent("buyer_quote_prefill", {
    prefill_source: inquiryPrefill.source,
    buyer_type: inquiryPrefill.values.buyer || "",
    development_route: inquiryPrefill.values.development || "",
    product_interest: inquiryPrefill.values.product || "",
  });
}

const getProductInterestForPath = (path) => {
  const routes = [
    ["Tech pack review and development", /\/(?:resources\/custom-sportswear-tech-pack|blog\/verify-ai-generated-tech-pack)\.html$/],
    ["Artwork and decoration review", /\/(?:resources\/sportswear-logo-artwork-preparation-guide|blog\/(?:apparel-print-wash-test-logo-durability|sportswear-sublimation-color-matching-guide)|customization)\.html$/],
    ["Fabric selection and performance testing", /\/(?:fabrics|blog\/(?:activewear-odor-resistance-antibacterial-test|moisture-wicking-quick-dry-activewear-test))\.html$/],
    ["Packaging and label handoff", /\/(?:resources\/sportswear-packaging-label-handoff-checklist|blog\/(?:custom-apparel-packaging-moq-inventory-planning|us-clothing-label-requirements-private-label)|products\/private-label-sportswear-packaging)\.html$/],
    ["Quality and inspection planning", /\/(?:quality|resources\/sportswear-aql-inspection-checklist|blog\/(?:clothing-sample-to-bulk-quality-control|activewear-leggings-quality-testing|running-shorts-chafing-ride-up-test|sports-bra-fit-support-wear-test|activewear-inclusive-sizing-fit-test))\.html$/],
    ["Sampling and approval support", /\/(?:process|resources\/sportswear-sample-approval-checklist|blog\/clothing-sample-rounds-before-bulk-production)\.html$/],
    ["Cost and lead-time review", /\/(?:quote-checklist|resources\/custom-sportswear-cost-lead-time|blog\/apparel-incoterms-exw-fob-ddp-landed-cost)\.html$/],
    ["Private label activewear program", /\/private-label-activewear-manufacturer\.html$/],
    ["Custom teamwear program", /\/custom-teamwear-uniforms\.html$/],
    ["Low MOQ launch planning", /\/low-moq-sportswear-manufacturer\.html$/],
    ["Supplier capability review", /\/sportswear-manufacturer\.html$/],
    ["Supplier verification and documents", /\/resources\/sportswear-manufacturer-due-diligence-checklist\.html$/],
    ["Supplier verification and documents", /\/(about-factory|certificates|factory-video)\.html$/],
    ["Custom fishing apparel", /custom-fishing-apparel/],
    ["Custom rowing uniforms", /custom-rowing-uniforms/],
    ["Pilates activewear", /pilates-activewear/],
    ["Flag football uniforms", /flag-football-uniforms/],
    ["Baseball uniforms", /(?:^|\/)baseball-uniforms/],
    ["Softball uniforms", /softball-uniforms/],
    ["Rugby uniforms", /(?:^|\/)rugby-uniforms/],
    ["Field hockey uniforms", /field-hockey-uniforms/],
    ["Custom running shorts", /custom-running-shorts/],
    ["Badminton uniforms", /badminton-uniforms/],
    ["Private label gym leggings", /private-label-gym-leggings/],
    ["Custom boxing apparel", /custom-boxing-apparel/],
    ["Custom handball uniforms", /custom-handball-uniforms/],
    ["Custom padel apparel", /custom-padel-apparel/],
    ["Custom futsal uniforms", /custom-futsal-uniforms/],
    ["Custom table tennis uniforms", /custom-table-tennis-uniforms/],
    ["Custom bowling shirts", /custom-bowling-shirts/],
    ["Custom darts shirts", /custom-darts-shirts/],
    ["Custom ultimate jerseys", /custom-ultimate-jerseys/],
    ["Custom weightlifting singlets", /custom-weightlifting-singlets/],
    ["Custom team polo shirts", /custom-team-polo-shirts/],
    ["Custom cycling skinsuits", /custom-cycling-skinsuits/],
    ["Custom triathlon suits", /custom-triathlon-suits/],
    ["Custom beach volleyball uniforms", /custom-beach-volleyball-uniforms/],
    ["Custom motocross jerseys", /custom-motocross-jerseys/],
    ["Custom referee uniforms", /custom-referee-uniforms/],
    ["Yoga leggings", /\/products\/yoga-leggings\.html$/],
    ["Seamless activewear", /\/products\/seamless-activewear\.html$/],
    ["Soccer uniforms", /\/products\/soccer-uniforms\.html$/],
    ["Private label gym clothing", /\/products\/private-label-gym-clothing\.html$/],
    ["Custom sublimated teamwear", /\/products\/custom-sublimated-teamwear\.html$/],
    ["Volleyball uniforms", /\/products\/volleyball-uniforms\.html$/],
    ["Volleyball teamwear program", /\/products\/volleyball-teamwear\.html$/],
    ["Custom sports bras", /\/products\/sports-bras\.html$/],
    ["Custom compression base layers", /\/products\/compression-base-layers\.html$/],
    ["Custom track and field uniforms", /\/products\/track-field-uniforms\.html$/],
    ["Custom outdoor training outerwear", /\/products\/outdoor-training-outerwear\.html$/],
    ["Custom esports jerseys", /\/products\/esports-jerseys\.html$/],
    ["Yoga wear", /yoga|sports-bras|seamless-activewear|plus-size-activewear/],
    ["Athleisure", /athleisure|hoodies-sweatshirts|joggers-tracksuits|club-hoodies/],
    ["Training wear", /training-wear|gym-tshirts|training-shorts|private-label-gym|compression-base|outdoor-training/],
    ["Basketball wear", /basketball/],
    ["Custom teamwear program", /american-football|cricket-uniforms|netball-uniforms|ice-hockey-jerseys/],
    ["Football kits", /football|soccer/],
    ["Running wear", /running|track-field|marathon|triathlon|trail-hiking/],
    ["Tennis and pickleball apparel", /tennis|pickleball|racket-sports/],
    ["Golf apparel", /golf/],
    ["Baseball and softball teamwear", /baseball|softball/],
    ["Swimwear and water sports", /swimwear|rash-guards|water-sports/],
    ["Combat sports apparel", /combat-sports|mma|wrestling/],
    ["Accessories", /accessories|sports-socks|sports-caps-bags/],
    ["Packaging and one-stop service", /packaging|one-stop-service/],
  ];
  const match = routes.find(([, pattern]) => pattern.test(path));
  if (match) return match[0];

  const isSpecificProductPage = /\/products\/[^/]+\.html$/.test(path) &&
    !/\/(index|new-products|lookbook|more-sports)\.html$/.test(path);
  return isSpecificProductPage ? "Other custom sportswear" : "";
};

const getProductQuoteHref = (path, buyer = "") => {
  const page = parseProductPagePath(path);
  const product = page
    ? Object.entries(inquiryPrefillOptions.product).find(([, label]) => label === getProductInterestForPath(path))?.[0]
    : "";
  const parameters = new URLSearchParams();
  if (product) parameters.set("product", product);
  if (inquiryPrefillOptions.buyer[buyer]) parameters.set("buyer", buyer);
  const query = parameters.toString();
  return `${page?.locale ? `/${page.locale}` : ""}/contact.html${query ? `?${query}` : ""}#quote-form`;
};

const inquiryContext = document.querySelector("[data-inquiry-context]");
synchronizeQuoteLinks();
const storedInquirySource = isContactPage ? readInquirySource() : null;
const storedProductDirection = isContactPage ? readStoredProductDirection() : null;
let storedProductShortlist = readStoredProductShortlist();
const storedFabricShortlist = isContactPage ? readStoredFabricShortlist() : [];
let inquiryContextDismissed = false;

const renderInquiryContextSummary = () => {
  if (!inquiryContext) return;
  const contextTitle = inquiryContext.querySelector("[data-inquiry-context-title]");
  const contextLabel = inquiryContext.querySelector("span");
  const prefillLabel = (field, value) => {
    const options = document.querySelector(`[data-quote-form] select[name="${field}"]`)?.options;
    return [...(options || [])].find((option) => option.value === value)?.textContent || value || "";
  };
  const contextParts = [
    storedInquirySource ? getShortPageTitle(storedInquirySource.title) : "",
    prefillLabel("buyerType", inquiryPrefill.values.buyer),
    prefillLabel("product", inquiryPrefill.values.product),
    prefillLabel("developmentRoute", inquiryPrefill.values.development),
    storedProductDirection?.label || "",
    storedProductShortlist.length ? localeText("quote_context_products", "{count} product directions shortlisted").replace("{count}", storedProductShortlist.length) : "",
    storedFabricShortlist.length ? localeText("quote_context_fabrics", "{count} fabric directions shortlisted").replace("{count}", storedFabricShortlist.length) : "",
  ].filter(Boolean);

  if (!contextParts.length || inquiryContextDismissed) {
    inquiryContext.hidden = true;
    return;
  }
  if (contextTitle) contextTitle.textContent = contextParts.join(" · ");
  if (contextLabel) {
    contextLabel.textContent = inquiryPrefill.hasValues || storedProductDirection || storedProductShortlist.length || storedFabricShortlist.length
      ? localeText("quote_context_tailored", "Brief tailored for")
      : localeText("quote_context_continuing", "Continuing from");
  }
  inquiryContext.hidden = false;
};

if (inquiryContext) {
  const productSelect = document.querySelector('[data-quote-form] select[name="product"]');
  const suggestedProduct = storedInquirySource ? getProductInterestForPath(storedInquirySource.path) : "";
  renderInquiryContextSummary();

  if (productSelect && !productSelect.value && suggestedProduct) {
    productSelect.value = suggestedProduct;
    productSelect.dataset.sourcePrefilled = suggestedProduct;
  }

  inquiryContext.querySelector("[data-inquiry-context-clear]")?.addEventListener("click", () => {
    try {
      sessionStorage.removeItem(inquirySourceKey);
      sessionStorage.removeItem(buyerPathStorageKey);
      sessionStorage.removeItem(productDirectionStorageKey);
      sessionStorage.removeItem(productShortlistStorageKey);
      sessionStorage.removeItem(fabricShortlistStorageKey);
    } catch {
      // The visual context can still be dismissed when storage is unavailable.
    }
    storedProductShortlist = [];
    inquiryContextDismissed = true;
    const fieldNames = { buyer: "buyerType", development: "developmentRoute", product: "product" };
    Object.values(fieldNames).forEach((fieldName) => {
      const field = document.querySelector(`[data-quote-form] [name="${fieldName}"]`);
      if (field?.value === field?.dataset.queryPrefilled) {
        field.value = "";
        field.dispatchEvent(new Event("change", { bubbles: true }));
      }
      if (field) delete field.dataset.queryPrefilled;
    });
    if (inquiryPrefill.hasValues) {
      const cleanedUrl = new URL(window.location.href);
      Object.keys(fieldNames).forEach((name) => cleanedUrl.searchParams.delete(name));
      window.history.replaceState({}, "", `${cleanedUrl.pathname}${cleanedUrl.search}${cleanedUrl.hash}`);
    }
    inquiryContext.hidden = true;
    if (productSelect?.value === productSelect?.dataset.sourcePrefilled) {
      productSelect.value = "";
      productSelect.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (productSelect) {
      delete productSelect.dataset.sourcePrefilled;
    }
    renderQuoteProductShortlistPanels(localeText("quote_multi_cleared", "Product shortlist cleared from this brief."));
  });
}

const quoteProductShortlistPanels = [...quoteForms].map((form, index) => {
  const panel = document.createElement("section");
  const titleId = `quote-product-shortlist-title-${index + 1}`;
  panel.className = "quote-product-shortlist";
  panel.dataset.quoteProductShortlist = "";
  panel.hidden = true;
  panel.setAttribute("aria-labelledby", titleId);
  panel.innerHTML = `
    <div class="quote-product-shortlist-heading">
      <div><span>${localeText("quote_multi_eyebrow", "Multi-product brief")}</span><strong id="${titleId}">${localeText("quote_multi_title", "Selected product directions")}</strong></div>
      <small data-quote-product-shortlist-count>${localeText("quote_multi_count", "{count} of 4 selected").replace("{count}", "0")}</small>
    </div>
    <p>${localeText("quote_multi_description", "Review the exact products included in this inquiry. Every send method will carry the same list.")}</p>
    <div class="quote-product-shortlist-items" data-quote-product-shortlist-items></div>
    <div class="quote-product-shortlist-footer">
      <span data-quote-product-shortlist-status role="status" aria-live="polite">${localeText("quote_multi_saved", "Saved for this inquiry in the current browser tab.")}</span>
      <div>
        <a href="${localizedSitePath("/products/")}" data-quote-product-shortlist-continue>${localeText("quote_continue_products", "Continue choosing products")} <span aria-hidden="true">→</span></a>
        <button type="button" data-quote-product-shortlist-clear>${localeText("quote_multi_clear", "Clear shortlist")}</button>
      </div>
    </div>
  `;
  const insertionPoint = form.querySelector("[data-inquiry-context]") || form.querySelector("[data-quote-progress]");
  insertionPoint?.insertAdjacentElement("afterend", panel);
  return {
    panel,
    count: panel.querySelector("[data-quote-product-shortlist-count]"),
    items: panel.querySelector("[data-quote-product-shortlist-items]"),
    status: panel.querySelector("[data-quote-product-shortlist-status]"),
    clearButton: panel.querySelector("[data-quote-product-shortlist-clear]"),
    continueLink: panel.querySelector("[data-quote-product-shortlist-continue]"),
  };
});

const renderQuoteProductShortlistPanels = (message = "") => {
  quoteProductShortlistPanels.forEach(({ panel, count, items, status }) => {
    panel.hidden = storedProductShortlist.length === 0;
    if (count) count.textContent = localeText("quote_multi_count", "{count} of 4 selected").replace("{count}", storedProductShortlist.length);
    if (status) status.textContent = message || localeText("quote_multi_saved", "Saved for this inquiry in the current browser tab.");
    if (!items) return;
    items.replaceChildren();
    storedProductShortlist.forEach((item) => {
      const row = document.createElement("article");
      row.className = "quote-product-shortlist-item";
      const copy = document.createElement("div");
      const indexLabel = document.createElement("span");
      indexLabel.textContent = localeText("quote_multi_item", "Product {number}").replace("{number}", storedProductShortlist.indexOf(item) + 1);
      const link = document.createElement("a");
      link.href = item.path;
      link.textContent = item.label;
      copy.append(indexLabel, link);
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.textContent = localeText("quote_multi_remove", "Remove");
      removeButton.setAttribute("aria-label", localeText("quote_multi_remove_label", "Remove {name} from this quote brief").replace("{name}", item.label));
      removeButton.addEventListener("click", () => {
        storedProductShortlist = storedProductShortlist.filter((candidate) => candidate.slug !== item.slug);
        saveStoredProductShortlist(storedProductShortlist);
        renderQuoteProductShortlistPanels(localeText("quote_multi_removed", "{name} removed from this quote brief.").replace("{name}", item.label));
        renderInquiryContextSummary();
        trackEvent("quote_product_shortlist_edit", {
          action: "remove",
          product_slug: item.slug,
          selected_count: storedProductShortlist.length,
        });
      });
      row.append(copy, removeButton);
      items.append(row);
    });
  });
};

quoteProductShortlistPanels.forEach(({ clearButton, continueLink }) => {
  clearButton?.addEventListener("click", () => {
    const previousCount = storedProductShortlist.length;
    storedProductShortlist = [];
    saveStoredProductShortlist(storedProductShortlist);
    renderQuoteProductShortlistPanels(localeText("quote_multi_cleared", "Product shortlist cleared from this brief."));
    renderInquiryContextSummary();
    trackEvent("quote_product_shortlist_clear", { previous_count: previousCount });
  });
  continueLink?.addEventListener("click", () => {
    trackEvent("quote_product_shortlist_continue", { selected_count: storedProductShortlist.length });
  });
});

renderQuoteProductShortlistPanels();

const calculateQuoteReadiness = (form) => {
  const data = new FormData(form);
  const projectDetails = String(data.get("message") || "").trim();
  const referenceLinkField = form.querySelector("[data-reference-link]");
  const hasValidReferenceLink = Boolean(referenceLinkField?.value && referenceLinkField.checkValidity());
  const hasReferenceFiles = getReferenceFiles(form).length > 0;
  const items = [
    {
      key: "product",
      label: localeText("readiness_product", "Choose a product category"),
      fieldName: "product",
      complete: Boolean(String(data.get("product") || "").trim()),
    },
    {
      key: "quantity",
      label: localeText("readiness_quantity", "Add estimated quantity"),
      fieldName: "quantity",
      complete: Boolean(String(data.get("quantity") || "").trim()),
    },
    {
      key: "project_details",
      label: localeText("readiness_details", "Add more product detail"),
      fieldName: "message",
      complete: projectDetails.length >= 60,
    },
    {
      key: "market",
      label: localeText("readiness_market", "Add delivery market"),
      fieldName: "market",
      complete: Boolean(String(data.get("market") || "").trim()),
    },
    {
      key: "timeline",
      label: localeText("readiness_timeline", "Add a target date"),
      fieldName: "timeline",
      complete: Boolean(String(data.get("timeline") || "").trim()),
    },
    {
      key: "development_route",
      label: localeText("readiness_route", "Choose a development route"),
      fieldName: "developmentRoute",
      complete: Boolean(String(data.get("developmentRoute") || "").trim()),
    },
    {
      key: "references",
      label: localeText("readiness_references", "Add a view-only reference link"),
      fieldName: hasReferenceFiles ? "referenceFiles" : "referenceLink",
      complete: hasReferenceFiles || hasValidReferenceLink,
    },
  ];
  const completedCount = items.filter((item) => item.complete).length;
  const totalCount = items.length;
  const missingItems = items.filter((item) => !item.complete);
  const coreInputsComplete = ["product", "quantity", "project_details"]
    .every((key) => items.find((item) => item.key === key)?.complete);
  const level = completedCount === totalCount
    ? { key: "well-scoped", label: localeText("readiness_complete", "Complete project context") }
    : completedCount >= 5 && coreInputsComplete
      ? { key: "review-ready", label: localeText("readiness_strong", "Strong project context") }
      : completedCount >= 3
        ? { key: "good-start", label: localeText("readiness_useful", "Useful project context") }
        : { key: "starting", label: localeText("readiness_starting", "Starting project context") };
  const summary = completedCount === totalCount
    ? localeText("readiness_summary_complete", "All seven context inputs are prepared for an initial project review.")
    : level.key === "review-ready"
      ? localeText("readiness_summary_strong", "Strong project context is ready. Adding the remaining optional inputs can reduce follow-up questions.")
      : completedCount >= 5
        ? localeText("readiness_summary_core", "Add the missing product, quantity, or project-detail input to make the scope easier to review.")
        : localeText("readiness_summary_start", "Additional commercial and technical context helps us identify the appropriate review, sample, or quotation route.");

  return { available: true, items, missingItems, completedCount, totalCount, coreInputsComplete, level, summary };
};

const getQuoteReadiness = (form) => {
  try {
    return calculateQuoteReadiness(form);
  } catch {
    return {
      available: false,
      items: [],
      missingItems: [],
      completedCount: 0,
      totalCount: 7,
      coreInputsComplete: false,
      level: { key: "unavailable", label: localeText("readiness_unavailable", "Optional guidance unavailable") },
      summary: localeText("readiness_summary_unavailable", "You can still complete and send the required inquiry fields."),
    };
  }
};

const getInquiryProductContext = (data) => {
  const direction = isContactPage ? readStoredProductDirection() : null;
  const source = isContactPage ? readInquirySource() : null;
  const referrer = document.referrer ? new URL(document.referrer) : null;
  const previousProduct = !source && referrer && referrer.origin === window.location.origin ? referrer.pathname : "";
  const page = parseProductPagePath(direction?.sourcePath || source?.path || previousProduct || window.location.pathname);
  return {
    model: String(data.get("model") || "").trim() || direction?.label || page?.slug || String(data.get("product") || ""),
    productUrl: siteOrigin + (page?.path || localizedSitePath("/products/")),
    direction,
  };
};

const inquiryUrlWithoutQuery = (value) => {
  try {
    const url = new URL(value);
    if (["https:", "http:"].includes(url.protocol)) return url.origin + url.pathname;
    if (url.protocol === "android-app:" && url.hostname === "com.google.android.googlequicksearchbox") {
      return url.protocol + "//" + url.hostname + url.pathname;
    }
    return "";
  } catch {
    return "";
  }
};

const getInquiryLines = (form) => {
  const data = new FormData(form);
  const referenceFiles = [...(form.querySelector("[data-reference-files]")?.files || [])];
  const referenceFileNames = referenceFiles
    .map((file) => file.name.replace(/[\r\n\t]/g, " ").slice(0, 120))
    .join(", ");
  const attribution = readAttribution() || pageAttribution;
  const trafficAttribution = classifyAttribution(attribution);
  const attributionLines = [
    `Source Channel: ${trafficAttribution.channel}`,
    `Source Platform: ${trafficAttribution.source}`,
    `Attribution Basis: ${trafficAttribution.basis}`,
  ].filter(Boolean);
  const { model, productUrl, direction: productDirection } = getInquiryProductContext(data);
  const productShortlist = readStoredProductShortlist()
    .map((item) => `${item.label} (${item.path})`)
    .join(" | ");
  const fabricShortlist = (isContactPage ? readStoredFabricShortlist() : [])
    .map((item) => `${item.id} — ${item.name}`)
    .join(" | ");

  return [
    `Name: ${data.get("name")}`,
    `Email: ${data.get("email")}`,
    `WhatsApp or Phone: ${data.get("phone") || "Not provided"}`,
    `Buyer Type: ${data.get("buyerType") || "Not provided"}`,
    `Development Route: ${data.get("developmentRoute") || "Not sure yet"}`,
    "Site: GloryStarWear (glorystarwears.com)",
    `Product Interest: ${data.get("product")}`,
    `Model / SKU: ${model}`,
    `Product URL: ${productUrl}`,
    `Product Direction: ${productDirection?.label || "Not specified"}`,
    `Product Shortlist: ${productShortlist || "None"}`,
    `Fabric Shortlist: ${fabricShortlist || "None"}`,
    `Estimated Quantity: ${data.get("quantity") || "Not provided"}`,
    `Target Market: ${data.get("market") || "Not provided"}`,
    `Expected Timeline: ${data.get("timeline") || "Not provided"}`,
    `Preferred Contact: ${data.get("preferredContact") || "No preference"}`,
    `Call Request: ${data.get("callRequest") || "No call requested"}`,
    `Reference Files Selected: ${referenceFileNames || "None"}`,
    `Reference File Transfer: ${referenceFileNames ? "Attach selected local files through the chosen send method" : "No local files selected"}`,
    `Reference File Link: ${data.get("referenceLink") || "None"}`,
    `Source Page: ${getInquirySource()}`,
    ...attributionLines,
    "",
    "Project Details:",
    data.get("message"),
  ];
};

const getInquiryPayload = (form) => {
  const data = new FormData(form);
  const referenceFiles = [...(form.querySelector("[data-reference-files]")?.files || [])];
  const referenceFileNames = referenceFiles
    .map((file) => file.name.replace(/[\r\n\t]/g, " ").slice(0, 120))
    .join(", ");
  const { model, productUrl, direction: productDirection } = getInquiryProductContext(data);
  const productShortlist = readStoredProductShortlist()
    .map((item) => `${item.label} (${item.path})`)
    .join(" | ");
  const fabricShortlist = (isContactPage ? readStoredFabricShortlist() : [])
    .map((item) => `${item.id} — ${item.name}`)
    .join(" | ");
  const quoteReadiness = getQuoteReadiness(form);
  const projectMessage = [
    `Buyer Type: ${data.get("buyerType") || "Not provided"}`,
    `Development Route: ${data.get("developmentRoute") || "Not sure yet"}`,
    `Preferred Contact: ${data.get("preferredContact") || "No preference"}`,
    `Call Request: ${data.get("callRequest") || "No call requested"}`,
    `Product Direction: ${productDirection?.label || "Not specified"}`,
    `Product Shortlist: ${productShortlist || "None"}`,
    `Fabric Shortlist: ${fabricShortlist || "None"}`,
    `Reference Files Selected: ${referenceFileNames || "None"}`,
    `Reference File Transfer: ${referenceFileNames ? "Attach selected local files through the chosen send method" : "No local files selected"}`,
    `Reference File Link: ${data.get("referenceLink") || "None"}`,
    "",
    String(data.get("message") || ""),
  ].join("\n");
  const attribution = readAttribution() || pageAttribution;
  const trafficAttribution = classifyAttribution(attribution);
  const payload = {
    payloadVersion: 2,
    model,
    productUrl,
    name: data.get("name"),
    email: data.get("email"),
    phone: data.get("phone"),
    buyerType: data.get("buyerType"),
    developmentRoute: data.get("developmentRoute"),
    briefReadiness: {
      version: 1,
      completed: quoteReadiness.completedCount,
      total: quoteReadiness.totalCount,
      level: quoteReadiness.level.key,
    },
    product: data.get("product"),
    quantity: data.get("quantity"),
    market: data.get("market"),
    timeline: data.get("timeline"),
    projectDetails: data.get("message"),
    message: `${projectMessage}\n\nAttribution Basis: ${trafficAttribution.basis}`,
    companyWebsite: data.get("companyWebsite"),
    consent: data.get("consent") === "on",
    sourcePage: getInquirySource(),
    landingPage: inquiryUrlWithoutQuery(attribution?.landingPage),
    referrer: inquiryUrlWithoutQuery(attribution?.referrer),
    trafficChannel: trafficAttribution.channel,
    trafficSource: trafficAttribution.source,
    campaign: attribution?.campaign || {},
  };

  // An unchanged retry reuses its receipt ID even with a fresh verification
  // token. An edited brief must never receive the receipt for its older data.
  const snapshot = JSON.stringify(payload);
  let attempt = quoteSubmissionIds.get(form);
  if (attempt?.snapshot !== snapshot) {
    attempt = { snapshot, id: crypto.randomUUID() };
    quoteSubmissionIds.set(form, attempt);
  }
  return { ...payload, submissionId: attempt.id, turnstileToken: turnstileStates.get(form)?.token || "" };
};

const setFormNote = (form, message, state) => {
  const note = form.querySelector("[data-form-note]");
  if (!note) return;
  note.textContent = message;
  note.dataset.state = state;
};

const copyText = async (value) => {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return true;
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.append(textarea);
  textarea.select();

  try {
    return document.execCommand("copy");
  } finally {
    textarea.remove();
  }
};

// The deadline includes headers and the JSON body. A stalled body must not
// leave a filled inquiry permanently disabled after headers have arrived.
const fetchJsonWithTimeout = (url, options = {}, timeoutMilliseconds = 8000) => {
  const controller = new AbortController();
  let timeout;
  const deadline = new Promise((_, reject) => {
    timeout = window.setTimeout(() => {
      controller.abort();
      reject(new Error("request_timeout"));
    }, timeoutMilliseconds);
  });
  const request = Promise.resolve()
    .then(() => fetch(url, { ...options, signal: controller.signal }))
    .then(async (response) => ({ response, result: await response.json().catch(() => ({})) }));
  return Promise.race([request, deadline]).finally(() => window.clearTimeout(timeout));
};

const loadTurnstile = () => {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (turnstileScriptPromise) return turnstileScriptPromise;

  turnstileScriptPromise = new Promise((resolve, reject) => {
    const callbackName = `glorystarwearTurnstileReady${++turnstileLoadSequence}`;
    const script = document.createElement("script");
    const fail = (reason) => {
      window.clearTimeout(timeout);
      delete window[callbackName];
      script.remove();
      reject(new Error(reason));
    };
    const timeout = window.setTimeout(() => fail("turnstile_timeout"), 10000);
    window[callbackName] = () => {
      window.clearTimeout(timeout);
      delete window[callbackName];
      if (window.turnstile) resolve(window.turnstile);
      else fail("turnstile_unavailable");
    };
    script.src = `https://challenges.cloudflare.com/turnstile/v0/api.js?onload=${callbackName}&render=explicit`;
    script.async = true;
    script.defer = true;
    script.addEventListener("error", () => {
      fail("turnstile_load_failed");
    }, { once: true });
    document.head.append(script);
  }).catch((error) => {
    turnstileScriptPromise = null;
    throw error;
  });

  return turnstileScriptPromise;
};

const setupTurnstile = async (form, siteKey) => {
  const container = form.querySelector("[data-turnstile-container]");
  const widget = form.querySelector("[data-turnstile-widget]");
  if (!container || !widget || !siteKey) throw new Error("turnstile_not_configured");

  const turnstile = await loadTurnstile();
  const state = { token: "", widgetId: "" };
  const canUpdateNote = () => form.getAttribute("aria-busy") !== "true" && form.getAttribute("data-inquiry-confirmed") !== "true";
  state.widgetId = turnstile.render(widget, {
    sitekey: siteKey,
    theme: "light",
    size: "flexible",
    callback: (token) => {
      state.token = token;
      if (canUpdateNote()) setFormNote(form, localeText("verify_complete", "Human verification complete. You can submit the inquiry securely."), "opening");
    },
    "expired-callback": () => {
      state.token = "";
      if (canUpdateNote()) setFormNote(form, localeText("verify_expired", "Human verification expired. Please verify again before secure submission."), "error");
    },
    "error-callback": () => {
      state.token = "";
      if (canUpdateNote()) setFormNote(form, localeText("verify_unavailable", "Human verification is unavailable. Please use WhatsApp or email."), "error");
    },
  });
  turnstileStates.set(form, state);
  container.hidden = false;
};

const resetTurnstile = (form) => {
  const state = turnstileStates.get(form);
  if (state) state.token = "";
  if (state?.widgetId && window.turnstile) window.turnstile.reset(state.widgetId);
};

const referenceFileRules = {
  maximumCount: 5,
  maximumTotalBytes: 20 * 1024 * 1024,
  allowedExtensions: new Set(["pdf", "csv", "xlsx", "xls", "doc", "docx", "png", "jpg", "jpeg", "webp"]),
};

const getReferenceFiles = (form) =>
  [...(form.querySelector("[data-reference-files]")?.files || [])];

const getReferenceFileExtension = (file) =>
  file.name.toLowerCase().split(".").pop()?.replace(/[^a-z0-9]/g, "") || "unknown";

const validateReferenceFiles = (files) => {
  if (files.length > referenceFileRules.maximumCount) {
    return { valid: false, reason: "too_many_files", message: localeText("files_count_error", "Choose no more than 5 reference files.") };
  }
  if (files.some((file) => !referenceFileRules.allowedExtensions.has(getReferenceFileExtension(file)))) {
    return { valid: false, reason: "unsupported_type", message: localeText("files_type_error", "Use PDF, spreadsheet, Word, PNG, JPG, or WebP files only.") };
  }
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  if (totalBytes > referenceFileRules.maximumTotalBytes) {
    return { valid: false, reason: "total_size", message: localeText("files_size_error", "Keep the combined file size at or below 20 MB.") };
  }
  return { valid: true, totalBytes };
};

const canShareReferenceFiles = (files) => {
  if (!files.length || typeof navigator.share !== "function" || typeof navigator.canShare !== "function") return false;
  try {
    return navigator.canShare({ files });
  } catch {
    return false;
  }
};

const revealQuoteField = (field) => {
  let details = field?.closest?.("details");
  while (details) {
    details.open = true;
    details = details.parentElement?.closest("details");
  }
};

// A temporary status or verification-script failure must not strand a filled
// inquiry. Keep retries explicit and never switch the buyer's sending channel.
const createSecureSubmissionController = (form, endpoint, submitButton) => {
  let available = false;
  let pending = null;
  if (!endpoint || !submitButton) return { initialize: async () => false, get available() { return false; } };

  const retryButton = document.createElement("button");
  retryButton.type = "button";
  retryButton.className = "button secondary";
  retryButton.textContent = localeText("secure_retry", "Retry secure connection");
  retryButton.hidden = true;
  retryButton.dataset.secureRetry = "";
  submitButton.insertAdjacentElement("afterend", retryButton);

  const initialize = () => {
    if (available) return Promise.resolve(true);
    if (pending) return pending;
    retryButton.disabled = true;
    setFormNote(form, localeText("secure_connecting", "Connecting the secure form. You can keep filling in your inquiry."), "opening");
    let stage = "availability";
    pending = (async () => {
      try {
        const { response, result: status } = await fetchJsonWithTimeout(endpoint, {
          method: "GET", mode: "cors", cache: "no-store", headers: { Accept: "application/json" },
        }, 4000);
        if (!response.ok || !status?.configured || !status.turnstileSiteKey) throw new Error("secure_unavailable");
        stage = "verification";
        await setupTurnstile(form, status.turnstileSiteKey);
        available = true;
        submitButton.hidden = false;
        submitButton.disabled = false;
        retryButton.hidden = true;
        setFormNote(form, localeText("secure_ready", "Secure form connected. Complete the human verification, then submit your inquiry."), "opening");
        return true;
      } catch {
        retryButton.hidden = false;
        setFormNote(form, localeText("secure_unavailable", "The secure connection is unavailable. Your entries are still here. Retry, or choose WhatsApp or email to send your inquiry."), "error");
        trackEvent("quote_connection_error", { form_location: window.location.pathname, connection_stage: stage });
        return false;
      } finally {
        retryButton.disabled = false;
      }
    })().finally(() => { pending = null; });
    return pending;
  };
  retryButton.addEventListener("click", () => { initialize(); });
  return { initialize, get available() { return available; } };
};

// One form has one active send, including while its connection initializes.
// Only a server-confirmed lead closes the controller to further submissions.
const createQuoteSubmissionController = (form, endpoint, submitButton, connection, validate) => {
  let pending = null;
  let confirmed = false;
  const perform = async () => {
    if (!validate("secure")) return false;
    if (!connection.available) {
      if (!await connection.initialize() || !validate("secure")) return false;
    }
    if (!turnstileStates.get(form)?.token) {
      setFormNote(form, localeText("verify", "Complete the human verification before secure submission, or use WhatsApp or email."), "error");
      return false;
    }

    const data = new FormData(form);
    const pendingFileCount = getReferenceFiles(form).length;
    const controls = [...form.elements].filter((field) => !field.disabled && field !== submitButton);
    submitButton.disabled = true;
    form.setAttribute("aria-busy", "true");
    setFormNote(form, localeText("sending", "Sending your inquiry securely. Please keep this page open."), "opening");
    let result;
    try {
      const payload = getInquiryPayload(form);
      controls.forEach((field) => { field.disabled = true; });
      const reply = await fetchJsonWithTimeout(endpoint, {
        method: "POST", mode: "cors", cache: "no-store",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }, 18000);
      result = reply.result;
      if (!isConfirmedLeadResponse(reply.response, result, payload.submissionId)) {
        throw new Error(result?.error || `HTTP ${reply.response.status}`);
      }
    } catch {
      setFormNote(form, localeText("submit_error", "We could not confirm receipt. Your entries are still here. Verify again to retry, or use WhatsApp or email."), "error");
      try {
        trackEvent("lead_submit_error", { form_location: window.location.pathname, product_interest: data.get("product") || "" });
      } catch { /* Optional telemetry must not prevent recovery. */ }
      submitButton.disabled = false;
      try { resetTurnstile(form); } catch { /* Other send routes and entered fields remain available. */ }
      return false;
    } finally {
      controls.forEach((field) => { field.disabled = false; });
    }

    confirmed = true;
    form.setAttribute("data-inquiry-confirmed", "true");
    const receiptSaved = storeLeadReceipt({ leadId: result.leadId, pendingFileCount });
    try {
      trackEvent("lead_submit_success", { form_location: window.location.pathname, product_interest: data.get("product") || "" });
    } catch { /* A telemetry failure cannot undo server-confirmed receipt. */ }
    if (receiptSaved) {
      try {
        window.location.assign(new URL(localizedSitePath("/thank-you.html"), window.location.href).href);
        return true;
      } catch { /* Keep the confirmation visible if navigation is unavailable. */ }
    }
    const confirmationText = localeText("receipt_inline", "Your inquiry was received. Keep this page for your records. If you selected local files, attach them separately in WhatsApp or email.");
    const referenceLabel = localeText("receipt_reference", "Inquiry reference");
    setFormNote(form, `${confirmationText} ${referenceLabel}: ${result.leadId}`, "success");
    return true;
  };
  const submit = () => {
    if (confirmed) return Promise.resolve(true);
    if (pending) return pending;
    pending = Promise.resolve().then(perform).finally(() => {
      form.removeAttribute("aria-busy");
      pending = null;
    });
    return pending;
  };
  return { submit, get pending() { return Boolean(pending); }, get confirmed() { return confirmed; } };
};

quoteForms.forEach((form, formIndex) => {
  let hasStartedQuote = false;
  let highestProgressMilestone = 0;
  let highestReadinessMilestone = 0;
  let lastReadinessSignature = "";
  const leadEndpoint = form.dataset.leadEndpoint || "";
  const serverSubmitButton = form.querySelector("[data-server-submit]");
  const quoteProgress = form.querySelector("[data-quote-progress]");
  const quoteProgressLabel = form.querySelector("[data-quote-progress-label]");
  const quoteProgressMeter = form.querySelector("[data-quote-progress-meter]");
  const requiredFields = [...form.querySelectorAll("input[required], select[required], textarea[required]")];
  // Native validation runs before the submit handler. Reveal invalid optional
  // controls too, so the browser can focus a URL or file inside a closed group.
  form.addEventListener("invalid", (event) => {
    revealQuoteField(event.target);
    event.target.setAttribute("aria-invalid", "true");
  }, true);
  const quoteReadiness = document.createElement("section");
  const quoteReadinessTitleId = `quote-readiness-title-${formIndex + 1}`;
  quoteReadiness.className = "quote-readiness";
  quoteReadiness.dataset.quoteReadiness = "";
  quoteReadiness.setAttribute("aria-labelledby", quoteReadinessTitleId);
  quoteReadiness.innerHTML = `
    <div class="quote-readiness-heading">
      <div><span>${localeText("readiness_eyebrow", "Project planning guidance")}</span><strong id="${quoteReadinessTitleId}">${localeText("readiness_title", "Improve your project brief")}</strong></div>
      <small data-quote-readiness-status role="status" aria-live="polite" aria-atomic="true"></small>
    </div>
    <p data-quote-readiness-summary>${localeText("readiness_summary_start", "Additional commercial and technical context helps us identify the appropriate review, sample, or quotation route.")}</p>
    <div class="quote-readiness-prompts" data-quote-readiness-prompts role="group" aria-label="${localeText("readiness_next", "Useful next inputs")}"></div>
    <small class="quote-readiness-boundary">${localeText("readiness_boundary", "Additional planning details are optional; complete the required fields to send. MOQ, feasibility, sample scope, price, and timing are confirmed after review. Selected local files must still be attached through the chosen send method; shared links must be viewable.")}</small>
  `;
  const quoteReadinessInsertionPoint = form.querySelector("[data-reference-link]")?.closest("label")
    || form.querySelector('[name="message"]')?.closest("label");
  quoteReadinessInsertionPoint?.insertAdjacentElement("afterend", quoteReadiness);
  const quoteReadinessStatus = quoteReadiness.querySelector("[data-quote-readiness-status]");
  const quoteReadinessSummary = quoteReadiness.querySelector("[data-quote-readiness-summary]");
  const quoteReadinessPrompts = quoteReadiness.querySelector("[data-quote-readiness-prompts]");
  const trackQuoteStart = () => {
    if (hasStartedQuote) return;
    hasStartedQuote = true;
    trackEvent("quote_start", { form_location: window.location.pathname });
  };

  const updateQuoteProgress = (shouldTrack = false) => {
    const completedFields = requiredFields.filter((field) => {
      if (field.type === "checkbox" || field.type === "radio") return field.checked;
      return Boolean(field.value.trim()) && field.checkValidity();
    }).length;
    const totalFields = requiredFields.length;
    const isComplete = totalFields > 0 && completedFields === totalFields;

    if (quoteProgressLabel) {
      const progressTemplate = isComplete
        ? localeText("quote_progress_ready", "{completed} of {total} essentials ready — choose how to send")
        : localeText("quote_progress", "{completed} of {total} essentials ready");
      quoteProgressLabel.textContent = progressTemplate
        .replace("{completed}", completedFields).replace("{total}", totalFields);
    }
    if (quoteProgressMeter) {
      quoteProgressMeter.max = totalFields || 1;
      quoteProgressMeter.value = completedFields;
    }
    if (quoteProgress) quoteProgress.dataset.complete = String(isComplete);

    if (!shouldTrack || !totalFields) return;
    const progressPercent = Math.round((completedFields / totalFields) * 100);
    const reachedMilestone = [100, 75, 50, 25]
      .find((milestone) => progressPercent >= milestone) || 0;
    if (reachedMilestone <= highestProgressMilestone) return;
    highestProgressMilestone = reachedMilestone;
    trackEvent("quote_progress", {
      form_location: window.location.pathname,
      progress_percent: reachedMilestone,
      completed_fields: completedFields,
      required_fields: totalFields,
    });
  };

  const renderQuoteReadiness = (shouldTrack = false) => {
    const readiness = getQuoteReadiness(form);
    if (!readiness.available) {
      quoteReadiness.hidden = true;
      return;
    }
    const readinessSignature = readiness.items.map((item) => Number(item.complete)).join("");
    if (readinessSignature !== lastReadinessSignature) {
      quoteReadiness.dataset.level = readiness.level.key;
      if (quoteReadinessStatus) {
        quoteReadinessStatus.textContent = localeText("readiness_progress", "{level} · {completed} of {total}").replace("{level}", readiness.level.label).replace("{completed}", readiness.completedCount).replace("{total}", readiness.totalCount);
      }
      if (quoteReadinessSummary) quoteReadinessSummary.textContent = readiness.summary;
    }

    if (quoteReadinessPrompts && readinessSignature !== lastReadinessSignature) {
      quoteReadinessPrompts.replaceChildren();
      if (!readiness.missingItems.length) {
        const completeNote = document.createElement("span");
        completeNote.className = "quote-readiness-complete";
        completeNote.textContent = localeText("readiness_complete_note", "The project context inputs are prepared for initial review.");
        quoteReadinessPrompts.append(completeNote);
      } else {
        const promptLabel = document.createElement("span");
        promptLabel.className = "quote-readiness-prompt-label";
        promptLabel.textContent = localeText("readiness_next", "Useful next inputs");
        quoteReadinessPrompts.append(promptLabel);
        readiness.missingItems.slice(0, 3).forEach((item) => {
          const prompt = document.createElement("button");
          prompt.type = "button";
          prompt.textContent = item.label;
          prompt.dataset.quoteReadinessTarget = item.fieldName;
          prompt.addEventListener("click", () => {
            const targetField = form.querySelector(`[name="${item.fieldName}"]`);
            if (!targetField) return;
            revealQuoteField(targetField);
            const reducedMotion = typeof window.matchMedia === "function"
              && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            targetField.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
            targetField.focus({ preventScroll: true });
            trackEvent("quote_readiness_prompt_select", {
              prompt_key: item.key,
              completed_inputs: readiness.completedCount,
              form_location: window.location.pathname,
            });
          });
          quoteReadinessPrompts.append(prompt);
        });
        if (readiness.missingItems.length > 3) {
          const remainingNote = document.createElement("small");
          remainingNote.className = "quote-readiness-more";
          remainingNote.textContent = localeText("readiness_more", "+{count} more after these").replace("{count}", readiness.missingItems.length - 3);
          quoteReadinessPrompts.append(remainingNote);
        }
      }
      lastReadinessSignature = readinessSignature;
    }

    if (!shouldTrack || !readiness.totalCount) return;
    const readinessPercent = Math.round((readiness.completedCount / readiness.totalCount) * 100);
    const reachedMilestone = [100, 75, 50, 25]
      .find((milestone) => readinessPercent >= milestone) || 0;
    if (reachedMilestone <= highestReadinessMilestone) return;
    highestReadinessMilestone = reachedMilestone;
    trackEvent("quote_readiness_progress", {
      form_location: window.location.pathname,
      progress_percent: reachedMilestone,
      completed_inputs: readiness.completedCount,
      missing_inputs: readiness.missingItems.map((item) => item.key).join("|").slice(0, 180),
    });
  };

  const updateQuoteReadiness = (shouldTrack = false) => {
    try {
      renderQuoteReadiness(shouldTrack);
    } catch {
      quoteReadiness.hidden = true;
    }
  };

  const handleQuoteUpdate = (event) => {
    const updatedField = event.target;
    if (updatedField?.matches?.("input, select, textarea") && updatedField.checkValidity()) {
      updatedField.removeAttribute("aria-invalid");
    }
    trackQuoteStart();
    updateQuoteProgress(true);
    updateQuoteReadiness(true);
  };

  form.addEventListener("input", handleQuoteUpdate);
  form.addEventListener("change", handleQuoteUpdate);

  const buyerTypeSelect = form.querySelector('[name="buyerType"]');
  const productSelect = form.querySelector('[name="product"]');
  buyerTypeSelect?.addEventListener("change", () => {
    const suggestion = productSuggestionsByBuyerType[buyerTypeSelect.value] || "";
    const previousSuggestion = productSelect?.dataset.buyerSuggested || "";
    const canUpdateProduct = productSelect && (!productSelect.value || productSelect.value === previousSuggestion);
    if (canUpdateProduct) {
      productSelect.value = suggestion;
      if (suggestion) productSelect.dataset.buyerSuggested = suggestion;
      else delete productSelect.dataset.buyerSuggested;
    }
    updateQuoteProgress(true);
    updateQuoteReadiness(true);
    if (buyerTypeSelect.value) {
      trackEvent("buyer_type_select", {
        buyer_type: buyerTypeSelect.value,
        product_suggested: Boolean(canUpdateProduct && suggestion),
      });
    }
  });
  updateQuoteProgress();
  updateQuoteReadiness();

  const validationMessage = localeText("quote_correct_fields", "Complete or correct the highlighted fields before sending.");
  const nameInput = form.elements.namedItem("name");
  const projectInput = form.elements.namedItem("message");
  const emailInput = form.elements.namedItem("email");
  const referenceLinkInput = form.querySelector("[data-reference-link]");
  const validateQuoteForm = (sendMethod) => {
    [nameInput, projectInput].forEach((field) => {
      field.setCustomValidity(field.value && !field.value.trim() ? validationMessage : "");
    });
    emailInput.setCustomValidity(emailInput.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim()) ? validationMessage : "");
    if (referenceLinkInput) {
      referenceLinkInput.setCustomValidity(referenceLinkInput.value && !/^https?:\/\//i.test(referenceLinkInput.value) ? validationMessage : "");
    }
    if (form.checkValidity()) return true;
    const invalidFieldElements = [...form.querySelectorAll("input, select, textarea")]
      .filter((field) => !field.checkValidity());
    invalidFieldElements.forEach((field) => field.setAttribute("aria-invalid", "true"));
    const invalidFields = invalidFieldElements
      .map((field) => field.name)
      .filter(Boolean);
    setFormNote(
      form,
      localeText("quote_correct_fields", "Complete or correct the highlighted fields before sending."),
      "error",
    );
    trackEvent("quote_validation_error", {
      send_method: sendMethod,
      missing_fields: invalidFields.join("|"),
      missing_count: invalidFields.length,
    });
    form.reportValidity();
    return false;
  };

  const referenceFileInput = form.querySelector("[data-reference-files]");
  const referenceFileStatus = form.querySelector("[data-reference-file-status]");
  const shareFilesButton = form.querySelector("[data-share-files]");
  [nameInput, projectInput, emailInput, referenceLinkInput].forEach((field) => {
    field?.addEventListener("input", () => field.setCustomValidity(""));
  });
  form.querySelectorAll("[data-whatsapp-inquiry], [data-email-inquiry], [data-copy-inquiry], [data-share-files]").forEach((button) => {
    button.disabled = false;
  });

  referenceFileInput?.addEventListener("change", () => {
    const files = getReferenceFiles(form);
    const validation = validateReferenceFiles(files);

    if (!validation.valid) {
      referenceFileInput.value = "";
      if (referenceFileStatus) referenceFileStatus.textContent = `${validation.message} ${localeText("files_none_attached", "No file was attached.")}`;
      if (shareFilesButton) shareFilesButton.hidden = true;
      setFormNote(form, validation.message, "error");
      trackEvent("quote_reference_files_rejected", { rejection_reason: validation.reason });
      return;
    }

    if (!files.length) {
      if (referenceFileStatus) referenceFileStatus.textContent = localeText("files_note", "Choose up to 5 files, 20 MB total. This form lists your file names only; use Share Brief + Files on a supported device, attach files in WhatsApp or email, or send a file link. You can also request a quote without a roster.");
      if (shareFilesButton) shareFilesButton.hidden = true;
      if (form.querySelector("[data-form-note]")?.dataset.state === "error") {
        setFormNote(form, localeText("files_cleared_note", "Local files cleared. You can still send your inquiry or share a file link."), "opening");
      }
      return;
    }

    const totalMegabytes = (validation.totalBytes / (1024 * 1024)).toFixed(1);
    const shareAvailable = canShareReferenceFiles(files);
    if (referenceFileStatus) {
      referenceFileStatus.textContent = localeText("files_selected", "Selected files: {count} ({size} MB).").replace("{count}", files.length).replace("{size}", totalMegabytes) + " " + (shareAvailable ? localeText("files_share_hint", "Use “Share Brief + Files” to pass them through your device.") : localeText("files_manual_hint", "Attach them manually after WhatsApp or email opens; the secure form sends filenames only."));
    }
    if (shareFilesButton) shareFilesButton.hidden = !shareAvailable;
    if (form.querySelector("[data-form-note]")?.dataset.state === "error") {
      setFormNote(form, localeText("files_ready_note", "Files updated. Your project brief is ready — send via the form, WhatsApp, email, or Share Brief + Files."), "opening");
    }
    trackEvent("quote_reference_files_selected", {
      file_count: files.length,
      file_types: [...new Set(files.map(getReferenceFileExtension))].join("|"),
      total_size_bucket: validation.totalBytes <= 5 * 1024 * 1024 ? "0_5mb" : validation.totalBytes <= 10 * 1024 * 1024 ? "5_10mb" : "10_20mb",
    });
  });

  referenceLinkInput?.addEventListener("change", () => {
    if (!referenceLinkInput.value || !referenceLinkInput.checkValidity()) return;
    trackEvent("quote_reference_link_added", { has_reference_link: true });
  });

  form.querySelector('[name="callRequest"]')?.addEventListener("change", (event) => {
    if (!event.currentTarget.value) return;
    trackEvent("call_request_select", { call_request_type: event.currentTarget.value });
  });

  const secureSubmission = createSecureSubmissionController(form, leadEndpoint, serverSubmitButton);
  const initializeSecureSubmission = secureSubmission.initialize;

  if (leadEndpoint && serverSubmitButton) {
    form.addEventListener("focusin", initializeSecureSubmission, { once: true });
    if ("IntersectionObserver" in window) {
      const secureSubmissionObserver = new IntersectionObserver((entries, observer) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        initializeSecureSubmission();
      }, { rootMargin: "300px 0px" });
      secureSubmissionObserver.observe(form);
    } else {
      initializeSecureSubmission();
    }
  }

  const quoteSubmission = createQuoteSubmissionController(form, leadEndpoint, serverSubmitButton, secureSubmission, validateQuoteForm);
  // Run one validation path for clicks, Enter, autofill changes and fallbacks.
  form.noValidate = true;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    quoteSubmission.submit();
  });

  form.querySelector("[data-whatsapp-inquiry]")?.addEventListener("click", () => {
    if (!validateQuoteForm("whatsapp")) return;

    const files = getReferenceFiles(form);
    const text = encodeURIComponent(
      ["Hi GloryStarWear, I want to start a custom sportswear project.", "", ...getInquiryLines(form)].join(
        "\n",
      ),
    );
    setFormNote(
      form,
      files.length
        ? localeText("whatsapp_open_files", "Opening WhatsApp with the project brief. Attach the selected files manually in the chat.")
        : localeText("whatsapp_open", "Opening WhatsApp with the project brief..."),
      "opening",
    );
    trackEvent("whatsapp_click", {
      link_context: "quote_form",
      cta_location: "form",
      product_interest: new FormData(form).get("product") || "",
    });
    const whatsappLink = document.createElement("a");
    whatsappLink.href = `https://wa.me/${whatsappNumber}?text=${text}`;
    whatsappLink.target = "_blank";
    whatsappLink.rel = "noreferrer";
    whatsappLink.click();
  });

  form.querySelector("[data-email-inquiry]")?.addEventListener("click", () => {
    if (!validateQuoteForm("email")) return;

    const data = new FormData(form);
    const files = getReferenceFiles(form);
    const subject = encodeURIComponent(`GloryStarWear inquiry - ${data.get("product")}`);
    const body = encodeURIComponent(getInquiryLines(form).join("\n"));

    setFormNote(
      form,
      files.length
        ? localeText("email_open_files", "Opening your email app. Attach the selected files manually, then send the message. It is not counted as received until it reaches the mailbox.")
        : localeText("email_open", "Opening your email app. This is not counted as received until you send the message and it reaches the mailbox."),
      "opening",
    );
    trackEvent("email_click", {
      link_context: "quote_form",
      cta_location: "form",
      product_interest: data.get("product") || "",
    });
    window.location.href = `mailto:${salesEmail}?subject=${subject}&body=${body}`;
  });

  form.querySelector("[data-copy-inquiry]")?.addEventListener("click", async (event) => {
    if (!validateQuoteForm("copy")) return;

    const button = event.currentTarget;
    const data = new FormData(form);
    const text = [
      "GloryStarWear custom sportswear inquiry",
      "",
      ...getInquiryLines(form),
    ].join("\n");

    button.disabled = true;
    try {
      const copied = await copyText(text);
      if (!copied) throw new Error("Clipboard access was unavailable");

      setFormNote(
        form,
        localeText("copied", "Project brief copied. Paste it into your preferred email or messaging app."),
        "success",
      );
      trackEvent("quote_copy_brief", { product_interest: data.get("product") || "" });
    } catch {
      setFormNote(form, localeText("copy_error", "Copy failed. Please use Email Inquiry or WhatsApp instead."), "error");
    } finally {
      button.disabled = false;
    }
  });

  shareFilesButton?.addEventListener("click", async () => {
    if (!validateQuoteForm("share")) return;

    const files = getReferenceFiles(form);
    const validation = validateReferenceFiles(files);
    if (!validation.valid || !canShareReferenceFiles(files)) {
      setFormNote(form, localeText("file_error", "File sharing is unavailable on this device. Use WhatsApp or email and attach the files manually."), "error");
      return;
    }

    shareFilesButton.disabled = true;
    try {
      await navigator.share({
        title: "GloryStarWear project brief",
        text: ["GloryStarWear custom sportswear inquiry", "", ...getInquiryLines(form)].join("\n"),
        files,
      });
      setFormNote(form, localeText("files_shared", "Your device share menu accepted the brief and files. Confirm delivery in the app you selected."), "success");
      trackEvent("quote_reference_files_shared", {
        file_count: files.length,
        file_types: [...new Set(files.map(getReferenceFileExtension))].join("|"),
      });
    } catch (error) {
      if (error?.name === "AbortError") {
        setFormNote(form, localeText("files_share_cancelled", "Sharing was cancelled. Your project brief is still here — edit, copy it, or send via WhatsApp, email, or a file link."), "opening");
      } else {
        setFormNote(form, localeText("files_share_failed", "The device could not share these files. Use WhatsApp or email and attach them manually."), "error");
      }
    } finally {
      shareFilesButton.disabled = false;
    }
  });
});

if ("IntersectionObserver" in window) {
  const quoteFormObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.25) return;
      trackEvent("quote_form_view", { form_location: window.location.pathname });
      observer.unobserve(entry.target);
    });
  }, { threshold: [0.25] });
  quoteForms.forEach((form) => quoteFormObserver.observe(form));
}

document.querySelectorAll("[data-buyer-path]").forEach((link) => {
  link.addEventListener("click", () => {
    const buyerPath = link.dataset.buyerPath || "unknown";
    try {
      sessionStorage.setItem(buyerPathStorageKey, JSON.stringify({ buyerPath, savedAt: Date.now() }));
    } catch {
      // The planning link still works when storage is unavailable.
    }
    trackEvent("buyer_path_select", { buyer_path: buyerPath });
  });
});

document.querySelectorAll("[data-buyer-quote]").forEach((link) => {
  link.addEventListener("click", () => {
    trackEvent("buyer_quote_select", { buyer_path: link.dataset.buyerQuote || "unknown" });
  });
});

const setupProductDetailExplorer = () => {
  const productPathMatch = window.location.pathname.match(/\/products\/([^/]+)\.html$/);
  const excludedProductPages = new Set(["index", "lookbook", "new-products", "more-sports"]);
  const productSlug = productPathMatch?.[1] || "";
  if (!productSlug || excludedProductPages.has(productSlug)) return;
  const productQuoteHref = getProductQuoteHref(window.location.pathname);

  const hero = document.querySelector("main > .product-hero");
  const skuCards = [...document.querySelectorAll(".sku-card")];
  if (!hero || !skuCards.length) return;

  const productName = hero.querySelector("h1")?.textContent.trim() || "Product details";
  const productSummary = hero.querySelector(".product-hero-content > p:not(.eyebrow)")?.textContent.trim() ||
    "Review the product direction, customization inputs, and approval points before sampling.";

  skuCards.forEach((card, index) => {
    const directionLabel = card.querySelector("h3")?.textContent.trim() || `Product direction ${index + 1}`;
    const cardContent = card.querySelector("div");
    if (!cardContent || cardContent.querySelector(".sku-quote-link")) return;
    const actions = document.createElement("nav");
    actions.className = "sku-card-actions";
    actions.setAttribute("aria-label", localeText("detail_card_actions", "{name} actions").replace("{name}", directionLabel));
    const existingDetailLink = cardContent.querySelector(".detail-link");
    if (existingDetailLink) actions.append(existingDetailLink);
    const quoteLink = document.createElement("a");
    quoteLink.className = "detail-link sku-quote-link";
    quoteLink.href = productQuoteHref;
    quoteLink.textContent = localeText("detail_direction_quote", "Ask about this direction");
    quoteLink.addEventListener("click", () => {
      try {
        sessionStorage.setItem(productDirectionStorageKey, JSON.stringify({
          label: directionLabel,
          sourcePath: window.location.pathname,
          savedAt: Date.now(),
        }));
      } catch {
        // The quote link still works when storage is unavailable.
      }
      trackEvent("product_direction_quote_select", {
        product_slug: productSlug,
        direction_label: directionLabel.slice(0, 80),
      });
    });
    actions.append(quoteLink);
    cardContent.append(actions);
  });

  const mediaItems = [];
  const seenImageSources = new Set();
  const addMediaItem = (picture, title, description) => {
    const image = picture?.querySelector("img");
    const imageSource = image?.getAttribute("src") || "";
    if (!picture || !imageSource || seenImageSources.has(imageSource)) return;
    if (!image.dataset.evidenceStatus) image.dataset.evidenceStatus = "illustrative";
    if (!image.dataset.mediaKind) image.dataset.mediaKind = "product-planning-reference";
    picture.dataset.evidenceStatus = image.dataset.evidenceStatus;
    const referencePrefix = localeText("detail_reference_caption", "Illustrative product-planning reference");
    const normalizedAlt = image.alt.trim().toLocaleLowerCase();
    if (image.alt && !normalizedAlt.startsWith("illustrative product-planning reference") && !normalizedAlt.startsWith(referencePrefix.toLocaleLowerCase())) {
      image.alt = `${referencePrefix}: ${image.alt}`;
    }
    seenImageSources.add(imageSource);
    mediaItems.push({ picture, title, description });
  };

  addMediaItem(hero.querySelector("picture"), localeText("detail_collection_overview", "Collection overview"), productSummary);
  skuCards.forEach((card, index) => {
    const title = card.querySelector("h3")?.textContent.trim() || `Product direction ${index + 1}`;
    const description = card.querySelector("li, p")?.textContent.trim() || "Review this direction against the approved specification and sample.";
    addMediaItem(card.querySelector("picture"), title, description);
  });
  const visibleMediaItems = mediaItems.slice(0, 6);
  if (!visibleMediaItems.length) return;
  const evidenceSlotLabels = /accessories|caps|bags|packaging|socks/.test(productSlug)
    ? ["Exterior", "Interior", "Base or reverse", "Closure and construction", "Logo or decoration"]
    : ["Front", "Back", "Fabric macro", "Stitch or seam macro", "Print or decoration macro"];
  const evidenceUiKeys = {
    "Front": "detail_evidence_front", "Back": "detail_evidence_back", "Fabric macro": "detail_evidence_fabric",
    "Stitch or seam macro": "detail_evidence_seam", "Print or decoration macro": "detail_evidence_print",
    "Exterior": "detail_evidence_exterior", "Interior": "detail_evidence_interior", "Base or reverse": "detail_evidence_base",
    "Closure and construction": "detail_evidence_closure", "Logo or decoration": "detail_evidence_logo",
  };
  const translatedEvidenceLabels = evidenceSlotLabels.map((label) => localeText(evidenceUiKeys[label], label));
  const planningResource = /basketball|football|futsal|soccer|volleyball|baseball|softball|rugby|hockey|cricket|netball|lacrosse|teamwear|team-polo|referee|cheer|esports|wrestling|badminton|handball|table-tennis|bowling|darts|ultimate/.test(productSlug)
    ? {
        href: "/assets/downloads/teamwear-roster-packing-template.csv",
        name: localeText("detail_roster_download", "Teamwear Roster Template"),
        analytics: "teamwear-roster-packing-template",
      }
    : /yoga|pilates|activewear|sports-bras|leggings|gym|training|athleisure|seamless|plus-size|compression/.test(productSlug)
      ? {
          href: "/assets/downloads/private-label-activewear-collection-planner.csv",
          name: localeText("detail_collection_download", "Collection Planner"),
          analytics: "private-label-activewear-collection-planner",
        }
      : {
          href: "/assets/downloads/sportswear-collection-development-brief.csv",
          name: localeText("detail_planning_download", "Product Brief CSV"),
          analytics: "sportswear-collection-development-brief",
        };

  const section = document.createElement("section");
  const headingId = `product-detail-explorer-${productSlug}`;
  const stageId = `product-detail-stage-${productSlug}`;
  section.className = "section product-detail-explorer";
  section.dataset.productDetailExplorer = "";
  section.setAttribute("aria-labelledby", headingId);
  section.innerHTML = `
    <div class="product-detail-explorer-layout">
      <div class="product-detail-gallery">
        <div class="product-detail-stage" id="${stageId}" role="tabpanel" tabindex="0">
          <div class="product-detail-stage-media" data-product-detail-stage-media></div>
          <div class="product-detail-stage-caption" role="status" aria-live="polite">
            <span data-product-ui="detail_selected_reference">Selected planning reference</span>
            <strong data-product-detail-stage-title></strong>
            <p data-product-detail-stage-description></p>
          </div>
        </div>
        <div class="product-detail-thumbnails" role="tablist" aria-label="Choose an illustrative product-planning reference" data-product-detail-thumbnails></div>
        <div class="product-detail-evidence-checklist">
          <div class="product-detail-evidence-heading">
            <div><span data-product-ui="detail_evidence_pack">Real style-specific detail pack</span><strong data-product-ui="detail_evidence_heading">Five evidence views to request before approval</strong></div>
            <a href="./lookbook.html#illustrative-detail-board-heading" data-product-ui="detail_evidence_link">See the five-view submission standard</a>
          </div>
          <details class="product-detail-group"><summary data-product-ui="detail_show_evidence">Show the five evidence views</summary><div class="product-detail-evidence-slots">
            ${translatedEvidenceLabels.map((label, index) => `
              <div>
                <span>${String(index + 1).padStart(2, "0")}</span>
                <strong>${label}</strong>
                <small data-product-ui="detail_evidence_pending">Real style-specific image not yet provided in a controlled evidence record.</small>
              </div>
            `).join("")}
          </div></details>
        </div>
        <p class="product-detail-disclosure"><strong data-product-ui="detail_illustration_title">Illustrative product-planning references:</strong> <span data-product-ui="detail_illustration_body">Unless a view is separately marked with a verified evidence record, treat every image in this explorer as illustrative—not a photograph of available stock, current production, a customer order, or an approved product specification. Confirm the actual sample, material, construction, color, decoration, and packaging for your project.</span></p>
      </div>
      <div class="product-detail-summary">
        <p class="eyebrow" data-product-ui="detail_eyebrow">Interactive product details</p>
        <h2 id="${headingId}"></h2>
        <p class="product-detail-intro"></p>
        <div class="product-detail-facts" aria-label="Product detail overview">
          <div><span data-product-ui="detail_visual_references">Visual references</span><strong>${visibleMediaItems.length}</strong></div>
          <div><span data-product-ui="detail_product_directions">Product directions</span><strong>${skuCards.length}</strong></div>
          <div><span data-product-ui="detail_bulk_release">Bulk release</span><strong data-product-ui="detail_sample_approval">Sample approval</strong></div>
        </div>
        <div class="product-detail-groups" data-product-detail-groups></div>
        <div class="product-detail-buyer-route">
          <strong data-product-ui="detail_buyer_question">Who is buying this product?</strong>
          <nav aria-label="Choose a buyer route for this product">
            <a href="${getProductQuoteHref(window.location.pathname, "startup_brand")}" data-product-buyer-route="startup_brand" data-product-ui="detail_buyer_startup">Startup</a>
            <a href="${getProductQuoteHref(window.location.pathname, "established_brand")}" data-product-buyer-route="established_brand" data-product-ui="detail_buyer_brand">Established brand</a>
            <a href="${getProductQuoteHref(window.location.pathname, "dealer_distributor")}" data-product-buyer-route="dealer_distributor" data-product-ui="detail_buyer_distributor">Distributor</a>
            <a href="${getProductQuoteHref(window.location.pathname, "club_school_team")}" data-product-buyer-route="club_school_team" data-product-ui="detail_buyer_team">Club or school</a>
          </nav>
        </div>
        <div class="product-detail-actions">
          <a class="button primary" href="${productQuoteHref}"><i data-lucide="send"></i><span data-product-ui="detail_quote">Request Details &amp; Quote</span></a>
          <a class="button secondary" href="../fabrics.html"><i data-lucide="swatch-book"></i><span data-product-ui="detail_compare_fabrics">Compare Fabrics</span></a>
          <a class="button secondary" href="${planningResource.href}" download data-resource-download="${planningResource.analytics}"><i data-lucide="download"></i>${planningResource.name}</a>
          <button class="button secondary product-shortlist-toggle" type="button" aria-pressed="false" data-product-shortlist-toggle><i data-lucide="bookmark-plus"></i><span data-product-ui="detail_shortlist_add">Add to Shortlist</span></button>
        </div>
        <div class="product-detail-shortlist" data-product-shortlist-panel>
          <div class="product-shortlist-heading"><div><span data-product-ui="detail_multi_brief">${localeText("quote_multi_eyebrow", "Multi-product brief")}</span><strong data-product-ui="detail_shortlist_title">Project shortlist</strong></div><small data-product-shortlist-count>0 of 4 saved</small></div>
          <p data-product-ui="detail_shortlist_intro">Save up to four product directions, compare them while browsing, and carry the list into one structured inquiry.</p>
          <div class="product-shortlist-items" data-product-shortlist-items></div>
          <div class="product-shortlist-footer"><span data-product-shortlist-note role="status" aria-live="polite">Saved only in this browser tab for the current inquiry.</span><a href="../contact.html#quote-form" data-product-shortlist-quote hidden><span data-product-ui="detail_build_brief">Build a Multi-Product Brief</span> <span aria-hidden="true">→</span></a></div>
        </div>
        <small class="product-detail-boundary" data-product-ui="detail_boundary">MOQ, sample cost, lead time, material availability, construction, decoration, testing, and reorder conditions are confirmed against the exact brief.</small>
      </div>
    </div>
  `;

  section.querySelectorAll("[data-product-ui]").forEach((element) => {
    element.textContent = localeText(element.dataset.productUi, element.textContent);
  });
  section.querySelector("[data-product-detail-thumbnails]").setAttribute("aria-label", localeText("detail_gallery_label", "Choose an illustrative product-planning reference"));
  section.querySelector(".product-detail-buyer-route nav").setAttribute("aria-label", localeText("detail_buyer_nav", "Choose a buyer route for this product"));
  section.querySelector(".product-detail-facts").setAttribute("aria-label", localeText("detail_fact_label", "Product detail overview"));
  section.querySelector("h2").textContent = `${productName}: ${localeText("detail_heading_suffix", "planning references, options, and specification points")}`;
  section.querySelector(".product-detail-intro").textContent = productSummary;
  const quoteIntro = hero.nextElementSibling;
  const detailInsertionPoint = quoteIntro?.matches("[data-quote-intro]") ? quoteIntro : hero;
  detailInsertionPoint.insertAdjacentElement("afterend", section);
  document.documentElement.classList.add("has-product-detail-explorer");

  const shortlistToggle = section.querySelector("[data-product-shortlist-toggle]");
  const shortlistToggleLabel = shortlistToggle?.querySelector("span");
  const shortlistCount = section.querySelector("[data-product-shortlist-count]");
  const shortlistItems = section.querySelector("[data-product-shortlist-items]");
  const shortlistNote = section.querySelector("[data-product-shortlist-note]");
  const shortlistQuote = section.querySelector("[data-product-shortlist-quote]");
  const currentShortlistItem = {
    slug: productSlug,
    label: productName.replace(/[\r\n\t]/g, " ").trim().slice(0, 100),
    path: window.location.pathname,
  };
  let productShortlist = readStoredProductShortlist();

  const renderProductShortlist = (message = "") => {
    const currentIsSelected = productShortlist.some((item) => item.slug === productSlug);
    const shortlistIsFull = productShortlist.length >= 4;
    if (shortlistToggle) {
      shortlistToggle.setAttribute("aria-pressed", String(currentIsSelected));
      shortlistToggle.classList.toggle("is-selected", currentIsSelected);
      shortlistToggle.disabled = shortlistIsFull && !currentIsSelected;
    }
    if (shortlistToggleLabel) {
      shortlistToggleLabel.textContent = currentIsSelected
        ? localeText("detail_shortlist_remove", "Remove from Shortlist")
        : shortlistIsFull
          ? localeText("detail_shortlist_full", "Shortlist Full")
          : localeText("detail_shortlist_add", "Add to Shortlist");
    }
    if (shortlistCount) shortlistCount.textContent = localeText("detail_shortlist_count", "{count} of 4 saved").replace("{count}", String(productShortlist.length));
    if (shortlistQuote) shortlistQuote.hidden = productShortlist.length === 0;
    if (shortlistNote) {
      shortlistNote.textContent = message || (shortlistIsFull && !currentIsSelected
        ? localeText("detail_shortlist_limit", "Four directions saved. Remove one before adding this product.")
        : localeText("detail_shortlist_saved", "Saved only in this browser tab for the current inquiry."));
    }
    if (!shortlistItems) return;
    shortlistItems.replaceChildren();
    if (!productShortlist.length) {
      const emptyState = document.createElement("span");
      emptyState.className = "product-shortlist-empty";
      emptyState.textContent = localeText("detail_shortlist_empty", "No product directions saved yet.");
      shortlistItems.append(emptyState);
      return;
    }
    productShortlist.forEach((item) => {
      const row = document.createElement("div");
      row.className = "product-shortlist-item";
      const link = document.createElement("a");
      link.href = item.path;
      link.textContent = item.label;
      if (item.slug === productSlug) link.setAttribute("aria-current", "page");
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.textContent = "×";
      removeButton.setAttribute("aria-label", localeText("detail_shortlist_remove_label", "Remove {name} from the project shortlist").replace("{name}", item.label));
      removeButton.addEventListener("click", () => {
        productShortlist = productShortlist.filter((candidate) => candidate.slug !== item.slug);
        saveStoredProductShortlist(productShortlist);
        renderProductShortlist(localeText("detail_shortlist_removed", "{name} removed from the project shortlist.").replace("{name}", item.label));
        trackEvent("product_shortlist_update", {
          action: "remove",
          product_slug: item.slug,
          selected_count: productShortlist.length,
        });
      });
      row.append(link, removeButton);
      shortlistItems.append(row);
    });
  };

  shortlistToggle?.addEventListener("click", () => {
    const currentIsSelected = productShortlist.some((item) => item.slug === productSlug);
    if (!currentIsSelected && productShortlist.length >= 4) {
      renderProductShortlist(localeText("detail_shortlist_limit", "Four directions are already saved. Remove one before adding this product."));
      return;
    }
    if (currentIsSelected) {
      productShortlist = productShortlist.filter((item) => item.slug !== productSlug);
    } else if (productShortlist.length < 4) {
      productShortlist.push(currentShortlistItem);
    }
    saveStoredProductShortlist(productShortlist);
    renderProductShortlist(localeText(currentIsSelected ? "detail_shortlist_removed" : "detail_shortlist_added", currentIsSelected ? "{name} removed from the project shortlist." : "{name} added to the project shortlist.").replace("{name}", currentShortlistItem.label));
    trackEvent("product_shortlist_update", {
      action: currentIsSelected ? "remove" : "add",
      product_slug: productSlug,
      selected_count: productShortlist.length,
    });
  });

  shortlistQuote?.addEventListener("click", () => {
    trackEvent("product_shortlist_quote", {
      selected_count: productShortlist.length,
      product_slugs: productShortlist.map((item) => item.slug).join("|").slice(0, 240),
    });
  });

  renderProductShortlist();

  section.querySelectorAll("[data-product-buyer-route]").forEach((link) => {
    link.addEventListener("click", () => {
      trackEvent("product_buyer_route_select", {
        product_slug: productSlug,
        buyer_path: link.dataset.productBuyerRoute || "unknown",
      });
    });
  });

  const detailGroups = section.querySelector("[data-product-detail-groups]");
  const createDetailGroup = (title, items, isOpen = false) => {
    const details = document.createElement("details");
    details.className = "product-detail-group";
    details.open = isOpen;
    const summary = document.createElement("summary");
    summary.textContent = localeText({
      "Product styles and options": "detail_styles",
      "Materials, construction, and branding": "detail_materials",
      "What to confirm before quotation": "detail_before_quote",
    }[title], title);
    const list = document.createElement("ul");
    items.forEach(({ label, text: itemText }) => {
      const item = document.createElement("li");
      const itemLabel = document.createElement("strong");
      const itemDescription = document.createElement("span");
      itemLabel.textContent = label;
      itemDescription.textContent = itemText;
      item.append(itemLabel, itemDescription);
      list.append(item);
    });
    details.append(summary, list);
    details.addEventListener("toggle", () => {
      if (!details.open) return;
      trackEvent("product_detail_section_open", {
        product_slug: productSlug,
        detail_section: title.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""),
      });
    });
    detailGroups.append(details);
  };

  const productOptions = skuCards.slice(0, 6).map((card, index) => ({
    label: card.querySelector("h3")?.textContent.trim() || `Product direction ${index + 1}`,
    text: [...card.querySelectorAll("li")]
      .slice(0, 3)
      .map((item) => item.textContent.trim())
      .join(" · ") || "Confirm the selected style, fit, size range, and intended use before sampling.",
  }));
  createDetailGroup("Product styles and options", productOptions, true);

  const systemCards = [...document.querySelectorAll(".product-system-grid article")];
  const systemDetails = systemCards.length
    ? systemCards.slice(0, 6).map((card) => ({
        label: [card.querySelector("span")?.textContent.trim(), card.querySelector("h3")?.textContent.trim()].filter(Boolean).join(" — "),
        text: card.querySelector("p")?.textContent.trim() || "Confirm this requirement in the approved specification.",
      }))
    : [
        { label: "Material", text: "Confirm composition, weight, handfeel, stretch, recovery, color reference, and availability." },
        { label: "Fit and construction", text: "Confirm measurements, tolerances, panel lines, seam type, reinforcement, and size grading." },
        { label: "Branding", text: "Confirm artwork, dimensions, placement anchors, decoration method, color, and durability checks." },
      ];
  createDetailGroup("Materials, construction, and branding", systemDetails);
  createDetailGroup("What to confirm before quotation", [
    { label: "Product definition", text: "Reference style or tech pack, front and back requirements, size range, fit direction, and intended use." },
    { label: "Order scope", text: "Quantity by style and color, target market, sample need, delivery country, and timing target." },
    { label: "Material and color", text: "Composition, weight, performance target, handfeel, color standard, and acceptable substitutions." },
    { label: "Decoration and packaging", text: "Logo files, dimensions, placement, labels, hangtags, polybags, barcodes, and carton sorting." },
    { label: "Approval control", text: "Sample ID, revision, measurement record, artwork approval, packaging approval, and written bulk release." },
  ]);

  const stage = section.querySelector(".product-detail-stage");
  const stageMedia = section.querySelector("[data-product-detail-stage-media]");
  const stageTitle = section.querySelector("[data-product-detail-stage-title]");
  const stageDescription = section.querySelector("[data-product-detail-stage-description]");
  const thumbnailList = section.querySelector("[data-product-detail-thumbnails]");
  const thumbnailButtons = [];
  let activeMediaIndex = 0;

  const preparePicture = (picture, sizes, loading) => {
    const clone = picture.cloneNode(true);
    clone.querySelectorAll("source").forEach((source) => source.setAttribute("sizes", sizes));
    const image = clone.querySelector("img");
    if (image) {
      image.setAttribute("sizes", sizes);
      image.setAttribute("loading", loading);
      image.setAttribute("decoding", "async");
      image.removeAttribute("fetchpriority");
    }
    return clone;
  };

  const showMediaItem = (index, userInitiated = false) => {
    const item = visibleMediaItems[index];
    if (!item) return;
    activeMediaIndex = index;
    stageMedia.replaceChildren(preparePicture(item.picture, "(max-width: 1040px) calc(100vw - 40px), 54vw", userInitiated ? "eager" : "lazy"));
    stageTitle.textContent = item.title;
    stageDescription.textContent = item.description;
    thumbnailButtons.forEach((button, buttonIndex) => {
      const isSelected = buttonIndex === index;
      button.setAttribute("aria-selected", String(isSelected));
      button.tabIndex = isSelected ? 0 : -1;
    });
    stage.setAttribute("aria-labelledby", thumbnailButtons[index]?.id || "");
    if (userInitiated) {
      trackEvent("product_detail_image_select", {
        product_slug: productSlug,
        image_position: index + 1,
        image_label: item.title.slice(0, 80),
      });
    }
  };

  visibleMediaItems.forEach((item, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.id = `product-detail-tab-${productSlug}-${index + 1}`;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-controls", stageId);
    button.setAttribute("aria-label", localeText("detail_show_reference", "Show {name}").replace("{name}", item.title));
    const position = document.createElement("span");
    position.className = "product-detail-thumbnail-position";
    position.textContent = String(index + 1).padStart(2, "0");
    const label = document.createElement("span");
    label.className = "product-detail-thumbnail-label";
    label.textContent = item.title;
    const status = document.createElement("small");
    status.textContent = localeText("detail_reference_caption", "Illustrative reference");
    button.append(position, label, status);
    button.addEventListener("click", () => showMediaItem(index, true));
    thumbnailButtons.push(button);
    thumbnailList.append(button);
  });

  thumbnailList.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const activeIndex = Math.max(0, thumbnailButtons.findIndex((button) => button.getAttribute("aria-selected") === "true"));
    const nextIndex = event.key === "Home"
      ? 0
      : event.key === "End"
        ? thumbnailButtons.length - 1
        : event.key === "ArrowRight"
          ? (activeIndex + 1) % thumbnailButtons.length
          : (activeIndex - 1 + thumbnailButtons.length) % thumbnailButtons.length;
    showMediaItem(nextIndex, true);
    thumbnailButtons[nextIndex].focus();
  });

  section.querySelector(".product-detail-actions .primary")?.addEventListener("click", () => {
    const selectedReference = visibleMediaItems[activeMediaIndex]?.title || productName;
    try {
      sessionStorage.setItem(productDirectionStorageKey, JSON.stringify({
        label: selectedReference,
        sourcePath: window.location.pathname,
        savedAt: Date.now(),
      }));
    } catch {
      // The quote link still works when storage is unavailable.
    }
    trackEvent("product_detail_quote_select", {
      product_slug: productSlug,
      selected_reference: selectedReference.slice(0, 80),
    });
  });

  showMediaItem(0);
  trackEvent("product_detail_view", {
    product_slug: productSlug,
    visual_reference_count: visibleMediaItems.length,
    product_direction_count: skuCards.length,
  });
};

setupProductDetailExplorer();

const fabricLibrary = document.querySelector("[data-fabric-library]");
if (fabricLibrary) {
  const filterButtons = [...fabricLibrary.querySelectorAll("[data-fabric-filter]")];
  const fabricCards = [...fabricLibrary.querySelectorAll("[data-fabric-groups]")];
  const status = fabricLibrary.querySelector("[data-fabric-filter-status]");
  const searchInput = fabricLibrary.querySelector("[data-fabric-search]");
  const structureSelect = fabricLibrary.querySelector("[data-fabric-structure]");
  const decorationSelect = fabricLibrary.querySelector("[data-fabric-decoration]");
  const resetButton = fabricLibrary.querySelector("[data-fabric-reset]");
  const shortlistInputs = [...fabricLibrary.querySelectorAll("[data-fabric-shortlist]")];
  const shortlistItems = fabricLibrary.querySelector("[data-fabric-shortlist-items]");
  const shortlistLimit = fabricLibrary.querySelector("[data-fabric-shortlist-limit]");
  const shortlistCopy = fabricLibrary.querySelector("[data-fabric-shortlist-copy]");
  const shortlistQuote = fabricLibrary.querySelector("[data-fabric-shortlist-quote]");
  const shortlistNote = fabricLibrary.querySelector("[data-fabric-shortlist-note]");
  let activeGroup = "all";

  fabricCards.forEach((card) => {
    card.dataset.fabricText = [
      card.dataset.fabricSearch || "",
      card.textContent || "",
    ].join(" ").toLowerCase();
  });

  const applyFabricFilters = (shouldTrack = false) => {
    const searchTerm = searchInput?.value.trim().toLowerCase() || "";
    const structure = structureSelect?.value || "all";
    const decoration = decorationSelect?.value || "all";
    let visibleCount = 0;

    fabricCards.forEach((card) => {
      const groups = (card.dataset.fabricGroups || "").split(/\s+/);
      const structures = (card.dataset.fabricStructures || "").split(/\s+/);
      const decorations = (card.dataset.fabricDecorations || "").split(/\s+/);
      const matchesGroup = activeGroup === "all" || groups.includes(activeGroup);
      const matchesStructure = structure === "all" || structures.includes(structure);
      const matchesDecoration = decoration === "all" || decorations.includes(decoration);
      const matchesSearch = !searchTerm || card.dataset.fabricText.includes(searchTerm);
      const isVisible = matchesGroup && matchesStructure && matchesDecoration && matchesSearch;
      card.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });

    if (status) {
      status.textContent = visibleCount === fabricCards.length
        ? `Showing all ${fabricCards.length} planning directions.`
        : `Showing ${visibleCount} of ${fabricCards.length} planning directions.`;
    }
    if (shouldTrack) {
      trackEvent("fabric_library_filter", {
        product_group: activeGroup,
        construction: structure,
        decoration,
        has_search: Boolean(searchTerm),
        result_count: visibleCount,
      });
    }
  };

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeGroup = button.dataset.fabricFilter || "all";
      filterButtons.forEach((item) => {
        const isActive = item === button;
        item.classList.toggle("is-active", isActive);
        item.setAttribute("aria-pressed", String(isActive));
      });
      applyFabricFilters(true);
    });
  });

  searchInput?.addEventListener("input", () => applyFabricFilters());
  searchInput?.addEventListener("change", () => applyFabricFilters(true));
  structureSelect?.addEventListener("change", () => applyFabricFilters(true));
  decorationSelect?.addEventListener("change", () => applyFabricFilters(true));
  resetButton?.addEventListener("click", () => {
    activeGroup = "all";
    if (searchInput) searchInput.value = "";
    if (structureSelect) structureSelect.value = "all";
    if (decorationSelect) decorationSelect.value = "all";
    filterButtons.forEach((button) => {
      const isActive = button.dataset.fabricFilter === "all";
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
    applyFabricFilters(true);
    searchInput?.focus();
  });

  const getSelectedFabricDirections = () => shortlistInputs
    .filter((input) => input.checked)
    .map((input) => {
      const card = input.closest("[data-fabric-id]");
      return {
        id: card?.dataset.fabricId || input.value,
        name: card?.querySelector("h3")?.textContent.trim() || "Material direction",
      };
    });

  const saveFabricShortlist = (items) => {
    try {
      if (items.length) {
        sessionStorage.setItem(fabricShortlistStorageKey, JSON.stringify({ items, savedAt: Date.now() }));
      } else {
        sessionStorage.removeItem(fabricShortlistStorageKey);
      }
    } catch {
      // The visible shortlist still works when storage is unavailable.
    }
  };

  const updateFabricShortlist = (message = "") => {
    const selected = getSelectedFabricDirections();
    const reachedLimit = selected.length >= 4;
    shortlistInputs.forEach((input) => {
      input.disabled = reachedLimit && !input.checked;
    });
    if (shortlistItems) {
      shortlistItems.replaceChildren();
      if (!selected.length) {
        const emptyItem = document.createElement("li");
        emptyItem.textContent = "No material directions selected yet.";
        shortlistItems.append(emptyItem);
      } else {
        selected.forEach((item) => {
          const listItem = document.createElement("li");
          const itemLabel = document.createElement("span");
          itemLabel.textContent = `${item.id} — ${item.name}`;
          const removeButton = document.createElement("button");
          removeButton.type = "button";
          removeButton.className = "fabric-shortlist-remove";
          removeButton.dataset.fabricShortlistRemove = item.id;
          removeButton.textContent = localeText("quote_multi_remove", "Remove");
          removeButton.setAttribute("aria-label", `Remove ${item.id} — ${item.name} from shortlist`);
          listItem.append(itemLabel, removeButton);
          shortlistItems.append(listItem);
        });
      }
    }
    if (shortlistLimit) shortlistLimit.textContent = `${selected.length} of 4 selected`;
    if (shortlistCopy) shortlistCopy.disabled = selected.length === 0;
    if (shortlistNote) {
      shortlistNote.textContent = message || (selected.length
        ? "Shortlist saved for this browser session and ready to carry into the quote form."
        : "Choose one to four directions to create a fabric brief.");
    }
    saveFabricShortlist(selected);
    return selected;
  };

  shortlistItems?.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const removeButton = event.target.closest("[data-fabric-shortlist-remove]");
    if (!removeButton || !shortlistItems.contains(removeButton)) return;

    const removeButtons = [...shortlistItems.querySelectorAll("[data-fabric-shortlist-remove]")];
    const removeIndex = removeButtons.indexOf(removeButton);
    const fabricId = removeButton.dataset.fabricShortlistRemove || "";
    const input = shortlistInputs.find((candidate) => {
      const candidateId = candidate.closest("[data-fabric-id]")?.dataset.fabricId || candidate.value;
      return candidateId === fabricId;
    });
    if (!input) return;

    input.checked = false;
    const selected = updateFabricShortlist(`${fabricId} removed. You can now add another material direction.`);
    const nextRemoveButtons = [...shortlistItems.querySelectorAll("[data-fabric-shortlist-remove]")];
    const nextFocusTarget = nextRemoveButtons[removeIndex]
      || nextRemoveButtons[nextRemoveButtons.length - 1]
      || shortlistCopy
      || shortlistQuote;
    nextFocusTarget?.focus();
    trackEvent("fabric_shortlist_update", { selected_count: selected.length });
  });

  const restoredShortlistIds = new Set(readStoredFabricShortlist().map((item) => item.id));
  shortlistInputs.forEach((input) => {
    const cardId = input.closest("[data-fabric-id]")?.dataset.fabricId || input.value;
    input.checked = restoredShortlistIds.has(cardId);
    input.addEventListener("change", () => {
      const beforeUpdate = getSelectedFabricDirections();
      if (beforeUpdate.length > 4) {
        input.checked = false;
        updateFabricShortlist("Choose no more than four material directions for one comparison brief.");
        return;
      }
      const selected = updateFabricShortlist();
      trackEvent("fabric_shortlist_update", { selected_count: selected.length });
    });
  });

  shortlistCopy?.addEventListener("click", async () => {
    const selected = getSelectedFabricDirections();
    if (!selected.length) return;
    const text = [
      "GloryStarWear fabric planning shortlist",
      "",
      ...selected.map((item) => `${item.id} — ${item.name}`),
      "",
      "Please confirm the exact supplier code, composition, construction, finished GSM, stretch, finish, color, decoration compatibility, MOQ, testing, availability, and physical sample for this project.",
    ].join("\n");
    shortlistCopy.disabled = true;
    try {
      if (!(await copyText(text))) throw new Error("copy_unavailable");
      if (shortlistNote) shortlistNote.textContent = "Fabric shortlist copied. Add your product, quantity, market, and color requirements before sending.";
      trackEvent("fabric_shortlist_copy", { selected_count: selected.length });
    } catch {
      if (shortlistNote) shortlistNote.textContent = "Copying is unavailable in this browser. Use Request Coded Swatches to carry the shortlist into the quote form.";
    } finally {
      shortlistCopy.disabled = false;
    }
  });

  shortlistQuote?.addEventListener("click", () => {
    const selected = updateFabricShortlist();
    trackEvent("fabric_shortlist_quote", { selected_count: selected.length });
  });

  updateFabricShortlist();
  applyFabricFilters();
}

if (catalogGrid) {
  const catalogCards = [...catalogGrid.querySelectorAll(".product-card")];
  const searchInput = document.querySelector("[data-catalog-search]");
  const clearSearchButton = document.querySelector("[data-catalog-clear]");
  const resetButton = document.querySelector("[data-catalog-reset]");
  const resultStatus = document.querySelector("[data-catalog-results]");
  const emptyState = document.querySelector("[data-catalog-empty]");
  const filterButtons = [...document.querySelectorAll("[data-catalog-filter]")];
  const catalogGroups = {
    activewear: new Set([
      "yoga-wear", "yoga-leggings", "sports-bras", "seamless-activewear", "plus-size-activewear",
      "athleisure", "hoodies-sweatshirts", "joggers-tracksuits", "training-wear",
      "gym-tshirts-tank-tops", "training-shorts-joggers", "private-label-gym-clothing",
      "compression-base-layers", "pilates-activewear", "private-label-gym-leggings",
    ]),
    teamwear: new Set([
      "basketball-wear", "basketball-jerseys", "football-kits", "football-jerseys",
      "custom-sublimated-teamwear", "volleyball-teamwear", "volleyball-uniforms",
      "team-warm-up-jackets", "baseball-softball-teamwear", "rugby-hockey-teamwear",
      "youth-sportswear", "club-fan-merchandise", "club-hoodies-varsity-jackets", "soccer-uniforms",
      "esports-jerseys", "cheerleading-uniforms", "track-field-uniforms", "lacrosse-uniforms",
      "wrestling-singlets", "gymnastics-leotards", "cricket-uniforms", "american-football-uniforms",
      "netball-uniforms", "ice-hockey-jerseys",
      "flag-football-uniforms", "baseball-uniforms", "softball-uniforms",
      "rugby-uniforms", "field-hockey-uniforms", "custom-handball-uniforms",
      "custom-futsal-uniforms", "custom-bowling-shirts", "custom-darts-shirts",
      "custom-ultimate-jerseys", "custom-team-polo-shirts",
      "custom-beach-volleyball-uniforms", "custom-referee-uniforms",
    ]),
    specialty: new Set([
      "running-wear", "running-singlets-shirts", "tennis-pickleball-apparel", "cycling-wear",
      "cycling-jerseys-bib-shorts", "outdoor-training-outerwear", "golf-apparel",
      "golf-polo-shirts-skorts", "swimwear-water-sports", "rash-guards-board-shorts",
      "combat-sports-apparel", "mma-rash-guards-fight-shorts", "racket-sports-apparel",
      "dancewear-cheer", "trail-hiking-apparel", "winter-sports-apparel",
      "triathlon-endurance-apparel", "marathon-event-apparel",
      "custom-fishing-apparel", "custom-rowing-uniforms", "custom-running-shorts",
      "custom-boxing-apparel", "custom-padel-apparel", "badminton-uniforms",
      "custom-table-tennis-uniforms", "custom-weightlifting-singlets",
      "custom-cycling-skinsuits", "custom-triathlon-suits", "custom-motocross-jerseys",
    ]),
    accessories: new Set([
      "accessories", "custom-sports-socks", "custom-sports-caps-bags",
      "private-label-sportswear-packaging",
    ]),
  };
  let activeFilter = "all";

  const getCardCategory = (slug) => {
    const group = Object.entries(catalogGroups).find(([, slugs]) => slugs.has(slug));
    return group?.[0] || "discovery";
  };

  catalogCards.forEach((card) => {
    const cardLink = card.querySelector(".product-card-link");
    const href = cardLink?.getAttribute("href") || "";
    const slug = href.split("/").pop()?.replace(/\.html$/, "") || "";
    card.dataset.catalogCategory = getCardCategory(slug);
    card.dataset.catalogText = card.textContent.toLowerCase();
    const cardContent = card.querySelector("div");
    if (cardContent && !cardContent.querySelector(".product-card-detail-cue")) {
      const detailCue = document.createElement("span");
      detailCue.className = "product-card-detail-cue";
      detailCue.textContent = "Explore product direction";
      cardContent.append(detailCue);
    }
    cardLink?.addEventListener("click", () => {
      trackEvent("product_card_open", {
        product_slug: slug,
        catalog_category: card.dataset.catalogCategory,
      });
    });
  });

  const applyCatalogFilters = () => {
    const query = searchInput?.value.trim().toLowerCase() || "";
    let visibleCount = 0;

    catalogCards.forEach((card) => {
      const matchesFilter = activeFilter === "all" || card.dataset.catalogCategory === activeFilter;
      const matchesSearch = !query || card.dataset.catalogText.includes(query);
      const isVisible = matchesFilter && matchesSearch;
      card.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });

    if (clearSearchButton) {
      clearSearchButton.hidden = !query;
    }
    if (resultStatus) {
      resultStatus.textContent = visibleCount === catalogCards.length
        ? `Showing all ${catalogCards.length} categories`
        : `Showing ${visibleCount} of ${catalogCards.length} categories`;
    }
    if (emptyState) {
      emptyState.hidden = visibleCount !== 0;
    }
  };

  const setCatalogFilter = (filter) => {
    activeFilter = filter;
    filterButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.catalogFilter === activeFilter));
    });
    applyCatalogFilters();
  };

  const resetCatalog = () => {
    if (searchInput) searchInput.value = "";
    setCatalogFilter("all");
    searchInput?.focus();
  };

  filterButtons.forEach((button) => {
    button.setAttribute("aria-controls", catalogGrid.id);
    button.addEventListener("click", () => {
      setCatalogFilter(button.dataset.catalogFilter);
      trackEvent("catalog_filter", { catalog_filter: button.dataset.catalogFilter });
    });
  });

  searchInput?.addEventListener("input", applyCatalogFilters);
  searchInput?.addEventListener("change", () => {
    const searchTerm = searchInput.value.trim();
    if (searchTerm) {
      trackEvent("catalog_search", { search_term: searchTerm.slice(0, 80) });
    }
  });
  searchInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && searchInput.value.trim()) {
      trackEvent("catalog_search", { search_term: searchInput.value.trim().slice(0, 80) });
    }
    if (event.key === "Escape" && searchInput.value) {
      searchInput.value = "";
      applyCatalogFilters();
    }
  });
  clearSearchButton?.addEventListener("click", () => {
    searchInput.value = "";
    applyCatalogFilters();
    searchInput.focus();
  });
  resetButton?.addEventListener("click", resetCatalog);
  applyCatalogFilters();
}

const renderIcons = () => {
  window.lucide?.createIcons();
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", renderIcons, { once: true });
} else {
  renderIcons();
}
