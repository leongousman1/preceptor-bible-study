import React, { createContext, useContext, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

const EntitlementContext = createContext(null);

// EntitlementProvider — the single trusted source for the server-side
// entitlement verdict (checkEntitlement). Stores { entitled, plan, status,
// loading, error }. The plan is resolved server-side from the admin-only
// WhopEntitlement record; the client never trusts a client-writable plan.
// Placed above StudyProvider so the capacity layer can read the plan.
export function EntitlementProvider({ children }) {
  const { isAuthenticated, authChecked } = useAuth();
  const [verdict, setVerdict] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const check = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await base44.functions.invoke('checkEntitlement', {});
      const v = (res && (res.data || res)) || {};
      setVerdict(v);
    } catch (e) {
      setError(String((e && e.message) || e));
      setVerdict(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authChecked) return;
    if (!isAuthenticated) { setVerdict(null); setLoading(false); return; }
    check();
  }, [authChecked, isAuthenticated]);

  return (
    <EntitlementContext.Provider value={{
      verdict: verdict || {},
      plan: (verdict && verdict.plan) || null,
      entitled: !!(verdict && verdict.entitled),
      loading,
      error,
      recheck: check,
    }}>
      {children}
    </EntitlementContext.Provider>
  );
}

export const useEntitlement = () => {
  const ctx = useContext(EntitlementContext);
  if (!ctx) throw new Error('useEntitlement must be used within an EntitlementProvider');
  return ctx;
};