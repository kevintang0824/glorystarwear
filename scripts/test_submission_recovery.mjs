import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

// Exercise actual transport, payload and controller code. No browser, CAPTCHA,
// Analytics endpoint or production inquiry is used by these synthetic tests.
const source = await readFile(process.env.GSW_SUBMISSION_RUNTIME_SOURCE || new URL("../script.js", import.meta.url), "utf8");
const transport = source.slice(source.indexOf("const fetchJsonWithTimeout ="), source.indexOf("const loadTurnstile ="));
const confirmation = source.slice(source.indexOf("const validLeadId ="), source.indexOf("const storeLeadReceipt ="));
const payload = source.slice(source.indexOf("const getInquiryProductContext ="), source.indexOf("const setFormNote ="));
const controller = source.slice(source.indexOf("const createQuoteSubmissionController ="), source.indexOf("quoteForms.forEach((form, formIndex)"));
const verification = source.slice(source.indexOf("const setupTurnstile ="), source.indexOf("const resetTurnstile ="));
const flush = async () => { for (let i = 0; i < 20; i += 1) await Promise.resolve(); };
const deferred = () => { let resolve; let reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };

function harness(config = {}) {
  const requests = []; const timers = new Map(); const notes = []; const events = [];
  const receipts = []; const navigations = []; const states = new WeakMap();
  let timerId = 0; let uuid = 0; let resets = 0; let validations = 0; let widgetCallbacks;
  const window = {
    location: { href: "https://glorystarwears.com/contact.html", pathname: "/contact.html", assign(url) { if (config.navigationFails) throw Error("Navigation blocked"); navigations.push(url); } },
    setTimeout(fn, delay) { timers.set(++timerId, { fn, delay }); return timerId; },
    clearTimeout(id) { timers.delete(id); },
  };
  const createForm = () => {
    const attributes = new Map(); const container = { hidden: true }; const widget = {};
    return {
      fields: new Map(Object.entries({ name: "Synthetic Test", email: "test@example.com", product: "Custom esports jerseys", message: "Local regression only. Never send.", consent: "on" })),
      attributes,
      elements: [{ disabled: false }, { disabled: true }],
      setAttribute: (key, value) => attributes.set(key, value),
      removeAttribute: (key) => attributes.delete(key),
      getAttribute: (key) => attributes.get(key) ?? null,
      querySelector: (selector) => selector === "[data-turnstile-container]" ? container : selector === "[data-turnstile-widget]" ? widget : null,
    };
  };
  const response = (body) => ({ ok: true, status: 201, json: async () => ({ ok: true, leadId: body.submissionId }) });
  const context = vm.createContext({
    window, URL, AbortController,
    document: { referrer: "" }, siteOrigin: "https://glorystarwears.com",
    readInquirySource: () => null, parseProductPagePath: () => null,
    fetch: async (url, options) => {
      const request = { url, options, body: JSON.parse(options.body || "{}") }; requests.push(request);
      return config.transport ? config.transport(request) : response(request.body);
    },
    localeText: (key, fallback) => config.ui?.[key] || fallback,
    setFormNote: (_, message, state) => notes.push({ message, state }),
    trackEvent: (name, details) => { if (config.telemetryFails) throw Error("Analytics unavailable"); events.push({ name, details }); },
    FormData: class { constructor(form) { this.fields = new Map(form.fields); } get(key) { return this.fields.get(key) ?? ""; } },
    turnstileStates: states, quoteSubmissionIds: new WeakMap(),
    crypto: { randomUUID: () => `00000000-0000-4000-8000-${String(++uuid).padStart(12, "0")}` },
    getReferenceFiles: () => [],
    resetTurnstile: (form) => { resets += 1; states.get(form).token = ""; if (config.resetFails) throw Error("Widget reset failed"); },
    storeLeadReceipt: (receipt) => { receipts.push(receipt); return config.storageAvailable !== false; },
    localizedSitePath: (path) => path,
    readAttribution: () => null, pageAttribution: { campaign: {} },
    classifyAttribution: () => ({ channel: "direct", source: "direct", basis: "direct" }),
    isContactPage: true, readStoredProductDirection: () => null,
    readStoredProductShortlist: () => [], readStoredFabricShortlist: () => [],
    getInquirySource: () => "/contact.html",
    getQuoteReadiness: () => ({ completedCount: 1, totalCount: 7, level: { key: "starting" } }),
    loadTurnstile: async () => ({ render(_, callbacks) { widgetCallbacks = callbacks; return "synthetic-widget"; } }),
  });
  vm.runInContext(`${transport}\n${confirmation}\n${payload}\n${controller}\n${verification}\nglobalThis.api = { createQuoteSubmissionController, fetchJsonWithTimeout, setupTurnstile };`, context);
  const connection = config.connection || { available: true, initialize: async () => true };
  const make = () => {
    const form = createForm(); const button = { disabled: false };
    states.set(form, { token: config.token === "" ? "" : "synthetic-token" });
    return { form, button, controller: context.api.createQuoteSubmissionController(form, "/api/lead", button, connection, () => { validations += 1; return config.valid !== false; }) };
  };
  return {
    ...make(), make, config, response, requests, timers, notes, events, receipts, navigations, states,
    setup: context.api.setupTurnstile, fetchJson: context.api.fetchJsonWithTimeout,
    fire(delay) { const timer = [...timers.values()].find((entry) => entry.delay === delay); assert.ok(timer, `Expected ${delay}ms timer`); timer.fn(); },
    get resets() { return resets; }, get validations() { return validations; }, get callbacks() { return widgetCallbacks; },
  };
}

// A timeout remains active before headers and while a JSON body is stalled.
const noHeaders = harness({ transport: () => new Promise(() => {}) });
const headerRequest = noHeaders.fetchJson("/api/lead", { method: "GET" }, 4000);
await flush(); noHeaders.fire(4000);
await assert.rejects(headerRequest, /request_timeout/);
assert.equal(noHeaders.requests[0].options.signal.aborted, true);
assert.equal(noHeaders.timers.size, 0);

const statusBody = deferred();
const stalledStatus = harness({ transport: () => ({ ok: true, status: 200, json: () => statusBody.promise }) });
const statusRequest = stalledStatus.fetchJson("/api/lead", { method: "GET" }, 4000);
await flush(); stalledStatus.fire(4000);
await assert.rejects(statusRequest, /request_timeout/);
assert.equal(stalledStatus.timers.size, 0);
statusBody.resolve({ configured: true, turnstileSiteKey: "synthetic-key" });
await flush();

const body = deferred();
const stalled = harness({ transport: () => ({ ok: true, status: 201, json: () => body.promise }) });
const originalFields = [...stalled.form.fields];
const sending = stalled.controller.submit();
assert.equal(stalled.controller.submit(), sending, "Concurrent sends share one promise");
await flush();
assert.equal(stalled.requests.length, 1);
assert.equal(stalled.button.disabled, true);
assert.equal(stalled.form.getAttribute("aria-busy"), "true");
assert.equal(stalled.form.elements[0].disabled, true, "Freeze edits while the captured payload is in flight");
const originalId = stalled.requests[0].body.submissionId;
stalled.fire(18000);
assert.equal(await sending, false);
assert.equal(stalled.requests[0].options.signal.aborted, true);
assert.equal(stalled.controller.pending, false);
assert.equal(stalled.button.disabled, false);
assert.equal(stalled.form.getAttribute("aria-busy"), null);
assert.equal(stalled.form.elements[0].disabled, false, "Restore input controls after failure");
assert.equal(stalled.form.elements[1].disabled, true, "Preserve disabled controls");
assert.deepEqual([...stalled.form.fields], originalFields, "Draft inputs must remain intact");
assert.equal(stalled.receipts.length, 0);
assert.equal(stalled.navigations.length, 0);
assert.equal(stalled.resets, 1);
assert.equal(stalled.timers.size, 0);
body.resolve({ ok: true, leadId: originalId });
await flush();
assert.equal(stalled.controller.confirmed, false, "A late body must not turn a timed-out attempt into success");
assert.equal(stalled.events.filter(e => e.name === "lead_submit_success").length, 0);

// An explicit retry with renewed verification keeps the existing attempt ID.
stalled.config.transport = request => stalled.response(request.body);
stalled.states.get(stalled.form).token = "renewed-synthetic-token";
assert.equal(await stalled.controller.submit(), true);
assert.equal(stalled.requests.length, 2);
assert.equal(stalled.requests[1].body.submissionId, originalId);
assert.equal(stalled.requests[1].body.turnstileToken, "renewed-synthetic-token");
assert.equal(stalled.controller.confirmed, true);
assert.equal(stalled.form.getAttribute("data-inquiry-confirmed"), "true");
assert.equal(stalled.navigations.length, 1);
assert.equal(stalled.receipts.length, 1);
await stalled.controller.submit();
assert.equal(stalled.requests.length, 2, "Confirmed forms cannot send again");
assert.equal(stalled.events.filter(e => e.name === "lead_submit_success").length, 1);

const edited = harness({ transport: () => ({ ok: false, status: 503, json: async () => ({}) }) });
assert.equal(await edited.controller.submit(), false);
edited.form.fields.set("message", "Edited synthetic project requirements");
edited.form.fields.set("model", "LOCAL-TEST-2");
edited.states.get(edited.form).token = "renewed-synthetic-token";
edited.config.transport = (request) => edited.response(request.body);
assert.equal(await edited.controller.submit(), true);
assert.notEqual(edited.requests[1].body.submissionId, edited.requests[0].body.submissionId);
assert.equal(edited.requests[1].body.projectDetails, "Edited synthetic project requirements");
assert.equal(edited.requests[1].body.model, "LOCAL-TEST-2");
assert.equal(edited.receipts[0].leadId, edited.requests[1].body.submissionId);

const initializing = deferred();
const waiting = harness({ connection: { available: false, initialize: () => initializing.promise } });
const waitingSend = waiting.controller.submit();
assert.equal(waiting.controller.submit(), waitingSend);
await flush(); assert.equal(waiting.requests.length, 0);
initializing.resolve(true);
assert.equal(await waitingSend, true);
assert.equal(waiting.requests.length, 1);
assert.equal(waiting.validations, 2, "Revalidate the draft after asynchronous initialization");

for (const response of [
  { ok: false, status: 502, json: async () => ({ error: "lead_delivery_failed" }) },
  { ok: true, status: 202, json: async () => ({ ok: true }) },
  { ok: true, status: 201, json: async () => ({ ok: true, leadId: "invalid-reference" }) },
  { ok: true, status: 201, json: async () => ({ ok: true, leadId: "71f0db0e-36a1-4703-a5db-475eb93db043" }) },
  { ok: true, status: 201, json: async () => { throw Error("Invalid JSON"); } },
]) {
  const failed = harness({ transport: () => response });
  assert.equal(await failed.controller.submit(), false);
  assert.equal(failed.controller.confirmed, false);
  assert.equal(failed.button.disabled, false);
  assert.equal(failed.receipts.length, 0);
  assert.equal(failed.notes.at(-1).state, "error");
  assert.equal(failed.timers.size, 0);
}

for (const config of [{ storageAvailable: false }, { navigationFails: true }, { telemetryFails: true }]) {
  const confirmed = harness(config);
  assert.equal(await confirmed.controller.submit(), true);
  assert.equal(confirmed.controller.confirmed, true);
  assert.equal(confirmed.button.disabled, true);
  assert.equal(confirmed.receipts.length, 1);
  assert.equal(confirmed.resets, 0);
  assert.equal(confirmed.notes.some(note => note.state === "error"), false, "Client failures cannot contradict server receipt");
  if (config.storageAvailable === false || config.navigationFails) {
    assert.equal(confirmed.notes.at(-1).state, "success");
    assert.ok(confirmed.notes.at(-1).message.includes(confirmed.requests[0].body.submissionId), "Inline confirmation includes the received reference");
  }
}

const recoveryError = harness({ telemetryFails: true, resetFails: true, transport: () => ({ ok: false, status: 503, json: async () => ({}) }) });
assert.equal(await recoveryError.controller.submit(), false);
assert.equal(recoveryError.button.disabled, false);
assert.equal(recoveryError.controller.pending, false);
assert.equal(recoveryError.notes.at(-1).state, "error");

for (const config of [{ valid: false }, { token: "" }, { connection: { available: false, initialize: async () => false } }]) {
  const blocked = harness(config);
  assert.equal(await blocked.controller.submit(), false);
  assert.equal(blocked.requests.length, 0);
  assert.equal(blocked.controller.pending, false);
  assert.equal(blocked.form.getAttribute("aria-busy"), null);
}

// Two forms have independent guards and distinct idempotency IDs.
const parallel = harness(); const second = parallel.make();
const one = parallel.controller.submit(); const two = second.controller.submit();
assert.notEqual(one, two); assert.equal(await one, true); assert.equal(await two, true);
assert.equal(parallel.requests.length, 2);
assert.notEqual(parallel.requests[0].body.submissionId, parallel.requests[1].body.submissionId);

// Verification callbacks may update tokens but cannot overwrite pending or
// server-confirmed status, including when storage prevents a redirect.
const pendingBody = deferred();
const verified = harness({ storageAvailable: false, transport: () => ({ ok: true, status: 201, json: () => pendingBody.promise }) });
await verified.setup(verified.form, "synthetic-public-key");
verified.callbacks.callback("synthetic-issued-token");
const verifySend = verified.controller.submit(); await flush();
const pendingNoteCount = verified.notes.length;
verified.callbacks["expired-callback"](); verified.callbacks["error-callback"]();
assert.equal(verified.notes.length, pendingNoteCount);
assert.equal(verified.states.get(verified.form).token, "");
pendingBody.resolve({ ok: true, leadId: verified.requests[0].body.submissionId });
assert.equal(await verifySend, true);
const confirmedNote = verified.notes.at(-1);
verified.callbacks["expired-callback"](); verified.callbacks["error-callback"](); verified.callbacks.callback("later-synthetic-token");
assert.equal(verified.notes.at(-1), confirmedNote);

// Existing dictionaries must provide useful failure and retry feedback in all
// five editions; the transport never clears the customer's typed inputs.
for (const locale of ["fr", "es", "pt", "ru", "zh-cn"]) {
  const html = await readFile(new URL(`../${locale}/contact.html`, import.meta.url), "utf8");
  const ui = JSON.parse(html.match(/<script[^>]*id="locale-ui"[^>]*>([\s\S]*?)<\/script>/)[1]);
  const localized = harness({ ui, transport: () => ({ ok: false, status: 503, json: async () => ({}) }) });
  assert.equal(await localized.controller.submit(), false);
  assert.equal(localized.notes.at(-1).message, ui.submit_error);
  assert.equal(localized.notes[0].message, ui.sending);
}

console.log("Submission recovery passed: complete-response deadlines, late bodies, concurrent sends, explicit retry IDs, confirmation, fallback, verification status and five-language feedback.");
