// Sentry stub (no-op) to keep API stable
export function initSentry() {
  if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
    // Here would be real Sentry.init({...})
    // For now, do nothing to avoid external dependency
  }
}

export type WebVital = {
  name: string;
  value: number;
  id: string;
  label?: string;
};

export async function sendWebVital(metric: WebVital) {
  try {
    await fetch('/api/metrics/webvitals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...metric, ts: Date.now() })
    });
  } catch {
    // ignore
  }
}


