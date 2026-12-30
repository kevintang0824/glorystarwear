import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../script.js", import.meta.url), "utf8");
const controllerSource = source.slice(source.indexOf("const createSecureSubmissionController ="), source.indexOf("quoteForms.forEach((form, formIndex)"));
const loaderSource = source.slice(source.indexOf("const loadTurnstile ="), source.indexOf("const setupTurnstile ="));

function connection(fetchStatus, setup = async () => {}) {
  const buttons = [];
  const notes = [];
  const events = [];
  const form = { values: { name: "Unsent buyer", message: "Keep this draft" } };
  const submit = { hidden: true, insertAdjacentElement: (_, button) => buttons.push(button) };
  const context = vm.createContext({
    document: { createElement: () => ({ dataset: {}, handlers: {}, addEventListener(name, handler) { this.handlers[name] = handler; } }) },
    window: { location: { pathname: "/contact.html" } },
    localeText: (_, fallback) => fallback,
    setFormNote: (_, message, state) => notes.push({ message, state }),
    trackEvent: (name, payload) => events.push({ name, payload }),
    fetchJsonWithTimeout: async (...args) => {
      const response = await fetchStatus(...args);
      return { response, result: await response.json?.() };
    }, setupTurnstile: setup,
  });
  vm.runInContext(`${controllerSource}\nglobalThis.create = createSecureSubmissionController;`, context);
  return { controller: context.create(form, "/api/lead", submit), form, submit, buttons, notes, events };
}

const configured = () => ({ ok: true, json: async () => ({ configured: true, turnstileSiteKey: "public-test-key" }) });
let calls = 0;
let rejectFirst;
const retry = connection(async () => {
  calls += 1;
  if (calls === 1) return new Promise((_, reject) => { rejectFirst = reject; });
  return configured();
});
const first = retry.controller.initialize();
const simultaneous = retry.controller.initialize();
assert.equal(first, simultaneous, "Visibility and focus must share a pending connection");
assert.equal(calls, 1);
rejectFirst(new Error("Temporary network failure"));
assert.equal(await first, false);
assert.equal(retry.submit.hidden, true);
assert.equal(retry.buttons[0].hidden, false, "A failed connection exposes a retry action");
assert.equal(retry.buttons[0].disabled, false);
assert.equal(retry.events[0].payload.connection_stage, "availability");
retry.buttons[0].handlers.click();
assert.equal(await retry.controller.initialize(), true);
assert.equal(calls, 2);
assert.equal(retry.controller.available, true);
assert.equal(retry.submit.hidden, false);
assert.equal(retry.buttons[0].hidden, true);
assert.deepEqual(retry.form.values, { name: "Unsent buyer", message: "Keep this draft" });
await retry.controller.initialize();
assert.equal(calls, 2, "An initialized form must not render another widget");

for (const status of [
  { ok: false },
  { ok: true, json: async () => ({ configured: false }) },
  { ok: true, json: async () => ({ configured: true }) },
  { ok: true, json: async () => { throw Error("Invalid JSON"); } },
]) {
  const failed = connection(async () => status);
  assert.equal(await failed.controller.initialize(), false);
  assert.equal(failed.submit.hidden, true);
  assert.equal(failed.buttons[0].hidden, false);
  assert.equal(failed.notes.at(-1).state, "error");
}

let widgetAttempts = 0;
const verification = connection(async () => configured(), async () => {
  if (++widgetAttempts === 1) throw Error("Script blocked temporarily");
});
assert.equal(await verification.controller.initialize(), false);
assert.equal(verification.events[0].payload.connection_stage, "verification");
assert.equal(await verification.controller.initialize(), true);
assert.equal(widgetAttempts, 2);

function loader() {
  const scripts = [];
  const timers = new Map();
  let nextTimer = 0;
  const window = {
    setTimeout(fn) { timers.set(++nextTimer, fn); return nextTimer; },
    clearTimeout(id) { timers.delete(id); },
  };
  const context = vm.createContext({
    window,
    document: {
      createElement: () => ({ handlers: {}, addEventListener(event, fn) { this.handlers[event] = fn; }, remove() { this.removed = true; } }),
      head: { append: (script) => scripts.push(script) },
    },
  });
  vm.runInContext(`let turnstileScriptPromise = null; let turnstileLoadSequence = 0; ${loaderSource}\nglobalThis.load = loadTurnstile;`, context);
  return { load: context.load, scripts, timers, window };
}

for (const failure of ["network", "timeout"]) {
  const test = loader();
  const failed = test.load();
  assert.equal(test.load(), failed, "Concurrent forms share one verification script");
  const oldCallback = new URL(test.scripts[0].src).searchParams.get("onload");
  if (failure === "network") test.scripts[0].handlers.error();
  else [...test.timers.values()][0]();
  await assert.rejects(failed, /turnstile_(load_failed|timeout)/);
  assert.equal(test.scripts[0].removed, true);
  assert.equal(test.window[oldCallback], undefined);
  assert.equal(test.timers.size, 0);
  const recovered = test.load();
  const callback = new URL(test.scripts[1].src).searchParams.get("onload");
  assert.notEqual(callback, oldCallback, "Late callbacks must not resolve a later attempt");
  test.window.turnstile = { render() {} };
  test.window[callback]();
  assert.equal(await recovered, test.window.turnstile);
  assert.equal(test.timers.size, 0);
}

console.log("Secure connection recovery passed: network/status/script failures, timeout cleanup, concurrent initialization, and explicit retry.");
