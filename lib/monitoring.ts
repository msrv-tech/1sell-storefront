// Минимальное описание методов SDK, чтобы избежать прямой зависимости в рантайме
// (в тестах и при наличии пакета будет использоваться реальный SDK)
type SentryModule = {
  init: (options: {
    dsn: string;
    environment?: string;
    tracesSampleRate?: number;
  }) => void;
  captureEvent: (event: {
    message?: string;
    level?: string;
    tags?: Record<string, string>;
    contexts?: Record<string, unknown>;
    timestamp?: number;
  }) => void;
};

const APP_ENV = (process.env.NEXT_PUBLIC_APP_ENV ?? process.env.APP_ENV ?? process.env.NODE_ENV ?? "development").toLowerCase();
const IS_BROWSER = typeof window !== "undefined";

function resolveEnv(keys: string[]): string | undefined {
  for (const key of keys) {
    const value = process.env[key as keyof NodeJS.ProcessEnv];
    if (value) {
      return value;
    }
  }
  return undefined;
}

const sentryDsn = resolveEnv(
  IS_BROWSER
    ? [
        `NEXT_PUBLIC_SENTRY_DSN_${APP_ENV.toUpperCase()}`,
        "NEXT_PUBLIC_SENTRY_DSN",
      ]
    : [
        `SENTRY_DSN_${APP_ENV.toUpperCase()}`,
        "SENTRY_DSN",
        `NEXT_PUBLIC_SENTRY_DSN_${APP_ENV.toUpperCase()}`,
        "NEXT_PUBLIC_SENTRY_DSN",
      ],
);

const tracesSampleRate = Number(
  resolveEnv(
    IS_BROWSER
      ? ["NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE"]
      : ["SENTRY_TRACES_SAMPLE_RATE", "NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE"],
  ) ?? "0",
);

export const monitoringConfig = {
  environment: APP_ENV,
  sentryDsn,
  tracesSampleRate,
  metricsEndpoint:
    process.env.NEXT_PUBLIC_METRICS_ENDPOINT ??
    (APP_ENV === "production" || APP_ENV === "staging"
      ? "/api/metrics/webvitals"
      : "/api/metrics/webvitals"),
};

let sentryInstance: SentryModule | null | undefined;
let sentryInitialized = false;

function loadSentry(): SentryModule | null {
  if (sentryInstance !== undefined) {
    return sentryInstance;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const module = require("@sentry/nextjs") as SentryModule;
    sentryInstance = module;
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("Sentry SDK не найден, мониторинг отключён", error);
    }
    sentryInstance = null;
  }
  return sentryInstance;
}

// Инициализируем Sentry только один раз и только при наличии DSN
export function initSentry() {
  if (sentryInitialized) {
    return;
  }
  if (!monitoringConfig.sentryDsn) {
    return;
  }
  const sentry = loadSentry();
  if (!sentry) {
    return;
  }
  sentry.init({
    dsn: monitoringConfig.sentryDsn,
    environment: monitoringConfig.environment,
    tracesSampleRate: monitoringConfig.tracesSampleRate,
  });
  sentryInitialized = true;
}

export type WebVital = {
  name: string;
  value: number;
  id: string;
  label?: string;
  ts?: number;
};

export function forwardWebVitalToSentry(metric: WebVital) {
  if (!monitoringConfig.sentryDsn) {
    return;
  }
  const sentry = loadSentry();
  if (!sentry || !sentryInitialized) {
    return;
  }
  try {
    sentry.captureEvent({
      message: "web-vital",
      level: "info",
      tags: {
        name: metric.name,
        id: metric.id,
        label: metric.label ?? "", // Пустая строка, чтобы избежать undefined
      },
      contexts: {
        metric: {
          value: metric.value,
          ts: metric.ts ?? Date.now(),
        },
      },
      timestamp: Date.now() / 1000,
    });
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("Не удалось отправить web-vital в Sentry", error);
    }
  }
}

export async function sendWebVital(metric: WebVital) {
  const payload = { ...metric, ts: metric.ts ?? Date.now() };
  forwardWebVitalToSentry(payload);
  try {
    const endpoint = monitoringConfig.metricsEndpoint;
    if (!endpoint) {
      return;
    }
    const options: RequestInit = {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    };
    await fetch(endpoint, options);
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("Не удалось отправить web-vital в API", error);
    }
  }
}

