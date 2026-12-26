import { Component, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err) { console.error('UI crash', err); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="shell">
        <main className="app">
          <section className="card">
            <h1>Krikbuzz Live</h1>
            <p role="alert">Something went wrong. Please refresh the page.</p>
            <button onClick={() => location.reload()}>Refresh</button>
          </section>
        </main>
      </div>
    );
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
// production only, so the dev server is never confused by stale caches
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('service worker failed', e));
  });
}