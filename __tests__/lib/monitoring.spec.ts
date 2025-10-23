import type { Mock } from "jest-mock";

jest.mock("@sentry/nextjs", () => ({
  init: jest.fn(),
  captureEvent: jest.fn(),
}));

describe("monitoring", () => {
  let Sentry: { init: Mock; captureEvent: Mock };

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    delete process.env.NEXT_PUBLIC_SENTRY_DSN;
    delete process.env.NEXT_PUBLIC_METRICS_ENDPOINT;
    delete process.env.NEXT_PUBLIC_APP_ENV;
    delete process.env.SENTRY_DSN;
    Sentry = require("@sentry/nextjs");
  });

  afterEach(() => {
    delete (global as Record<string, unknown>).fetch;
  });

  it("не инициализирует Sentry без DSN", async () => {
    const { initSentry } = await import("../../lib/monitoring");
    initSentry();
    expect(Sentry.init).not.toHaveBeenCalled();
  });

  it("инициализирует Sentry с указанным DSN", async () => {
    process.env.NEXT_PUBLIC_SENTRY_DSN = "https://example.ingest.sentry.io/1";
    process.env.NEXT_PUBLIC_APP_ENV = "production";
    const { initSentry } = await import("../../lib/monitoring");
    initSentry();
    expect(Sentry.init).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn: "https://example.ingest.sentry.io/1",
        environment: "production",
      }),
    );
  });

  it("отправляет web-vital в API и Sentry", async () => {
    process.env.NEXT_PUBLIC_SENTRY_DSN = "https://example.ingest.sentry.io/1";
    process.env.NEXT_PUBLIC_METRICS_ENDPOINT = "/api/metrics/webvitals";
    const fetchMock = jest.fn().mockResolvedValue({ ok: true });
    (global as unknown as { fetch: typeof fetch }).fetch = fetchMock;
    const { initSentry, sendWebVital } = await import("../../lib/monitoring");
    initSentry();
    await sendWebVital({ name: "CLS", value: 0.1, id: "metric-1", label: "web-vital" });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/metrics/webvitals",
      expect.objectContaining({
        method: "POST",
      }),
    );
    expect(Sentry.captureEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "web-vital",
        tags: expect.objectContaining({ name: "CLS" }),
      }),
    );
  });
});

