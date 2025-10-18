import { useEffect, useState } from "react";
import { listOrdersDelta, Order } from "../lib/api";
import { getSession } from "../lib/session";
import { useRouter } from "next/router";
import Header from "../components/Header";

export default function OrdersDeltaPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [updatedSince, setUpdatedSince] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadMore() {
    setLoading(true);
    setError(null);
    try {
      const res = await listOrdersDelta({ updated_since: updatedSince || undefined, limit: 50 });
      setOrders((prev) => [...prev, ...res.orders]);
      if (res.nextUpdatedSince) setUpdatedSince(res.nextUpdatedSince);
    } catch (e: any) {
      setError(String(e?.message || e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const s = getSession();
    if (!s) {
      router.replace('/account');
      return;
    }
    void loadMore();
  }, [router]);

  return (
    <>
      <Header />
      
      <div style={{ maxWidth: 900, margin: "0 auto", padding: 16 }}>
        <h1>Дельта заказов</h1>
      <button onClick={loadMore} disabled={loading} style={{ marginBottom: 12 }}>
        {loading ? "Загрузка..." : "Загрузить ещё"}
      </button>
      {error && <p style={{ color: "#b00" }}>Ошибка: {error}</p>}
      <ul style={{ listStyle: "none", padding: 0 }}>
        {orders.map((o) => (
          <li key={o.id} style={{ borderBottom: "1px solid #eee", padding: 8 }}>
            <div>#{o.id} — {o.status} — {o.total}</div>
          </li>
        ))}
      </ul>
      </div>
    </>
  );
}


