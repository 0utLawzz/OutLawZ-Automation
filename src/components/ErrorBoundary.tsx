import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0B0A0B] p-6 text-[#F3F0EA]">
          <div className="w-full max-w-lg rounded-xl border border-[#D4A857]/30 bg-[#141214] p-8">
            <div className="flex items-center gap-3 text-[#D4A857]">
              <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden="true" />
              <h1 className="font-display text-xl font-bold text-[#F3F0EA]">
                Application Interrupted
              </h1>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#C8C0B4]">
              A view encountered an unexpected runtime error. Reload the view or return to the homepage.
            </p>
            <p className="mt-4 rounded-lg border border-white/10 bg-[#0B0A0B] p-3 font-mono text-xs text-[#A8A095] break-all">
              {this.state.errorMessage}
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4A857] px-4 py-2 text-sm font-semibold text-[#0B0A0B]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reload</span>
              </button>
              <a
                href="/"
                className="inline-flex min-h-[42px] items-center rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-[#F3F0EA]"
              >
                Return Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
