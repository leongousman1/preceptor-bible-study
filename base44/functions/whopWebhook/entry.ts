import { secrets } from "base44:runtime";

// Whop webhook receiver — signature verification only (fail-closed).
//
// This is a faithful replication of Whop's verification path
// (@whop/sdk unwrapWebhook → standardwebhooks Webhook.verify) using the
// platform's Web Crypto, rather than the npm SDK: the npm import deployed but
// threw at runtime in the Base44 Deno sandbox (transitive deps fast-sha256 /
// @stablelib/base64), returning 401 for correctly-signed events. Web Crypto is
// proven in this runtime.
//
// ROOT CAUSE of the prior 401 signature_mismatch: the old verifier base64-DECODED
// the secret after stripping `ws_`. Whop's backend HMACs with the LITERAL UTF-8
// bytes of the WHOLE secret (prefix `ws_` included) — @whop/sdk's `hmacKey`
// base64-encodes those bytes so standardwebhooks' base64-decode yields exactly
// them. Net transformation: HMAC key = TextEncoder().encode(secret). Do NOT strip
// or base64-decode the secret here.
//
// Algorithm (standardwebhooks/dist/index.js):
//   toSign   = utf8(`${webhook-id}.${webhook-timestamp}.${rawBody}`)
//   expected = base64( HMAC-SHA256(key, toSign) )
//   verify each space-separated `v1,<sig>` in webhook-signature via timing-safe equal
//   reject if timestamp outside ±300s
//
// STATUS (Item 4): pre-production. Verifies + acks; NO entitlement state mutation.
// Restrictive entitlement RLS is OFF.

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export default async function (req) {
  // Fail-closed: no state is ever mutated when verification cannot succeed.
  try {
    const secret = secrets.get("WHOP_WEBHOOK_SECRET");
    if (!secret) {
      console.log("[whopWebhook] rejected: secret_not_configured");
      return Response.json({ ok: false, error: "webhook_not_configured" }, { status: 401 });
    }

    // 1) Read the raw body exactly once, verbatim. Parsing/re-serializing first
    //    changes the bytes and the signature check fails.
    const payload = await req.text();

    // 2) Preserve incoming headers exactly (normalized to lowercase).
    const headers = {};
    for (const [k, v] of req.headers.entries()) headers[k.toLowerCase()] = v;
    const msgId = headers["webhook-id"] || "";
    const msgSignature = headers["webhook-signature"] || "";
    const msgTimestamp = headers["webhook-timestamp"] || "";

    // Safe diagnostics only — never the secret, full signature, or raw body content.
    console.log("[whopWebhook] recv", {
      hasId: !!msgId,
      hasTs: !!msgTimestamp,
      hasSig: !!msgSignature,
      headerNames: [...req.headers.keys()],
      contentType: headers["content-type"] || "",
      bodyLen: payload.length,
      bodySha256: await sha256Hex(payload),
      secretConfigured: true,
      secretPrefix: secret.startsWith("ws_") ? "ws_" : "other",
    });

    if (!msgSignature || !msgId || !msgTimestamp) {
      console.log("[whopWebhook] rejected: missing_required_headers");
      return Response.json({ ok: false, error: "signature_mismatch" }, { status: 401 });
    }

    // Timestamp tolerance (standardwebhooks: ±5 minutes).
    const now = Math.floor(Date.now() / 1000);
    const timestamp = parseInt(msgTimestamp, 10);
    if (Number.isNaN(timestamp) || now - timestamp > 300 || timestamp > now + 300) {
      console.log("[whopWebhook] rejected: timestamp_out_of_tolerance");
      return Response.json({ ok: false, error: "signature_mismatch" }, { status: 401 });
    }

    // 3 & 4) HMAC key = literal UTF-8 bytes of the whole secret (Whop's hmacKey).
    const key = new TextEncoder().encode(secret);
    const toSign = new TextEncoder().encode(`${msgId}.${timestamp}.${payload}`);
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      key,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sigBuf = new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, toSign));
    let bin = "";
    for (let i = 0; i < sigBuf.length; i++) bin += String.fromCharCode(sigBuf[i]);
    const expected = btoa(bin);

    // Compare against each `v1,<sig>` in the space-separated signature header.
    const enc = new TextEncoder();
    const expectedEnc = enc.encode(expected);
    let verified = false;
    for (const versioned of msgSignature.split(" ")) {
      const sep = versioned.indexOf(",");
      if (sep < 0) continue;
      const version = versioned.slice(0, sep);
      const candidate = versioned.slice(sep + 1);
      if (version !== "v1") continue;
      if (timingSafeEqual(enc.encode(candidate), expectedEnc)) {
        verified = true;
        break;
      }
    }
    if (!verified) {
      console.log("[whopWebhook] rejected: no_matching_signature");
      return Response.json({ ok: false, error: "signature_mismatch" }, { status: 401 });
    }

    // Verified. Acknowledge only — NO entitlement state mutation yet.
    let eventType = "unknown";
    let eventId = msgId;
    try {
      const parsed = JSON.parse(payload);
      if (parsed && typeof parsed.type === "string") eventType = parsed.type;
      if (parsed && typeof parsed.id === "string") eventId = parsed.id;
    } catch {
      // Non-JSON body; still verified, ack only.
    }
    console.log("[whopWebhook] verified", { eventId, eventType });
    return Response.json({ ok: true, received: true, eventId, eventType }, { status: 200 });
  } catch (error) {
    // Unexpected internal error: fail closed, no state mutation.
    console.log("[whopWebhook] error", { message: String((error && error.message) || error) });
    return Response.json({ ok: false, error: "internal" }, { status: 500 });
  }
}