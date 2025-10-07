import { useEffect, useState } from "react";
import { getSession, setSession, Session } from "../lib/session";
import { listOrdersDelta, Order } from "../lib/api";

export default function AccountPage() {
  const [session, setSess] = useState<Session>(null);
  const [email, setEmail] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);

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
  }

  async function loadOrders() {
    const delta = await listOrdersDelta({ limit: 50 });
    setOrders(delta.orders);
  }

  if (!session) {
    return (
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <h1>Вход</h1>
        <form onSubmit={login}>
          <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: 320, padding: 8 }} />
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
      <button onClick={loadOrders} style={{ marginTop: 12 }}>Загрузить заказы</button>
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


