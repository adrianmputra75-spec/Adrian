import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, errorMessage: ''};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kesalahan saat memuat aplikasi.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <h1 className="text-lg font-bold text-amber-400">
              Gagal Memuat Simulator 3D
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl cursor-pointer transition-colors"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  try {
    createRoot(rootEl).render(
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>,
    );
    (window as Window & {__APP_MOUNTED__?: boolean}).__APP_MOUNTED__ = true;
  } catch (err) {
    console.error('Root mount failed:', err);
    rootEl.innerHTML =
      '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#020617;color:#f1f5f9;font-family:system-ui,sans-serif;padding:24px;text-align:center;"><div style="max-width:420px;background:#0f172a;border:1px solid #1e293b;border-radius:16px;padding:24px;"><h1 style="color:#fbbf24;font-size:18px;margin:0 0 8px;">Gagal Memuat Simulator 3D</h1><p style="color:#cbd5e1;font-size:13px;margin:0 0 16px;">Terjadi kesalahan saat inisialisasi aplikasi.</p><button onclick="window.location.reload()" style="padding:8px 16px;background:#f59e0b;color:#020617;border:none;border-radius:10px;font-weight:700;cursor:pointer;">Muat Ulang</button></div></div>';
  }
}
