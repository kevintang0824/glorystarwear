import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../script.js", import.meta.url), "utf8");
const helpers = source.slice(source.indexOf("const validLeadId ="), source.indexOf("// Record the first landing once"));
const renderer = source.slice(source.indexOf("const renderLeadReceipt ="), source.indexOf("const mainContent ="));
const id = "d5163dbe-7f62-4afa-b90a-1d167c494123";
const key = "receipt";
const lifetime = 15 * 60 * 1000;
const start = 1804800000000;

function receiptSession({ blocked = false, path = "/contact.html", values = new Map(), now = start } = {}) {
  const clock = { now: () => now };
  const storage = Object.fromEntries(["getItem", "setItem", "removeItem"].map((method) => [method, (name, value) => {
    if (blocked) throw Error("Storage unavailable");
    if (method === "getItem") return values.get(name) ?? null;
    if (method === "setItem") values.set(name, value);
    else values.delete(name);
  }]));
  const context = vm.createContext({ sessionStorage: storage, Date: clock, window: { location: { pathname: path } }, leadReceiptStorageKey: key, leadReceiptLifetimeMilliseconds: lifetime });
  vm.runInContext(`${helpers}\nglobalThis.api = { storeLeadReceipt, readLeadReceipt, isConfirmedLeadResponse };`, context);
  return { ...context.api, values, advance: (milliseconds) => { now += milliseconds; } };
}

const session = receiptSession();
assert.equal(session.storeLeadReceipt({ leadId: id, pendingFileCount: 2, email: "not-stored@example.test", files: ["private.pdf"] }), true);
assert.deepEqual(Object.keys(JSON.parse(session.values.get(key))).sort(), ["confirmedAt", "leadId", "pendingFileCount", "sourcePath", "version"]);
const original = session.values.get(key);
for (const path of ["/thank-you.html", "/fr/thank-you.html", "/zh-cn/thank-you.html"]) {
  const page = receiptSession({ path, values: session.values });
  assert.equal(page.readLeadReceipt().leadId, id, "Refresh and language changes preserve the confirmation");
  assert.equal(page.readLeadReceipt().pendingFileCount, 2);
  assert.equal(session.values.get(key), original, "Viewing a receipt must not extend its lifetime");
}
session.advance(lifetime + 1);
assert.equal(session.readLeadReceipt(), null);
assert.equal(session.values.has(key), false);

const valid = { version: 2, confirmedAt: start, sourcePath: "/fr/contact.html", leadId: id, pendingFileCount: 1 };
for (const value of ["{", "null", JSON.stringify({ ...valid, confirmedAt: start + 1 }), JSON.stringify({ ...valid, confirmedAt: "now" }), JSON.stringify({ ...valid, version: 3 }), JSON.stringify({ ...valid, leadId: "<script>" }), JSON.stringify({ ...valid, leadId: null })]) {
  const page = receiptSession({ values: new Map([[key, value]]) });
  assert.equal(page.readLeadReceipt(), null);
  assert.equal(page.values.has(key), false);
}
const legacy = receiptSession({ values: new Map([[key, JSON.stringify({ version: 1, confirmedAt: start, sourcePath: "/contact.html" })]]) });
assert.equal(legacy.readLeadReceipt().leadId, "", "An open pre-deployment form can still show its recent confirmation");
const untrusted = receiptSession({ values: new Map([[key, JSON.stringify({ ...valid, sourcePath: "https://example.test/private?email=buyer", pendingFileCount: 500, email: "buyer" })]]) });
assert.equal(untrusted.readLeadReceipt().sourcePath, "");
assert.equal(untrusted.readLeadReceipt().pendingFileCount, 0);
assert.equal(untrusted.readLeadReceipt().email, undefined);
assert.equal(receiptSession({ blocked: true }).storeLeadReceipt({ leadId: id }), false);
assert.equal(receiptSession({ blocked: true }).readLeadReceipt(), null);
assert.equal(receiptSession().storeLeadReceipt({ leadId: "invalid" }), false);
for (const count of [-1, 6, 0.5, "2", null]) {
  const page = receiptSession();
  page.storeLeadReceipt({ leadId: id, pendingFileCount: count });
  assert.equal(page.readLeadReceipt().pendingFileCount, 0);
}
assert.equal(session.isConfirmedLeadResponse({ ok: true, status: 201 }, { ok: true, leadId: id }), true);
for (const [response, result] of [[{ ok: true, status: 202 }, { ok: true }], [{ ok: true }, { ok: true, leadId: "invalid" }], [{ ok: false }, { ok: true, leadId: id }], [{ ok: true }, null], [null, { ok: true, leadId: id }]]) {
  assert.equal(session.isConfirmedLeadResponse(response, result), false, "Unconfirmed responses must not become receipts or lead conversions");
}

const table = (await readFile(new URL("./locales/ui.tsv", import.meta.url), "utf8")).trim().split("\n").map((line) => line.split("|"));
for (const [index, locale] of ["en", "fr", "es", "pt", "ru", "zh-cn"].entries()) {
  const translations = Object.fromEntries(table.map(([name, ...values]) => [name, values[index - 1]]));
  const page = await readFile(new URL(`../${index ? `${locale}/` : ""}thank-you.html`, import.meta.url), "utf8");
  assert.match(page, /<meta name="robots" content="noindex, follow"/);
  for (const name of ["files", "reference", "confirmed"]) assert.match(page, new RegExp(`data-thank-you-${name} hidden`));
  if (index) for (const [name, value] of Object.entries(translations).filter(([name]) => name.startsWith("receipt_"))) assert.ok(value, `${locale}: ${name}`);
  for (const receipt of [null, { ...valid, pendingFileCount: 2 }, { ...valid, pendingFileCount: 0 }, { version: 1, leadId: "", sourcePath: "/contact.html", pendingFileCount: 0 }]) {
    const nodes = new Map();
    const node = (selector) => {
      if (!nodes.has(selector)) nodes.set(selector, { textContent: "", hidden: true, attributes: {}, setAttribute(name, value) { this.attributes[name] = value; }, querySelector: () => node("primary-label"), classList: { add() {}, remove() {} } });
      return nodes.get(selector);
    };
    node("[data-thank-you-unconfirmed]").hidden = false;
    const events = [];
    const document = { title: "Inquiry Status", querySelector: node };
    const localeText = (name, fallback) => translations[name] || fallback;
    const context = vm.createContext({ document, localeText, whatsappNumber: "8618020755949", salesEmail: "kevin@glorystarwears.com", isThankYouPage: true, readLeadReceipt: () => receipt, trackEvent: (name) => events.push(name) });
    vm.runInContext(renderer, context);
    if (!receipt) {
      assert.equal(document.title, "Inquiry Status");
      assert.equal(node("[data-thank-you-confirmed]").hidden, true);
      assert.deepEqual(events, []);
      continue;
    }
    assert.equal(document.title, `${localeText("receipt_title", "Inquiry Received")} | GloryStarWear`);
    assert.equal(node("[data-thank-you-heading]").textContent, localeText("receipt_heading", "Thank You — Your Inquiry Was Received"));
    assert.equal(node("[data-thank-you-reference-value]").textContent, receipt.leadId);
    assert.equal(node("[data-thank-you-reference]").hidden, !receipt.leadId);
    assert.equal(node("[data-thank-you-files]").hidden, !receipt.pendingFileCount);
    assert.equal(node("[data-thank-you-confirmed]").hidden, false);
    assert.equal(node("[data-thank-you-unconfirmed]").hidden, true);
    if (receipt.leadId) {
      assert.ok(new URL(node("[data-thank-you-primary]").href).searchParams.get("text").endsWith(id));
      assert.ok(new URL(node("[data-thank-you-email]").href).searchParams.get("subject").endsWith(id));
    }
    assert.deepEqual(events, ["thank_you_view"], "Viewing a receipt never creates a lead conversion");
  }
}
console.log("Lead receipt: server confirmation, refresh, expiry, privacy, storage fallback, and six-language rendering passed.");
