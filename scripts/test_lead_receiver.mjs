import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { randomUUID, timingSafeEqual, webcrypto } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

// Run the actual Worker with an in-memory D1 boundary. No request is sent to
// Cloudflare, the production database, or a real buyer.
const source = await readFile(new URL("../workers/lead-receiver/src/index.ts", import.meta.url), "utf8");
const javascript = stripTypeScriptTypes(source);
const { default: worker } = await import(`data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`);
const cryptoDescriptor = Object.getOwnPropertyDescriptor(globalThis, "crypto");
const originalLog = console.log;
const originalError = console.error;
const originalWarn = console.warn;
const originalFetch = globalThis.fetch;
globalThis.fetch = async () => assert.fail("Receiver regression must not access the network");
const workerLogs = [];
Object.defineProperty(globalThis, "crypto", {
  configurable: true,
  value: {
    subtle: {
      digest: (...args) => webcrypto.subtle.digest(...args),
      timingSafeEqual: (left, right) => timingSafeEqual(Buffer.from(left), Buffer.from(right)),
    },
  },
});
console.log = (...args) => workerLogs.push(args.join(" "));
console.error = (...args) => workerLogs.push(args.join(" "));
console.warn = (...args) => workerLogs.push(args.join(" "));

const webhookSecret = "local-test-secret-not-a-production-credential";
const event = (message) => ({
  event: "lead.created",
  source: "glorystarwears.com",
  lead: {
    leadId: "d5163dbe-7f62-4abf-9a31-2e7be64f4c35",
    receivedAt: "2026-10-29T12:00:00.000Z",
    name: "Synthetic Local Test",
    email: "test@example.com",
    product: "Custom teamwear program",
    message,
    sourcePage: "/contact.html",
    campaign: {},
  },
});

const migrations = await Promise.all(["0001_create_leads", "0002_inquiry_notifications"].map((name) =>
  readFile(new URL(`../workers/lead-receiver/migrations/${name}.sql`, import.meta.url), "utf8")));

function environment({ rateCount = 0, failWrite = false, send, legacyLead } = {}) {
  const db = new DatabaseSync(":memory:");
  const emails = [];
  let databaseCalls = 0;
  db.exec(migrations[0]);
  if (legacyLead) {
    db.prepare(`INSERT INTO leads (lead_id, received_at, retention_until, name, email, product, message)
      VALUES (?, ?, datetime(?, '+365 days'), ?, ?, ?, ?)`).run(legacyLead.leadId, legacyLead.receivedAt,
      legacyLead.receivedAt, legacyLead.name, legacyLead.email, legacyLead.product, legacyLead.message);
  }
  db.exec(migrations[1]);
  if (rateCount) {
    db.prepare("INSERT INTO lead_rate_limits VALUES (?, ?, ?)").run(
      Buffer.from(testEmailHash).toString("hex"), Math.floor(Date.now() / 900_000), rateCount);
  }
  return {
    db,
    emails,
    get stored() { return db.prepare("SELECT * FROM leads").all(); },
    get databaseCalls() { return databaseCalls; },
    LEAD_WEBHOOK_SECRET: webhookSecret,
    LEAD_NOTIFICATION_FROM: "synthetic-sender@example.test",
    LEAD_NOTIFICATION_EMAIL: {
      async send(message) {
        emails.push(message);
        return send ? send(message) : { messageId: "synthetic-receipt" };
      },
    },
    DB: {
      prepare(sql) {
        databaseCalls += 1;
        let bindings = [];
        const statement = db.prepare(sql);
        return {
          bind(...values) { bindings = values; return this; },
          run() {
            if (failWrite && sql.startsWith("INSERT OR IGNORE INTO leads")) throw new Error("Synthetic database failure");
            return { success: true, meta: { changes: statement.run(...bindings).changes } };
          },
          first() { return statement.get(...bindings) || null; },
          all() { return { results: statement.all(...bindings) }; },
          select: sql.startsWith("SELECT"),
        };
      },
      async batch(statements) {
        db.exec("BEGIN");
        try {
          const results = statements.map((statement) => statement.select ? statement.all() : statement.run());
          db.exec("COMMIT");
          return results;
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      },
    },
  };
}

const testEmailHash = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode("test@example.com"));
const notify = (env) => worker.scheduled({ cron: "*/5 * * * *" }, env);

function request(body, headers = {}) {
  return new Request("https://receiver.example/leads", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${webhookSecret}`, ...headers },
    body: typeof body === "string" || body instanceof Uint8Array || body instanceof ReadableStream ? body : JSON.stringify(body),
    duplex: "half",
  });
}

async function rejected(body, status, error, headers = {}) {
  const env = environment();
  const response = await worker.fetch(request(body, headers), env);
  assert.equal(response.status, status);
  assert.equal((await response.json()).error, error);
  assert.equal(env.databaseCalls, 0, "Rejected requests must not reach the database");
}

try {
  const migratedEnv = environment();
  migratedEnv.SITE_LEAD_WEBHOOK_SECRET = "local-migrated-site-secret";
  const migratedResponse = await worker.fetch(request(event("Migrated gateway test"), {
    Authorization: `Bearer ${migratedEnv.SITE_LEAD_WEBHOOK_SECRET}`,
  }), migratedEnv);
  assert.equal(migratedResponse.status, 201, "The migrated gateway's separate credential can persist leads");
  assert.equal((await worker.fetch(request(event("Migrated gateway test")), migratedEnv)).status, 200);
  assert.equal((await worker.fetch(request(event("Changed content under the same ID")), migratedEnv)).status, 409);
  assert.equal((await worker.fetch(request(event("Invalid credential"), { Authorization: "Bearer invalid" }), migratedEnv)).status, 401);

  const referenceLink = "https://files.example/authorized-reference";
  const projectTail = "PROJECT-END: deliver the blue uniforms separately.";
  const composed = [
    "Buyer Type: Not provided",
    `Reference File Link: ${referenceLink}`,
    "Reference Files Selected: roster.csv, logo.pdf",
    "Context ".repeat(200),
    "Project Details:",
    "Uniform specification. ".repeat(130),
    projectTail,
  ].join("\n");
  assert.ok(composed.length > 4000 && composed.length < 12000);
  const longEnv = environment();
  const longResponse = await worker.fetch(request(event(composed)), longEnv);
  assert.equal(longResponse.status, 201);
  assert.equal(longEnv.stored[0].message, composed, "Persist the whole composed message, including its project tail");
  assert.ok(longEnv.stored[0].message.includes(referenceLink));
  assert.ok(longEnv.stored[0].message.endsWith(projectTail));

  // This valid message fits the API's string bound but exceeds the former
  // 32 KiB request limit once serialized as UTF-8.
  const unicodeMessage = "球队服装需求".repeat(1900) + "\n项目结束：保留此说明。";
  assert.ok(unicodeMessage.length < 12000);
  const unicodeBody = JSON.stringify(event(unicodeMessage));
  assert.ok(Buffer.byteLength(unicodeBody) > 32768);
  const unicodeEnv = environment();
  const unicodeResponse = await worker.fetch(request(unicodeBody, { "Content-Length": String(Buffer.byteLength(unicodeBody)) }), unicodeEnv);
  assert.equal(unicodeResponse.status, 201);
  assert.equal(unicodeEnv.stored[0].message, unicodeMessage);

  const boundedEnv = environment();
  const boundedResponse = await worker.fetch(request(event("x".repeat(12001))), boundedEnv);
  assert.equal(boundedResponse.status, 201);
  assert.equal(boundedEnv.stored[0].message.length, 12000, "Match the public API's message bound");

  await rejected("{}", 413, "request_too_large", { "Content-Length": String(128 * 1024 + 1) });
  const oversized = JSON.stringify(event("x".repeat(128 * 1024)));
  await rejected(oversized, 413, "request_too_large");
  await rejected(oversized, 413, "request_too_large", { "Content-Length": "2" });

  // Byte counting must also work when chunks split a multibyte character.
  const chunkBody = Buffer.from(JSON.stringify(event("颜色与尺寸确认")));
  const chunkStream = new ReadableStream({
    start(controller) {
      for (let offset = 0; offset < chunkBody.length; offset += 7) controller.enqueue(chunkBody.subarray(offset, offset + 7));
      controller.close();
    },
  });
  const chunkEnv = environment();
  assert.equal((await worker.fetch(request(chunkStream), chunkEnv)).status, 201);
  assert.equal(chunkEnv.stored[0].message, "颜色与尺寸确认");

  await rejected("{", 400, "invalid_json");
  await rejected(new Uint8Array([0xff]), 400, "invalid_json");
  await rejected(event("Hello"), 400, "invalid_request", { "Content-Type": "text/plain" });
  await rejected(event("Hello"), 401, "unauthorized", { Authorization: "Bearer wrong-secret" });
  await rejected({ ...event("Hello"), event: "another.event" }, 400, "invalid_lead");
  await rejected(event(" "), 400, "invalid_lead");
  await rejected({ ...event("Hello"), lead: { ...event("Hello").lead, email: "invalid-email" } }, 400, "invalid_lead");

  const limitedEnv = environment({ rateCount: 6 });
  const limitedResponse = await worker.fetch(request(event("Hello")), limitedEnv);
  assert.equal(limitedResponse.status, 429);
  assert.equal(limitedEnv.stored.length, 0, "Rate limiting must still prevent persistence");
  const legacyEvent = event("Before the notification release");
  const legacy = environment({ legacyLead: legacyEvent.lead });
  assert.equal((await worker.fetch(request(legacyEvent), legacy)).status, 200);
  await notify(legacy);
  assert.equal(legacy.stored[0].notification_state, null);
  assert.equal(legacy.emails.length, 0, "The migration must not notify old inquiries");
  legacy.db.prepare("UPDATE leads SET retention_until = '2000-01-01'").run();
  await worker.scheduled({ cron: "0 3 * * *" }, legacy);
  assert.equal(legacy.stored.length, 0);

  const failingDb = environment({ failWrite: true });
  assert.equal((await worker.fetch(request(event("Database failure")), failingDb)).status, 500);
  await notify(failingDb);
  assert.equal(failingDb.stored.length, 0);
  assert.equal(failingDb.emails.length, 0, "Never notify when persistence fails");

  let calls = 0;
  const outbox = environment({ send() {
    if (++calls === 1) throw Object.assign(new Error("Synthetic mail quota"), { code: "E_RATE_LIMIT_EXCEEDED" });
    return { messageId: "mail-provider-test-id" };
  } });
  const modelLead = event("Composed details with private filenames");
  Object.assign(modelLead.lead, {
    leadId: randomUUID(),
    model: "GSW-TEST-11",
    productUrl: "https://glorystarwears.com/es/products/volleyball-uniforms.html?token=omit#ignore",
    projectDetails: "Necesitamos muestras azules.",
    receivedAt: new Date().toISOString(),
  });
  const parallel = await Promise.all([worker.fetch(request(modelLead), outbox), worker.fetch(request(modelLead), outbox)]);
  assert.deepEqual(parallel.map((reply) => reply.status).sort(), [200, 201]);
  assert.equal(outbox.stored.length, 1);
  assert.equal(outbox.stored[0].notification_state, "pending");
  assert.equal(outbox.emails.length, 0, "Only the scheduled outbox sends notifications");
  assert.equal((await worker.fetch(request({ ...modelLead, lead: { ...modelLead.lead, receivedAt: new Date().toISOString() } }), outbox)).status, 200);

  await Promise.all([notify(outbox), notify(outbox)]);
  assert.equal(outbox.emails.length, 1, "Only one concurrent cron can claim a pending notification");
  assert.equal(outbox.stored[0].notification_state, "pending");
  assert.ok(outbox.stored[0].notification_due_at > Math.floor(Date.now() / 1000));
  await notify(outbox);
  assert.equal(outbox.emails.length, 1, "The outbox observes retry backoff");
  outbox.db.prepare("UPDATE leads SET notification_due_at = 0").run();
  await notify(outbox);
  await notify(outbox);
  assert.equal(outbox.emails.length, 2, "A confirmed send cannot be repeated");
  assert.equal(outbox.stored[0].notification_state, "sent");
  assert.equal(outbox.stored[0].notification_message_id, "mail-provider-test-id");
  const salesEmail = outbox.emails[1];
  assert.equal(salesEmail.to, "kevin@glorystarwears.com");
  for (const value of ["GloryStarWear", modelLead.lead.leadId, modelLead.lead.product, modelLead.lead.model,
    "https://glorystarwears.com/es/products/volleyball-uniforms.html", modelLead.lead.projectDetails]) {
    assert.ok(salesEmail.text.includes(value), value);
  }
  assert.ok(!salesEmail.text.includes("private filenames") && !salesEmail.text.includes("token=omit"));

  const ambiguous = environment({ send() { throw new Error("Unknown remote outcome"); } });
  assert.equal((await worker.fetch(request(modelLead), ambiguous)).status, 201);
  await notify(ambiguous);
  await notify(ambiguous);
  assert.equal(ambiguous.stored[0].notification_state, "review");
  assert.equal(ambiguous.emails.length, 1, "Uncertain acceptance requires reconciliation before resending");
  ambiguous.db.prepare("UPDATE leads SET notification_state = 'sending', notification_due_at = 0").run();
  await notify(ambiguous);
  assert.equal(ambiguous.stored[0].notification_error, "send_interrupted");

  const unconfigured = environment();
  delete unconfigured.LEAD_NOTIFICATION_FROM;
  assert.equal((await worker.fetch(request(modelLead), unconfigured)).status, 201);
  await notify(unconfigured);
  assert.equal(unconfigured.stored[0].notification_state, "pending");
  assert.equal(unconfigured.emails.length, 0);

  assert.ok(workerLogs.every((line) => !line.includes(referenceLink) && !line.includes(projectTail) && !line.includes("test@example.com")));
} finally {
  if (cryptoDescriptor) Object.defineProperty(globalThis, "crypto", cryptoDescriptor);
  else delete globalThis.crypto;
  console.log = originalLog;
  console.error = originalError;
  console.warn = originalWarn;
  globalThis.fetch = originalFetch;
}

console.log("Lead receiver D1 migrations, persistence, validation, duplicate and notification recovery checks passed.");
