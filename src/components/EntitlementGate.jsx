import { Outlet } from 'react-router-dom';
import { useEntitlement } from '@/lib/EntitlementContext';
import AccessRequired from '@/components/AccessRequired';

const Loading = () => (
  <div className="fixed inset-0 flex items-center justify-center bg-canvas">
    <div className="w-8 h-8 border-4 border-hairline border-t-gold rounded-full animate-spin" />
  </div>
);

// EntitlementGate — the second gate after authentication. Renders the protected
// Study Workspace only when the trusted backend verdict (checkEntitlement, held
// in EntitlementContext) says the user is entitled. On a negative verdict or
// verification failure it fails closed and renders a recoverable screen.
// Authority: ONLY the checkEntitlement backend function (which reads the
// server-controlled WhopEntitlement record). No localStorage/URL/flags.
export default function EntitlementGate() {
  const { entitled, loading, verdict, recheck } = useEntitlement();
  if (entitled) return <Outlet />;
  if (loading) return <Loading />;
  return (
    <AccessRequired
      mode={verdict && verdict.entitled === false ? 'not_entitled' : 'error'}
      detail={verdict}
      onRetry={recheck}
    />
  );
}