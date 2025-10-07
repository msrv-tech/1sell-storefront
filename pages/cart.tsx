import { useState } from "react";
import { useCart } from "../lib/cart_context";
import { createOrder } from "../lib/api";

export default function CartPage() {
  const { cart, update, remove, clear } = useCart();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const total = cart.items.reduce((s, i) => s + i.qty * 1, 0);

  async function checkout() {
    setLoading(true);
    setMessage(null);
    try {
      const order = await createOrder({ items: cart.items.map((i) => ({ sku: i.productId, qty: i.qty })) as any });
      setMessage(`Заказ создан: ${order.id}`);
      clear();
    } catch (e: any) {
      setMessage(`Ошибка: ${String(e?.message || e)}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 16 }}>
      <h1>Корзина</h1>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {cart.items.map((i) => (
          <li key={i.productId} style={{ display: "flex", gap: 8, alignItems: "center", padding: 8, borderBottom: "1px solid #eee" }}>
            <div style={{ flex: 1 }}>{i.title}</div>
            <input type="number" min={1} value={i.qty} onChange={(e) => update(i.productId, Math.max(1, parseInt(e.target.value, 10) || 1))} style={{ width: 80 }} />
            <button onClick={() => remove(i.productId)}>Удалить</button>
          </li>
        ))}
      </ul>
      <div style={{ marginTop: 12 }}>Итого позиций: {total}</div>
      <button onClick={checkout} disabled={loading || cart.items.length === 0} style={{ marginTop: 12 }}>
        {loading ? "Оформление..." : "Оформить заказ"}
      </button>
      {message && <p style={{ marginTop: 12 }}>{message}</p>}
    </div>
  );
}


