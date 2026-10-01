import { base44 } from '@/api/base44Client';

// Beta telemetry: persists events to the TelemetryEvent entity (the configured
// storage destination). A single serial queue preserves event order and
// prevents duplicate-create races. Telemetry never blocks the study flow and
// never carries private study content (note bodies, precept explanations,
// passwords, tokens).
let chain = Promise.resolve();

export function track(event, props = {}) {
  chain = chain.then(async () => {
    try {
      await base44.entities.TelemetryEvent.create({
        event,
        route: window.location.pathname,
        ref: props.ref ?? null,
        from_ref: props.from_ref ?? null,
        to_ref: props.to_ref ?? null,
        subject_id: props.subject_id ?? null,
        chain_id: props.chain_id ?? null,
        result_type: props.result_type ?? null,
        result_count: props.result_count ?? null,
        worldview_topic_id: props.worldview_topic_id ?? null,
        worldview_claim_id: props.worldview_claim_id ?? null,
        evidence_type: props.evidence_type ?? null,
        stance: props.stance ?? null,
      });
    } catch (e) {
      console.warn('telemetry track failed', event, e?.message || e);
    }
  });
  return chain;
}