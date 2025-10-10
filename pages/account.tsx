import { useEffect, useState } from "react";
import { getSession, setSession, Session } from "../lib/session";
import { listOrdersDelta, Order } from "../lib/api";
import type { Address, PaymentMethod } from "../lib/account_store";
import { createOrdersTracker } from "../lib/orders_tracking";

export default function AccountPage() {
  const [session, setSess] = useState<Session>(null);
  const [email, setEmail] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [adrLine1, setAdrLine1] = useState("");
  const [adrCity, setAdrCity] = useState("");
  const [adrCountry, setAdrCountry] = useState("");
  const [pmLast4, setPmLast4] = useState("");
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

      <h2 style={{ marginTop: 24 }}>Адреса доставки</h2>
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        <input placeholder="Строка адреса" value={adrLine1} onChange={(e) => setAdrLine1(e.target.value)} />
        <input placeholder="Город" value={adrCity} onChange={(e) => setAdrCity(e.target.value)} />
        <input placeholder="Страна" value={adrCountry} onChange={(e) => setAdrCountry(e.target.value)} />
        <button onClick={async () => {
          const r = await fetch('/api/account/addresses', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ line1: adrLine1, city: adrCity, country: adrCountry }) });
          const a = await r.json(); setAddresses((prev) => [...prev, a]); setAdrLine1(""); setAdrCity(""); setAdrCountry("");
        }}>Добавить</button>
      </div>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {addresses.map((a) => (
          <li key={a.id} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: 6, borderBottom: '1px solid #eee' }}>
            <span>{a.line1}, {a.city}, {a.country} {a.isDefault ? '(по умолчанию)' : ''}</span>
            <button onClick={async () => { await fetch('/api/account/addresses?id=' + a.id, { method: 'PATCH' }); setAddresses((prev) => prev.map(x => ({ ...x, isDefault: x.id === a.id }))); }}>Сделать по умолчанию</button>
            <button onClick={async () => { await fetch('/api/account/addresses?id=' + a.id, { method: 'DELETE' }); setAddresses((prev) => prev.filter(x => x.id !== a.id)); }}>Удалить</button>
          </li>
        ))}
      </ul>

      <h2 style={{ marginTop: 24 }}>Платёжные методы</h2>
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        <input placeholder="Последние 4 цифры" value={pmLast4} onChange={(e) => setPmLast4(e.target.value)} />
        <button onClick={async () => {
          const r = await fetch('/api/account/payment_methods', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'card', last4: pmLast4 }) });
          const m = await r.json(); setMethods((prev) => [...prev, m]); setPmLast4("");
        }}>Добавить карту</button>
      </div>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {methods.map((m) => (
          <li key={m.id} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: 6, borderBottom: '1px solid #eee' }}>
            <span>Карта **** {m.last4} {m.isDefault ? '(по умолчанию)' : ''}</span>
            <button onClick={async () => { await fetch('/api/account/payment_methods?id=' + m.id, { method: 'PATCH' }); setMethods((prev) => prev.map(x => ({ ...x, isDefault: x.id === m.id }))); }}>Сделать по умолчанию</button>
            <button onClick={async () => { await fetch('/api/account/payment_methods?id=' + m.id, { method: 'DELETE' }); setMethods((prev) => prev.filter(x => x.id !== m.id)); }}>Удалить</button>
          </li>
        ))}
      </ul>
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


