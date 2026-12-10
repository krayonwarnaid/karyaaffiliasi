import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[UI ErrorBoundary]', error);
  }

  handleRecover = () => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-white/80 backdrop-blur-2xl border border-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_32px_rgba(15,23,42,0.06)] text-center flex flex-col items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-100/80 border border-amber-200 flex items-center justify-center text-amber-800">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Terjadi Kendala saat Menampilkan Hasil
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md leading-relaxed">
            Format data dari server sedang kurang lengkap. Silakan muat ulang tampilan dan coba
            klik buat skrip sekali lagi.
          </p>
          <button
            type="button"
            onClick={handleRecoverWithProps(this.handleRecover)}
            className="mt-1 inline-flex items-center gap-2 px-5 min-h-[44px] text-xs font-semibold text-white bg-[#111827] hover:bg-slate-800 rounded-2xl transition-all cursor-pointer active:scale-[0.98]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Coba Lagi</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

function handleRecoverWithProps(fn: () => void) {
  return () => fn();
}
