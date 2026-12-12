import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from '@/app/App';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { desktopBridge } from '@/lib/desktop-bridge';
import '@/styles/index.css';

window.addEventListener('error', (event) => {
  void desktopBridge.reportRendererError({
    message: event.message || 'Unhandled window error',
    source: event.filename || 'window.error',
    stack: event.error instanceof Error ? event.error.stack : undefined,
  });
});

window.addEventListener('unhandledrejection', (event) => {
  const reason =
    event.reason instanceof Error
      ? event.reason.message
      : String(event.reason ?? 'Unhandled promise rejection');
  void desktopBridge.reportRendererError({
    message: reason,
    source: 'window.unhandledrejection',
    stack: event.reason instanceof Error ? event.reason.stack : undefined,
  });
});

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Không tìm thấy phần tử #root trong index.html');
}

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
