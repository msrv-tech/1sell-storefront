import type { NextApiRequest, NextApiResponse } from "next";
import { createMocks } from "../../__mocks__/node-mocks-http";
import type { Mock } from "jest-mock";

jest.mock("@sentry/nextjs", () => ({
  init: jest.fn(),
  captureEvent: jest.fn(),
}));

describe("/api/metrics/webvitals", () => {
  let handler: (req: NextApiRequest, res: NextApiResponse) => Promise<void>;
  let Sentry: { init: Mock; captureEvent: Mock };

  beforeEach(async () => {
    jest.resetModules();
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_APP_ENV = "staging";
    process.env.SENTRY_DSN = "https://example.ingest.sentry.io/server";
    const module = await import("../../pages/api/metrics/webvitals");
    handler = module.default;
    Sentry = require("@sentry/nextjs");
    const storeModule = await import("../../lib/server/metrics-store");
    storeModule.resetWebVitalsStorage();
  });

  afterEach(async () => {
    const storeModule = await import("../../lib/server/metrics-store");
    storeModule.resetWebVitalsStorage();
    delete process.env.NEXT_PUBLIC_APP_ENV;
    delete process.env.SENTRY_DSN;
  });

  it("сохраняет web-vital и возвращает подтверждение", async () => {
    const { req, res } = createMocks({
      method: "POST",
      body: { name: "LCP", value: 1234, id: "metric-2", label: "web-vital" },
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(202);
    expect(res._getJSONData()).toEqual({ status: "accepted" });

    const storeModule = await import("../../lib/server/metrics-store");
    expect(storeModule.listPersistedWebVitals()).toEqual([
      expect.objectContaining({ name: "LCP", id: "metric-2" }),
    ]);
    expect(Sentry.init).toHaveBeenCalled();
    expect(Sentry.captureEvent).toHaveBeenCalled();
  });

  it("отклоняет неверный метод", async () => {
    const { req, res } = createMocks({ method: "GET" });
    await handler(req, res);
    expect(res._getStatusCode()).toBe(405);
    expect(res._getJSONData()).toEqual({ error: "Method Not Allowed" });
  });
});

