import leadHandler from "../../api/lead.js";

const MAX_REQUEST_BYTES = 128 * 1024;
const securityHeaders = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000",
};

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) return {};
  const chunks = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_REQUEST_BYTES) {
        await reader.cancel();
        throw new RangeError("request_too_large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const data = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) {
    data.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(data));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new SyntaxError("invalid_json");
  }
  return parsed;
}

export async function handleLead(request, env) {
  const headers = new Headers(securityHeaders);
  let status = 200;
  let responseBody = null;
  const response = {
    setHeader(name, value) { headers.set(name, value); return this; },
    status(value) { status = value; return this; },
    json(value) { headers.set("Content-Type", "application/json; charset=utf-8"); responseBody = JSON.stringify(value); return this; },
    end() { return this; },
  };

  let body = {};
  if (request.method === "POST") {
    if (Number(request.headers.get("Content-Length")) > MAX_REQUEST_BYTES) {
      return Response.json({ ok: false, error: "request_too_large" }, { status: 413, headers });
    }
    if (request.headers.get("Content-Type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
      return Response.json({ ok: false, error: "invalid_request" }, { status: 415, headers });
    }
    try {
      body = await readBody(request);
    } catch (error) {
      return Response.json({ ok: false, error: error instanceof RangeError ? "request_too_large" : "invalid_json" }, {
        status: error instanceof RangeError ? 413 : 400, headers,
      });
    }
  }

  await leadHandler({
    method: request.method,
    body,
    headers: {
      origin: request.headers.get("Origin") || "",
      // Cloudflare sets this header; do not trust a client's forwarded IP.
      "x-forwarded-for": request.headers.get("CF-Connecting-IP") || "",
    },
  }, response, env);
  return new Response(responseBody, { status, headers });
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/api/lead") {
      try {
        return await handleLead(request, env);
      } catch {
        return Response.json({ ok: false, error: "lead_service_unavailable" }, { status: 502, headers: securityHeaders });
      }
    }
    if (path.startsWith("/api/")) {
      return Response.json({ ok: false, error: "not_found" }, { status: 404, headers: securityHeaders });
    }
    return env.ASSETS.fetch(request);
  },
};
