import { useEffect, useMemo, useState } from "react";
import { getSession, setSession, Session } from "../lib/session";
import { listOrdersDelta, Order } from "../lib/api";
import type { Address, PaymentMethod } from "../lib/account_store";
import { useToast } from "../lib/toast";
import { createOrdersTracker } from "../lib/orders_tracking";
import useSWR from 'swr'
import { mergeCartWithUser } from "../lib/cart_server";
import Header from "../components/Header";

export default function AccountPage() {
  const [session, setSess] = useState<Session>(null);
  const [email, setEmail] = useState("");
  const emailValid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [adrLine1, setAdrLine1] = useState("");
  const [adrCity, setAdrCity] = useState("");
  const [adrCountry, setAdrCountry] = useState("");
  const [pmLast4, setPmLast4] = useState("");
  const [tab, setTab] = useState<'orders'|'addresses'|'methods'>('orders');
  const { show } = useToast();
  const [tracking, setTracking] = useState(false);
  const [tracker] = useState(() => createOrdersTracker(4000));
  const { data: lastOrder } = useSWR(session ? '/api/orders/last' : null, async () => {
    const r = await fetch('/api/orders?limit=1');
    const arr = await r.json();
    return Array.isArray(arr) ? arr[0] : null;
  })

  useEffect(() => { setSess(getSession()); }, []);
  // OAuth callback via URL param
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const usp = new URLSearchParams(window.location.search);
    const oe = usp.get('oauth_email');
    if (oe && !session) {
      const s: Session = { email: oe };
      setSession(s);
      setSess(s);
      show({ type: 'success', text: 'Вход через Google выполнен' });
      // merge guest cart → user
      mergeCartWithUser(oe).catch(() => {});
      usp.delete('oauth_email');
      const url = `${window.location.pathname}${usp.toString() ? '?' + usp.toString() : ''}${window.location.hash}`;
      window.history.replaceState(null, '', url);
    }
  }, [session, show]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { show({ type: 'error', text: 'Неверный email' }); return; }
    const s: Session = { email };
    setSession(s);
    setSess(s);
    show({ type: 'success', text: 'Вход выполнен' });
    mergeCartWithUser(email).catch(() => {});
  }

  function logout() {
    setSession(null);
    setSess(null);
    setOrders([]);
    tracker.stop();
    setTracking(false);
  }

  useEffect(() => {
    const usp = new URLSearchParams(typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : '');
    const t = (usp.get('tab') as any) || 'orders';
    if (t === 'addresses' || t === 'methods' || t === 'orders') setTab(t);
  }, []);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const usp = new URLSearchParams(); usp.set('tab', tab);
      window.location.hash = usp.toString();
    }
  }, [tab]);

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
      <>
        <Header />
        
        <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
          <h1>Вход / Регистрация</h1>
        <p style={{ color: '#555', marginTop: 4 }}>Введите email; при отсутствии аккаунта он будет создан.</p>
        <form onSubmit={login}>
          <label htmlFor="email-input" style={{ display: "none" }}>Email</label>
          <input id="email-input" placeholder="email@example.com" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: 320, padding: 8, borderColor: email && !emailValid ? '#b00' : undefined }} />
          <button type="submit" style={{ marginLeft: 8 }} disabled={!emailValid}>Продолжить</button>
          {!emailValid && email && <div style={{ color: '#b00', marginTop: 6 }}>Введите валидный email</div>}
        </form>
        <div style={{ marginTop: 12 }}>
          <button onClick={() => {
            if (typeof window !== 'undefined') {
              const ret = window.location.origin + '/account';
              window.location.href = '/api/auth/google/start?return=' + encodeURIComponent(ret);
            }
          }}>Войти через Google</button>
          <button style={{ marginLeft: 8 }} onClick={() => {
            if (typeof window !== 'undefined') {
              const ret = window.location.origin + '/account';
              window.location.href = '/api/auth/vk/start?return=' + encodeURIComponent(ret);
            }
          }}>Войти через VK</button>
        </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      
      <div style={{ maxWidth: 900, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1>Личный кабинет</h1>
        <button onClick={logout}>Выйти</button>
      </div>
      <div>Вы вошли как: {session.email}</div>
      <nav style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button onClick={() => setTab('orders')} aria-pressed={tab==='orders'}>Заказы</button>
        <button onClick={() => setTab('addresses')} aria-pressed={tab==='addresses'}>Адреса</button>
        <button onClick={() => setTab('methods')} aria-pressed={tab==='methods'}>Платёжные методы</button>
      </nav>

      {tab === 'orders' && (
        <div>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button onClick={loadOrders}>Загрузить заказы</button>
            <button onClick={toggleTracking}>{tracking ? "Остановить трекинг" : "Включить трекинг"}</button>
          </div>
          <ul style={{ listStyle: "none", padding: 0, marginTop: 12 }}>
            {orders.map((o) => (
              <li key={o.id} style={{ borderBottom: "1px solid #eee", padding: 8 }}>
                <a href={`/orders/${o.id}`} style={{ textDecoration: 'none' }}>#{o.id}</a> — {o.status} — {o.total}
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'addresses' && (<>
      <h2 style={{ marginTop: 24 }}>Адреса доставки</h2>
      <div style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
        <input placeholder="Строка адреса" value={adrLine1} onChange={(e) => setAdrLine1(e.target.value)} />
        <input placeholder="Город" value={adrCity} onChange={(e) => setAdrCity(e.target.value)} />
        <input placeholder="Страна" value={adrCountry} onChange={(e) => setAdrCountry(e.target.value)} />
        <button disabled={!adrLine1 || !adrCity || !adrCountry} onClick={async () => {
          const r = await fetch('/api/account/addresses', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ line1: adrLine1, city: adrCity, country: adrCountry }) });
          const a = await r.json(); setAddresses((prev) => [...prev, a]); setAdrLine1(""); setAdrCity(""); setAdrCountry(""); show({ type: 'success', text: 'Адрес добавлен' });
        }}>Добавить</button>
      </div>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {addresses.map((a) => (
          <li key={a.id} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: 6, borderBottom: '1px solid #eee' }}>
            <span>{a.line1}, {a.city}, {a.country} {a.isDefault ? '(по умолчанию)' : ''}</span>
            <button onClick={async () => { await fetch('/api/account/addresses?id=' + a.id, { method: 'PATCH' }); setAddresses((prev) => prev.map(x => ({ ...x, isDefault: x.id === a.id }))); show({ type: 'success', text: 'Адрес по умолчанию обновлён' }); }}>Сделать по умолчанию</button>
            <button onClick={async () => { await fetch('/api/account/addresses?id=' + a.id, { method: 'DELETE' }); setAddresses((prev) => prev.filter(x => x.id !== a.id)); show({ type: 'success', text: 'Адрес удалён' }); }}>Удалить</button>
          </li>
        ))}
      </ul>
      </>)}

      {tab === 'methods' && (<>
      <h2 style={{ marginTop: 24 }}>Платёжные методы</h2>
      <div style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
        <input placeholder="Последние 4 цифры" value={pmLast4} onChange={(e) => setPmLast4(e.target.value)} style={{ borderColor: pmLast4 && !/^[0-9]{4}$/.test(pmLast4) ? '#b00' : undefined }} />
        <button disabled={!/^[0-9]{4}$/.test(pmLast4)} onClick={async () => {
          const r = await fetch('/api/account/payment_methods', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'card', last4: pmLast4 }) });
          const m = await r.json(); setMethods((prev) => [...prev, m]); setPmLast4(""); show({ type: 'success', text: 'Карта добавлена' });
        }}>Добавить карту</button>
        {pmLast4 && !/^[0-9]{4}$/.test(pmLast4) && <div style={{ color: '#b00' }}>Введите последние 4 цифры</div>}
      </div>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {methods.map((m) => (
          <li key={m.id} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: 6, borderBottom: '1px solid #eee' }}>
            <span>Карта **** {m.last4} {m.isDefault ? '(по умолчанию)' : ''}</span>
            <button onClick={async () => { await fetch('/api/account/payment_methods?id=' + m.id, { method: 'PATCH' }); setMethods((prev) => prev.map(x => ({ ...x, isDefault: x.id === m.id }))); show({ type: 'success', text: 'Метод по умолчанию обновлён' }); }}>Сделать по умолчанию</button>
            <button onClick={async () => { await fetch('/api/account/payment_methods?id=' + m.id, { method: 'DELETE' }); setMethods((prev) => prev.filter(x => x.id !== m.id)); show({ type: 'success', text: 'Метод удалён' }); }}>Удалить</button>
          </li>
        ))}
      </ul>
      </>)}
      <ul style={{ listStyle: "none", padding: 0, marginTop: 12 }}>
        {orders.map((o) => (
          <li key={o.id} style={{ borderBottom: "1px solid #eee", padding: 8 }}>
            #{o.id} — {o.status} — {o.total}
          </li>
        ))}
      </ul>
      </div>
    </>
  );
}


