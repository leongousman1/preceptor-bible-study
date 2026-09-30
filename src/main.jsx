import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'
import { installGlobalErrorHandlers } from '@/lib/clientDiagnostics'
import ErrorBoundary from '@/components/ErrorBoundary'

installGlobalErrorHandlers();

ReactDOM.createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
)