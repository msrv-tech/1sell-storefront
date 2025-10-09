import { useEffect, useState } from "react";
import { getSession, setSession, Session } from "../lib/session";
import { listOrdersDelta, Order } from "../lib/api";
import { createOrdersTracker } from "../lib/orders_tracking";

export default function AccountPage() {
  const [session, setSess] = useState<Session>(null);
  const [email, setEmail] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [tracking, setTracking] = useState(false);
  const [tracker] = useState(() => createOrdersTracker(4000));

  useEffect(() => { setSess(getSession()); }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    const s: Session = { email };
    setSession(s);
    setSess(s);
  }

  function logout() {
    setSession(null);
    setSess(null);
    setOrders([]);
    tracker.stop();
    setTracking(false);
  }

  async function loadOrders() {
    const delta = await listOrdersDelta({ limit: 50 });
    setOrders(delta.orders);
  }

  function toggleTracking() {
    if (!tracking) {
      tracker.start();
      setTracking(true);
    } else {
      tracker.stop();
      setTracking(false);
    }
  }

  useEffect(() => {
    if (!tracking) return;
    const id = setInterval(() => {
      const { orders: all } = tracker.getState();
      setOrders(all);
    }, 1500);
    return () => clearInterval(id);
  }, [tracking, tracker]);

  if (!session) {
    return (
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <h1>Вход</h1>
        <form onSubmit={login}>
          <label htmlFor="email-input" style={{ display: "none" }}>Email</label>
          <input id="email-input" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: 320, padding: 8 }} />
          <button type="submit" style={{ marginLeft: 8 }}>Войти</button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1>Личный кабинет</h1>
        <button onClick={logout}>Выйти</button>
      </div>
      <div>Вы вошли как: {session.email}</div>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button onClick={loadOrders}>Загрузить заказы</button>
        <button onClick={toggleTracking}>{tracking ? "Остановить трекинг" : "Включить трекинг"}</button>
      </div>
      <ul style={{ listStyle: "none", padding: 0, marginTop: 12 }}>
        {orders.map((o) => (
          <li key={o.id} style={{ borderBottom: "1px solid #eee", padding: 8 }}>
            #{o.id} — {o.status} — {o.total}
          </li>
        ))}
      </ul>
    </div>
  );
}


