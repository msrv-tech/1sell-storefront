import type { WebVital } from "../monitoring";

// Глобальное хранилище в памяти, чтобы избежать подключения реальной БД в примере
type StoredMetricsState = {
  items: Array<WebVital & { ts: number }>;
};

const GLOBAL_KEY = "__1SELL_WEB_VITALS__";

function getState(): StoredMetricsState {
  const globalScope = globalThis as typeof globalThis & {
    [GLOBAL_KEY]?: StoredMetricsState;
  };
  if (!globalScope[GLOBAL_KEY]) {
    globalScope[GLOBAL_KEY] = { items: [] };
  }
  return globalScope[GLOBAL_KEY]!;
}

export function persistWebVital(metric: WebVital & { ts: number }) {
  getState().items.push(metric);
}

export function listPersistedWebVitals() {
  return [...getState().items];
}

export function resetWebVitalsStorage() {
  getState().items.length = 0;
}

