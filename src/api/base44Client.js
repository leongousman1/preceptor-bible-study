import { createClient } from '@base44/sdk';
import { appParams } from '@/lib/app-params';

const { appId, token, functionsVersion, appBaseUrl } = appParams;

export const base44 = createClient({
  appId,
  token,
  functionsVersion,
  serverUrl: '',
  appBaseUrl
});

// Phase 2B direct-client RLS acceptance test: expose the SDK on window so the
// ordinary (non-admin) user can run entity mutations from the browser console.
// No privilege change — uses only the signed-in user's own token. Remove after acceptance.
if (typeof window !== 'undefined') window.base44 = base44;