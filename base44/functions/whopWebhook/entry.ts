import { secrets } from "base44:runtime";

// Whop webhook receiver — signature verification only (fail-closed).
//
// Whop uses the Svix v1 webhook format:
//   webhook-id:        msg_...
//   webhook-timestamp: <unix seconds>
//   webhook-signature: v1,<base64 HMAC-SHA256>
// The signature is HMAC-SHA256 over `${webhook-id}.${webhook-timestamp}.${rawBody}`,
// keyed by the WHOP_WEBHOOK_SECRET. Per the Svix standard the secret is
// base64-decoded after stripping its `ws_` prefix.
//
// STATUS (Item 4): pre-production. This function verifies signatures and acks
// valid events but performs NO entitlement state mutation yet. It must be
// validated against a real signed Whop event before being considered
// production-verified. The restrictive entitlement RLS is intentionally OFF.

// --- base64 helpers (web-standard atob/btoa) ---
function b64ToBytes(str) {
  const bin = atob(str);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesToB64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

// Constant-time string compare to avoid timing side-channels on the signature.
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const stripWsPrefix = (s) => (s.startsWith("ws_") ? s.slice(3) : s);

export default async function (req) {
  // Fail-closed: no state is ever mutated when verification cannot succeed.
  try {
    const secret = secrets.get("WHOP_WEBHOOK_SECRET");
    if (!secret) {
      console.log("[whopWebhook] rejected: secret_not_configured");
      return Response.json({ ok: false, error: "webhook_not_configured" }, { status: 401 });
    }

    const sigHeader = req.headers.get("webhook-signature") || "";
    const msgId = req.headers.get("webhook-id") || "";
    const tsHeader = req.headers.get("webhook-timestamp") || "";
    if (!sigHeader || !msgId || !tsHeader) {
      console.log("[whopWebhook] rejected: missing_signature_headers");
      return Response.json({ ok: false, error: "missing_signature_headers" }, { status: 401 });
    }

    // Replay protection: reject timestamps outside a 5-minute tolerance.
    const nowSec = Math.floor(Date.now() / 1000);
    const tsNum = Number(tsHeader);
    if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > 300) {
      console.log("[whopWebhook] rejected: timestamp_out_of_tolerance");
      return Response.json({ ok: false, error: "timestamp_out_of_tolerance" }, { status: 401 });
    }

    // Raw body must be used verbatim — parsing first changes bytes and breaks the signature.
    const rawBody = await req.text();

    let keyBytes;
    try {
      keyBytes = b64ToBytes(stripWsPrefix(secret.trim()));
    } catch {
      console.log("[whopWebhook] rejected: secret_not_base64");
      return Response.json({ ok: false, error: "webhook_not_configured" }, { status: 401 });
    }

    const signedContent = new TextEncoder().encode(`${msgId}.${tsHeader}.${rawBody}`);
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      keyBytes,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sigBuf = new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, signedContent));
    const expected = bytesToB64(sigBuf);

    let verified = false;
    for (const pair of sigHeader.split(" ")) {
      const sep = pair.indexOf(",");
      if (sep < 0) continue;
      const version = pair.slice(0, sep);
      const candidate = pair.slice(sep + 1);
      if (version === "v1" && safeEqual(expected, candidate)) {
        verified = true;
        break;
      }
    }
    if (!verified) {
      console.log("[whopWebhook] rejected: signature_mismatch");
      return Response.json({ ok: false, error: "signature_mismatch" }, { status: 401 });
    }

    // Signature verified. Acknowledge only — no entitlement state mutation yet.
    let eventType = "unknown";
    try {
      const parsed = JSON.parse(rawBody);
      if (parsed && typeof parsed.type === "string") eventType = parsed.type;
    } catch {
      // Non-JSON body; still verified, ack only.
    }
    console.log("[whopWebhook] verified", { eventId: msgId, eventType });
    return Response.json({ ok: true, received: true, eventId: msgId, eventType }, { status: 200 });
  } catch (error) {
    // Unexpected internal error: fail closed, no state mutation. 500 signals a
    // transient issue so Whop may retry; no data is touched either way.
    console.log("[whopWebhook] error", { message: String((error && error.message) || error) });
    return Response.json({ ok: false, error: "internal" }, { status: 500 });
  }
}