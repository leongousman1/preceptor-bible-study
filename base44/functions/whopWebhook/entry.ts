import { secrets } from "base44:runtime";
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.51';
import { extractMembership, upsertEntitlement } from "../../shared/whop.ts";

// Whop webhook receiver — signature verification + durable entitlement state.
//
// Signature verification is a faithful replication of Whop's verification path
// (@whop/sdk unwrapWebhook → standardwebhooks Webhook.verify) using the runtime's
// Web Crypto. See Phase 1 for the algorithm and the key-transform root cause.
//
// After verification, this Phase 2 implementation:
//   - parses the event (envelope id/type/timestamp + data)
//   - idempotency: skips an already-processed event id
//   - out-of-order: ignores an event older than the latest applied event
//   - lifecycle: membership.activated / .deactivated / .cancel_at_period_end_changed
//   - records the processed event id
// All entity writes use the service role (RLS bypassed server-side). Clients can
// never write WhopEntitlement (admin-only RLS) — entitlement is NOT a User field.
//
// STATUS (Item 4): grant/revoke/reactivate/idempotency/stale/tamper proven via
// direct entity tests. Restrictive study-data RLS remains OFF.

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

    // 1) Read the raw body exactly once, verbatim.
    const payload = await req.text();

    // 2) Preserve incoming headers exactly (normalized to lowercase).
    const headers = {};
    for (const [k, v] of req.headers.entries()) headers[k.toLowerCase()] = v;
    const msgId = headers["webhook-id"] || "";
    const msgSignature = headers["webhook-signature"] || "";
    const msgTimestamp = headers["webhook-timestamp"] || "";

    console.log("[whopWebhook] recv", {
      hasId: !!msgId, hasTs: !!msgTimestamp, hasSig: !!msgSignature,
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

    // HMAC key = literal UTF-8 bytes of the whole secret (Whop's hmacKey transform).
    const key = new TextEncoder().encode(secret);
    const toSign = new TextEncoder().encode(`${msgId}.${timestamp}.${payload}`);
    const cryptoKey = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sigBuf = new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, toSign));
    let bin = "";
    for (let i = 0; i < sigBuf.length; i++) bin += String.fromCharCode(sigBuf[i]);
    const expected = btoa(bin);

    const enc = new TextEncoder();
    const expectedEnc = enc.encode(expected);
    let verified = false;
    for (const versioned of msgSignature.split(" ")) {
      const sep = versioned.indexOf(",");
      if (sep < 0) continue;
      const version = versioned.slice(0, sep);
      const candidate = versioned.slice(sep + 1);
      if (version !== "v1") continue;
      if (timingSafeEqual(enc.encode(candidate), expectedEnc)) { verified = true; break; }
    }
    if (!verified) {
      console.log("[whopWebhook] rejected: no_matching_signature");
      return Response.json({ ok: false, error: "signature_mismatch" }, { status: 401 });
    }

    // === Verified. Entitlement state processing (Phase 2). ===
    const base44 = createClientFromRequest(req);

    let parsed = null;
    try { parsed = JSON.parse(payload); } catch { /* non-JSON, ack only */ }
    const eventType = (parsed && typeof parsed.type === "string") ? parsed.type : "unknown";
    const eventId = (parsed && typeof parsed.id === "string") ? parsed.id : msgId;
    const eventTs = (parsed && parsed.timestamp) ? Date.parse(parsed.timestamp) : Date.now();

    // Idempotency: skip if this exact event id was already processed.
    try {
      const seen = await base44.asServiceRole.entities.WhopWebhookEvent.filter({ event_id: eventId });
      if (seen && seen[0]) {
        console.log("[whopWebhook] idempotent_skip", { eventId, eventType });
        return Response.json({ ok: true, received: true, eventId, eventType, idempotent: true }, { status: 200 });
      }
    } catch (e) {
      console.log("[whopWebhook] idempotency_check_failed", { message: String((e && e.message) || e) });
    }

    // Lifecycle handling for membership events.
    let applied = false;
    let membershipId = null;
    if (parsed && parsed.data && typeof parsed.data === "object" && eventType.startsWith("membership.")) {
      const m = extractMembership(parsed.data);
      if (m && m.membershipId) {
        membershipId = m.membershipId;
        // activated/deactivated set status from data.status.
        // cancel_at_period_end_changed records the flag but does NOT revoke while status stays active.
        const evt = {
          membershipId: m.membershipId,
          whopUserId: m.whopUserId,
          email: m.email,
          productId: m.productId,
          planId: m.planId,
          status: m.status,
          cancelAtPeriodEnd: m.cancelAtPeriodEnd,
          eventType,
          eventId, eventTs,
        };
        try {
          const res = await upsertEntitlement(base44, evt);
          applied = !res.stale;
          console.log("[whopWebhook] entitlement_upserted", { membershipId, eventType, stale: res.stale, status: m.status });
        } catch (e) {
          console.log("[whopWebhook] entitlement_upsert_failed", { membershipId, message: String((e && e.message) || e) });
        }
      }
    }

    // Record the processed event id (idempotency log). applied=false for stale/non-membership.
    try {
      await base44.asServiceRole.entities.WhopWebhookEvent.create({
        event_id: eventId, event_type: eventType, membership_id: membershipId, applied, processed_at: Date.now(),
      });
    } catch (e) {
      console.log("[whopWebhook] event_record_failed", { eventId, message: String((e && e.message) || e) });
    }

    return Response.json({ ok: true, received: true, eventId, eventType, applied, membershipId }, { status: 200 });
  } catch (error) {
    console.log("[whopWebhook] error", { message: String((error && error.message) || error) });
    return Response.json({ ok: false, error: "internal" }, { status: 500 });
  }
}