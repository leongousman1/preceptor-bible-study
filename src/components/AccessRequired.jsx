import { Lock, ShieldAlert, RefreshCw, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/AuthContext';

// Configure this when the real Whop purchase / manage-access URL is ready.
// Left intentionally empty so we never hardcode a fake checkout.
const WHOP_MANAGE_URL = '';

// AccessRequired — recoverable screen shown when an authenticated user is
// not entitled (or when the entitlement verdict could not be verified).
// It never exposes protected study content and never deletes any data.
export default function AccessRequired({ mode = 'not_entitled', detail, onRetry }) {
  const isError = mode === 'error';
  const { logout } = useAuth();

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink font-ui flex items-center justify-center px-4" data-access-build="logout-v2">
      <div className="w-full max-w-md text-center">
        <p className="text-xs text-gold/70 mb-4">Access screen v2</p>
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gold-muted border border-gold/30 mb-6">
          {isError ? (
            <ShieldAlert className="w-8 h-8 text-gold" />
          ) : (
            <Lock className="w-8 h-8 text-gold" />
          )}
        </div>

        <h1 className="font-display text-3xl text-ink mb-3">
          {isError ? 'Unable to Verify Access' : 'Active Access Required'}
        </h1>

        <p className="text-ink-muted leading-relaxed mb-2">
          {isError
            ? 'We could not verify your access right now. Your account and all your study data are safe.'
            : 'An active membership is required to use the Bible Preceptor Study Workspace.'}
        </p>
        <p className="text-ink-muted leading-relaxed mb-8">
          {isError
            ? 'Please retry in a moment. If the problem persists, contact support.'
            : 'Your account and study data are preserved — reactivating access restores everything.'}
        </p>

        <Button
          onClick={onRetry}
          className="bg-gold text-canvas hover:bg-gold/90 font-medium px-6"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Retry access check
        </Button>

        <div className="mt-6">
          <Button
            onClick={() => logout()}
            variant="outline"
            className="border-hairline text-ink hover:bg-surface-hover font-medium px-6"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sign out
          </Button>
        </div>

        {WHOP_MANAGE_URL && (
          <div className="mt-6">
            <a
              href={WHOP_MANAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-gold hover:underline"
            >
              Manage your access
            </a>
          </div>
        )}

        {/* Hidden diagnostic for admins; never exposed in UI. */}
        {detail && (
          <input
            type="hidden"
            readOnly
            value={JSON.stringify(detail)}
            data-entitlement-detail
          />
        )}
      </div>
    </div>
  );
}