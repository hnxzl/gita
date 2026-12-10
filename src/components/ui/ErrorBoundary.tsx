import { Component, type ReactNode } from 'react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Intentionally suppress raw stack traces from end users in production.
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-alabaster-grey p-6">
          <div className="w-full max-w-md rounded-2xl border border-[#CCC6BE] bg-[#FCFBF9] p-6 text-center shadow-card">
            <h1 className="text-lg font-semibold text-espresso">Terjadi Kesalahan Tampilan</h1>
            <p className="mt-2 text-sm text-[#6E6760]">
              Halaman mengalami kendala tak terduga. Silakan muat ulang aplikasi untuk melanjutkan.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Button onClick={() => window.location.reload()}>Muat Ulang</Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
