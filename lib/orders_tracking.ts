import { listOrdersDelta, Order } from "./api";

export type OrdersTracker = {
  start: () => void;
  stop: () => void;
  getState: () => { orders: Order[]; updatedSince: string | null };
};

export function createOrdersTracker(intervalMs = 5000): OrdersTracker {
  let timer: any = null;
  let inFlight = false;
  let updatedSince: string | null = null;
  let ordersMap = new Map<string, Order>();

  async function tick() {
    if (inFlight) return;
    inFlight = true;
    try {
      const delta = await listOrdersDelta({ updated_since: updatedSince ?? undefined, limit: 100 });
      for (const o of delta.orders) {
        if (o && o.id) ordersMap.set(o.id, o);
      }
      updatedSince = delta.nextUpdatedSince ?? updatedSince;
    } catch {
      // ignore once, will retry
    } finally {
      inFlight = false;
    }
  }

  return {
    start() {
      if (timer) return;
      timer = setInterval(tick, intervalMs);
      // initial load immediately
      void tick();
    },
    stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    },
    getState() {
      return { orders: Array.from(ordersMap.values()).sort((a, b) => a.id.localeCompare(b.id)), updatedSince };
    },
  };
}


