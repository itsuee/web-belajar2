import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Lembar Belajar render boundary caught:', error, info.componentStack);
  }

  private handleResetView = () => {
    this.setState({ hasError: false });
  };

  private handleReloadPage = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-md glass-reading rounded-3xl p-7 text-center space-y-4">
            <h1 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
              Sebentar ya, tampilannya perlu dirapikan ulang
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Ada bagian halaman yang sempat tersendat. Datamu tetap aman—yuk pulihkan tampilan supaya kamu bisa lanjut belajar dengan tenang.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleResetView}
                className="btn-editorial inline-flex items-center justify-center gap-2 glass-accent-surface text-sm font-medium min-h-[44px] px-5 py-2.5 rounded-2xl cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Coba Pulihkan</span>
              </button>
              <button
                type="button"
                onClick={this.handleReloadPage}
                className="btn-editorial inline-flex items-center justify-center bg-white/80 hover:bg-white border border-white text-[var(--text-primary)] text-sm font-medium min-h-[44px] px-5 py-2.5 rounded-2xl cursor-pointer"
              >
                <span>Muat Ulang Halaman</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
