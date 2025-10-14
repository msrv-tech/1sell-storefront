import { useCart } from "../lib/cart_context";
import { Container } from "../components/Container";
import { Button } from "../components/Button";
import Head from "next/head";
import { useMemo, useState } from "react";
import { applyPromo } from "../lib/cart_server";

export default function CartPage() {
  const { cart, update, remove, clear } = useCart();
  const items = cart.items;
  const total = useMemo(() => cart.total ?? items.reduce((s, i) => s + (i.price || 0) * i.qty, 0), [cart, items]);
  const [promo, setPromo] = useState("");
  const [discount, setDiscount] = useState<number>(0);
  const finalTotal = Math.max(0, total - discount);

  return (
    <Container>
      <Head>
        <title>Корзина — 1sell</title>
        <meta name="description" content="Содержимое вашей корзины" />
        <link rel="canonical" href="/cart" />
      </Head>
      <h1>Корзина</h1>
      {items.length === 0 ? (
        <p>Корзина пуста</p>
      ) : (
        <div className="sf-card" style={{ display: "grid", gap: 12 }}>
          {items.map((i) => (
            <div key={i.productId} style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", gap: 8, alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 600 }}>{i.title}</div>
                {typeof i.price === "number" ? <small>{i.price} ₽ за шт.</small> : null}
              </div>
              <input
                type="number"
                min={1}
                max={999}
                value={i.qty}
                onChange={(e) => update(i.productId, Math.max(1, Math.min(999, parseInt(e.target.value || "1", 10))))}
                aria-label={`Количество для ${i.title}`}
                style={{ width: 72 }}
              />
              <div style={{ textAlign: "right", minWidth: 100 }}>
                {typeof i.price === "number" ? (i.price * i.qty).toFixed(2) : "—"} ₽
              </div>
              <Button onClick={() => remove(i.productId)}>Удалить</Button>
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, alignItems: 'center' }}>
            <input value={promo} onChange={(e) => setPromo(e.target.value)} placeholder="Промокод" aria-label="Промокод" />
            <Button onClick={async () => { try { const r = await applyPromo(promo); setDiscount(r.discount); } catch { setDiscount(0); } }}>Применить</Button>
            {discount > 0 && <small style={{ color: '#16a34a' }}>Скидка: {discount.toFixed(2)} ₽</small>}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #e5e7eb", paddingTop: 12 }}>
            <div style={{ fontWeight: 600 }}>Итого</div>
            <div style={{ fontWeight: 700 }}>{finalTotal.toFixed(2)} ₽</div>
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <Button onClick={() => clear()}>Очистить</Button>
            <a href="/checkout" className="sf-button sf-button--primary" aria-label="Перейти к оформлению">Оформить заказ</a>
          </div>
        </div>
      )}
    </Container>
  );
}
