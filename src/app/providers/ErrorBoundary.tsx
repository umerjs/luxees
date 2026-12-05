"use client";

import * as Sentry from "@sentry/react";
import { Component, ErrorInfo, ReactNode } from "react";
import { logger } from "@/shared/lib/logger";
import { Button } from "@/shared/ui/button";
import { AlertCircle, RefreshCw } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
  isChunkError: boolean;
}

function isChunkLoadError(error: Error): boolean {
  const msg = error?.message ?? "";
  return (
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Importing a module script failed") ||
    msg.includes("Unable to preload CSS for") ||
    msg.includes("error loading dynamically imported module") ||
    // Vite / Rollup chunk hash mismatch
    (error?.name === "TypeError" && msg.includes("import"))
  );
}

const CHUNK_RELOAD_KEY = "luxee:chunk_reload";

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, isChunkError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    const isChunkError = isChunkLoadError(error);

    // Auto-reload once on chunk errors (handles stale SW / new deployment)
    if (
      typeof window !== "undefined" &&
      isChunkError &&
      !sessionStorage.getItem(CHUNK_RELOAD_KEY)
    ) {
      sessionStorage.setItem(CHUNK_RELOAD_KEY, "1");
      if ("caches" in window) {
        caches
          .keys()
          .then((name) => Promise.all(name.map((n) => caches.delete(n))))
          .then(() => globalThis.location.reload());
      } else {
        globalThis.location.reload();
      }
    }

    return { hasError: true, error, isChunkError };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    Sentry.captureException(error, {
      contexts: {
        react: { componentStack: errorInfo.componentStack },
      },
    });

    logger.error("Error caught by boundary", error, {
      componentStack: errorInfo.componentStack,
    });
  }

  handleReset = () => {
    sessionStorage.removeItem(CHUNK_RELOAD_KEY);
    this.setState({ hasError: false, error: undefined, isChunkError: false });
  };

  handleReload = () => {
    if ("caches" in window) {
      caches
        .keys()
        .then((names) => Promise.all(names.map((n) => caches.delete(n))))
        .then(() => globalThis.location.reload());
    } else {
      globalThis.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      if (this.state.isChunkError) {
        return (
          <div className="min-h-screen flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-card text-card-foreground border border-border rounded-lg shadow-lg p-6 text-center">
              <RefreshCw className="w-16 h-16 text-primary mx-auto mb-4" />
              <h1 className="text-2xl font-bold mb-2">Update available</h1>
              <p className="text-muted-foreground mb-6">
                A new version of the app is available. Reload to get the latest
                version.
              </p>
              <Button onClick={this.handleReload} className="w-full">
                <RefreshCw className="mr-2 h-4 w-4" />
                Reload app
              </Button>
            </div>
          </div>
        );
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-card text-card-foreground border border-border rounded-lg shadow-lg p-6 text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Something went wrong</h1>
            <p className="text-muted-foreground mb-6">
              We've been notified and are working on a fix. Please try
              refreshing the page.
            </p>
            {process.env.NODE_ENV === "development" && this.state.error && (
              <div className="mb-4 p-4 bg-secondary rounded text-left text-sm">
                <p className="font-mono text-red-600">
                  {this.state.error.message}
                </p>
              </div>
            )}
            <div className="flex gap-3 justify-center">
              <Button onClick={this.handleReset} variant="outline">
                Try again
              </Button>
              <Button onClick={() => (window.location.href = "/")}>
                Go home
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const SentryErrorBoundary = Sentry.withErrorBoundary(ErrorBoundary, {
  fallback: (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-xl font-semibold mb-2">Unexpected Error</h2>
        <p className="text-muted-foreground">Please refresh the page</p>
      </div>
    </div>
  ),
  showDialog: false,
});

export default SentryErrorBoundary;
