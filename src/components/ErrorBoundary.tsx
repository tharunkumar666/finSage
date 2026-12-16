import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';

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
      // Rendered outside the router, so the home link stays a plain anchor.
      return (
        <div className="grid min-h-dvh content-center bg-background px-4 py-16 sm:px-6 lg:px-16">
          <div role="alert" className="w-full max-w-xl">
            <span className="grid h-12 w-12 place-items-center rounded-control border border-border bg-error-soft text-error" aria-hidden="true">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <h1 className="mt-6 text-[length:var(--text-display-s)]">Something went wrong</h1>
            {this.state.error?.message && (
              <FieldError className="mt-6 rounded-control border border-border bg-card px-4 py-3">
                <code className="whitespace-pre-wrap break-words font-figure text-sm text-foreground">{this.state.error.message}</code>
              </FieldError>
            )}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button type="button" size="lg" onClick={() => window.location.reload()}>
                Try again
              </Button>
              <a
                href="/"
                className="inline-flex min-h-11 min-w-11 items-center font-medium text-foreground underline decoration-border underline-offset-4 transition-[text-decoration-color] duration-micro hover:decoration-signal hover:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
