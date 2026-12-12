import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Uncaught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="grid min-h-dvh content-center bg-background px-4 py-16 sm:px-6 lg:px-16">
          <div role="alert" className="w-full max-w-xl">
            <AlertTriangle className="h-6 w-6 text-destructive" aria-hidden="true" />
            <h1 className="mt-6 font-display text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">Something went wrong</h1>
            <pre className="mt-6 max-h-40 overflow-auto border-l-2 border-destructive bg-secondary px-4 py-3 text-left font-mono text-sm text-foreground">
              {this.state.error?.message}
            </pre>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex min-h-12 items-center rounded-xl bg-primary px-6 font-semibold text-primary-foreground transition-colors duration-[120ms] hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:translate-y-px"
              >
                Try again
              </button>
              <a
                href="/"
                className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 transition-colors duration-[120ms] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Go home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
