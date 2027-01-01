import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { parseFirestoreUserMessage } from '../lib/firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: parseFirestoreUserMessage(error),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('AushadhPraman boundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-8">
            <div className="flex items-center gap-3 text-[#B91C1C] mb-4">
              <ShieldAlert className="w-6 h-6 shrink-0" strokeWidth={1.5} />
              <h1 className="font-display text-xl font-bold text-[#0C4A6E]">
                Registry View Interrupted
              </h1>
            </div>
            <p className="text-sm text-[#334155] leading-relaxed mb-6">
              {this.state.message || 'An unexpected error occurred while loading this page.'}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-semibold bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] transition-colors whitespace-nowrap cursor-pointer"
              >
                Reload Page
              </button>
              <a
                href="/"
                className="px-4 py-2 text-sm font-semibold border border-[#EADFCF] bg-[#FFFDF9] text-[#0C4A6E] rounded-md hover:bg-[#E0F2FE] hover:border-[#BAE6FD] transition-colors whitespace-nowrap"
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
