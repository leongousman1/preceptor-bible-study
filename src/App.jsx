import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import { StudyProvider } from '@/lib/StudyContext';
import { EntitlementProvider } from '@/lib/EntitlementContext';
import { ReadingPlanProvider } from '@/lib/useReadingPlan';
import AppLayout from '@/components/layout/AppLayout';
import Study from '@/pages/Study';
import Library from '@/pages/Library';
import CrossRefIndex from '@/pages/CrossRefIndex';
import Notes from '@/pages/Notes';
import Settings from '@/pages/Settings';
import AdminFeedback from '@/pages/AdminFeedback';
import AdminContent from '@/pages/AdminContent';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import ProtectedRoute from '@/components/ProtectedRoute';
import EntitlementGate from '@/components/EntitlementGate';
// Add page imports here
import WorldviewHome from '@/pages/WorldviewHome';
import WorldviewTopicPage from '@/pages/WorldviewTopicPage';
import WorldviewClaimPage from '@/pages/WorldviewClaimPage';
import DailyReading from '@/pages/DailyReading';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route element={<EntitlementGate />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Study />} />
            <Route path="/read" element={<DailyReading />} />
            <Route path="/worldview" element={<WorldviewHome />} />
            <Route path="/worldview/:topicSlug" element={<WorldviewTopicPage />} />
            <Route path="/worldview/:topicSlug/:claimId" element={<WorldviewClaimPage />} />
            <Route path="/library" element={<Library />} />
            <Route path="/cross-references" element={<CrossRefIndex />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
        <Route element={<AppLayout />}>
          <Route path="/admin/feedback" element={<AdminFeedback />} />
          <Route path="/admin/content" element={<AdminContent />} />
        </Route>
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <EntitlementProvider>
            <StudyProvider>
              <ReadingPlanProvider>
                <AuthenticatedApp />
              </ReadingPlanProvider>
            </StudyProvider>
          </EntitlementProvider>
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App