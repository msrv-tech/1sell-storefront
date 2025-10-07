import { useState } from "react";
import { createOrder, Order } from "../lib/api";

export default function CheckoutPage() {
  const [itemsJson, setItemsJson] = useState('[{"sku":"demo","qty":1}]');
  const [result, setResult] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    let items: Array<Record<string, unknown>> = [];
    try {
      items = JSON.parse(itemsJson);
      if (!Array.isArray(items)) throw new Error("items should be array");
    } catch (err: any) {
      setError("Неверный JSON items");
      return;
    }
    setLoading(true);
    try {
      const order = await createOrder({ items });
      setResult(order);
    } catch (err: any) {
      setError(String(err?.message || err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: 16 }}>
      <h1>Чекаут</h1>
      <form onSubmit={submit}>
        <label style={{ display: "block", marginBottom: 8 }}>Items (JSON)</label>
        <textarea
          rows={6}
          style={{ width: "100%", fontFamily: "monospace", padding: 8 }}
          value={itemsJson}
          onChange={(e) => setItemsJson(e.target.value)}
        />
        <button type="submit" disabled={loading} style={{ marginTop: 12, padding: "8px 12px" }}>
          {loading ? "Отправка..." : "Создать заказ"}
        </button>
      </form>
      {error && <p style={{ color: "#b00" }}>Ошибка: {error}</p>}
      {result && (
        <pre style={{ marginTop: 12, background: "#f7f7f7", padding: 12 }}>{JSON.stringify(result, null, 2)}</pre>
      )}
    </div>
  );
}


