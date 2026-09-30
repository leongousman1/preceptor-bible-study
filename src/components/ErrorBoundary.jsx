import React from 'react';
import { reportClientError } from '@/lib/clientDiagnostics';

// Smallest reusable Error Boundary. Unexpected render errors no longer blank
// the app. Fallback UI is consistent with the product and exposes no stack,
// secret, or private study content.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Capture only the first meaningful component-stack line (component name),
    // never the full stack or any props/state.
    const stackId = info && info.componentStack
      ? info.componentStack.split('\n').map((s) => s.trim()).filter(Boolean)[0]
      : null;
    reportClientError({ category: 'render_error', error, componentStackId: stackId });
  }

  reload = () => { window.location.reload(); };

  goHome = () => { window.location.href = '/'; };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-canvas text-ink font-ui flex items-center justify-center px-4">
          <div className="w-full max-w-md text-center">
            <div className="font-display text-2xl text-gold mb-3">Something went wrong</div>
            <p className="text-ink-muted leading-relaxed mb-6">
              Bible Preceptor encountered an unexpected error. Your saved study data has not been intentionally deleted.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button onClick={this.reload} className="h-10 px-4 rounded-lg bg-gold text-canvas text-sm font-semibold">
                Reload app
              </button>
              <button onClick={this.goHome} className="h-10 px-4 rounded-lg border border-hairline text-sm text-ink hover:bg-surface-hover">
                Return to Bible Reader
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}