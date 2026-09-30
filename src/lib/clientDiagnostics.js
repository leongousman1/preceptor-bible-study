// Privacy-safe first-party client diagnostics. Reuses the existing TelemetryEvent
// storage mechanism (no external service). Emits a controlled `client_error`
// event with minimum, sanitized metadata only.
//
// NEVER includes: note bodies, Saved Knowledge text, Personal Precept
// explanation/reasoning, recall responses, auth tokens, passwords, Whop
// secrets/signatures, API keys, or full request bodies. Arbitrary rejected
// promise reasons are reduced to a safe error name + short message only (no
// object serialization).
import { base44 } from '@/api/base44Client';
import { appParams } from '@/lib/app-params';

const MAX_NAME = 120;
const MAX_MSG = 240;
const MAX_STACK_ID = 200;

let currentUser = null;
let installed = false;
let reporting = false;

// AuthContext pushes the authenticated user here so diagnostics can correlate
// an affected user via a non-sensitive internal id when safely available.
export function setDiagnosticUser(user) {
  currentUser = user || null;
}

const safeStr = (v, max) => {
  if (v == null) return null;
  const s = typeof v === 'string' ? v : String(v);
  const firstLine = s.split('\n')[0];
  return firstLine.slice(0, max) || null;
};

// Reduce any thrown value to a safe { name, message } without serializing
// arbitrary objects.
const reduceError = (err) => {
  if (err == null) return { name: 'Error', message: 'Unknown error' };
  if (typeof err === 'string') return { name: 'Error', message: safeStr(err, MAX_MSG) || 'Unknown error' };
  if (typeof err === 'object') {
    const name = err.name || (err.constructor && err.constructor.name) || 'Error';
    const message = err.message || 'Unknown error';
    return { name: safeStr(name, MAX_NAME) || 'Error', message: safeStr(message, MAX_MSG) || 'Unknown error' };
  }
  return { name: 'Error', message: safeStr(String(err), MAX_MSG) || 'Unknown error' };
};

export function reportClientError({ category = 'window_error', error = null, componentStackId = null } = {}) {
  if (reporting) return; // prevent recursion if the write itself throws synchronously
  reporting = true;
  try {
    const { name, message } = reduceError(error);
    const userId = currentUser && currentUser.id ? currentUser.id : null;
    const env = import.meta.env && import.meta.env.MODE ? import.meta.env.MODE : null;
    base44.entities.TelemetryEvent.create({
      event: 'client_error',
      route: typeof window !== 'undefined' ? window.location.pathname : null,
      error_category: category,
      error_name: name,
      error_message: message,
      component_stack_id: safeStr(componentStackId, MAX_STACK_ID),
      user_id: userId,
      app_id: appParams.appId || null,
      env,
    }).catch((e) => {
      // Diagnostic persistence failed — fall back to console only. Never throw.
      console.error('client_error diagnostic write failed', e?.message || e);
    });
  } catch (e) {
    // Never let the diagnostic path itself crash the app.
    console.error('client_error report failed', e?.message || e);
  } finally {
    reporting = false;
  }
}

// Register window.onerror + unhandledrejection listeners once for the app
// lifetime. Guarded so HMR / re-imports do not double-register.
export function installGlobalErrorHandlers() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener('error', (event) => {
    reportClientError({ category: 'window_error', error: event.error || event.message || 'window_error' });
  });
  window.addEventListener('unhandledrejection', (event) => {
    reportClientError({ category: 'unhandled_rejection', error: event.reason });
  });
}