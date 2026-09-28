import { useEffect, useState, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import AccessRequired from '@/components/AccessRequired';

const Loading = () => (
  <div className="fixed inset-0 flex items-center justify-center bg-canvas">
    <div className="w-8 h-8 border-4 border-hairline border-t-gold rounded-full animate-spin" />
  </div>
);

// EntitlementGate — the second gate after authentication. Renders the
// protected Study Workspace only when the trusted backend verdict
// (checkEntitlement) says the user is entitled. On a negative verdict or
// verification failure it fails closed and renders a recoverable screen.
// Authority: ONLY the checkEntitlement backend function (which reads the
// server-controlled WhopEntitlement record). No localStorage/URL/flags.
export default function EntitlementGate() {
  const [state, setState] = useState('loading'); // loading | entitled | not_entitled | error
  const [detail, setDetail] = useState(null);

  const check = useCallback(async () => {
    setState('loading');
    try {
      const res = await base44.functions.invoke('checkEntitlement', {});
      // functions.invoke may return either the raw payload or an axios-style
      // wrapper ({ data }). Normalize to the verdict payload.
      const verdict = (res && (res.data || res)) || {};
      if (verdict.entitled === true) {
        setState('entitled');
        setDetail(null);
      } else if (verdict.entitled === false) {
        setState('not_entitled');
        setDetail(verdict);
      } else {
        // Unexpected shape — treat as verification failure (fail closed).
        setState('error');
        setDetail(verdict);
      }
    } catch (e) {
      setState('error');
      setDetail({ error: String((e && e.message) || e) });
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  if (state === 'entitled') return <Outlet />;
  if (state === 'loading') return <Loading />;
  return (
    <AccessRequired
      mode={state === 'error' ? 'error' : 'not_entitled'}
      detail={detail}
      onRetry={check}
    />
  );
}