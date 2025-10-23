declare module "@sentry/nextjs" {
  export type SentryInitOptions = {
    dsn: string;
    environment?: string;
    tracesSampleRate?: number;
  };

  export type SentryEvent = {
    message?: string;
    level?: string;
    tags?: Record<string, string>;
    contexts?: Record<string, unknown>;
    timestamp?: number;
  };

  export function init(options: SentryInitOptions): void;
  export function captureEvent(event: SentryEvent): void;
}

