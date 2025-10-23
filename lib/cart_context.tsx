import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { Cart, readCart, writeCart, addToCart, removeFromCart, setQty } from "./cart";
import { cartClient, ServerCart, ServerCartItem } from "./cart_client";
import { useToast } from "./toast";

type CartContextValue = {
  cart: Cart;
  add: (p: { productId: string; title: string; qty?: number; price?: number }) => Promise<void>;
  remove: (productId: string) => Promise<void>;
  update: (productId: string, qty: number) => Promise<void>;
  clear: () => Promise<void>;
  isLoading: boolean;
};

const Ctx = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart>({ items: [] });
  const [isLoading, setIsLoading] = useState(false);
  const { show } = useToast();

  // Удаляем старую логику localStorage - теперь используем только cookie-first подход
  // useEffect(() => { setCart(readCart()); }, []);
  // useEffect(() => { writeCart(cart); }, [cart]);
  

  const loadCartFromServer = useCallback(async () => {
    try {
      const response = await cartClient.getCart();
      if (response.data) {
        // Преобразуем серверную корзину в локальную
        setCart({
          items: response.data.items.map(i => ({
            productId: i.offer_id,
            title: i.title || `Товар ${i.offer_id}`,
            qty: i.qty,
            price: i.price
          })),
          total: response.data.total
        });
      }
    } catch (e) {
      console.error('Failed to load cart from server:', e);
    }
  }, []);

  useEffect(() => { 
    loadCartFromServer();
  }, [loadCartFromServer]);

  const value = useMemo<CartContextValue>(() => ({
    cart,
    isLoading,
    add: async ({ productId, title, qty = 1, price }) => {
      setIsLoading(true);

      try {
        // Сначала попробуем загрузить offers для product_id
        // Если productId - это offer_id, то offers будет пустым
        let offerId = productId;
        
        // Загружаем offers только на клиенте через fetch
        if (typeof window !== 'undefined') {
          try {
            const res = await fetch(`/api/catalog/offers?product_id=${encodeURIComponent(productId)}`);
            if (res.ok) {
              const offers = await res.json();
              if (Array.isArray(offers) && offers.length > 0) {
                // Если нашли offers, используем первый
                offerId = offers[0].id || offers[0].sku || productId;
                // Используем цену из offer, если не передана явно
                if (price === undefined && offers[0].price?.amount) {
                  price = offers[0].price.amount;
                }
              }
            }
          } catch (e) {
            // Если не удалось загрузить offers, считаем что productId - это уже offer_id
            console.warn('Failed to load offers for product:', productId, e);
          }
        }

        // Оптимистичное обновление UI (используем offerId для ключа)
        setCart((c) => addToCart(c, { productId: offerId, title, qty, price }));

        const currentQty = cart.items.find(i => i.productId === offerId)?.qty || 0;
        const response = await cartClient.addItem({ 
          offer_id: offerId, 
          title, 
          qty: currentQty + qty, 
          price 
        });

        if (!response.data) {
          throw new Error(response.error || 'Failed to add item to cart');
        }
        
        // Перезагружаем корзину с сервера после успешного добавления
        await loadCartFromServer();
        
        show({ type: 'success', text: 'Добавлено в корзину' });
      } catch (e) {
        console.error('Failed to add item to cart:', e);
        show({ type: 'error', text: 'Ошибка при добавлении в корзину' });
        // Откатываем изменения при ошибке
        setCart((c) => {
          const item = c.items.find(i => i.productId === productId);
          if (item && item.qty > qty) {
            return setQty(c, productId, item.qty - qty);
          } else {
            return removeFromCart(c, productId);
          }
        });
      } finally {
        setIsLoading(false);
      }
    },
    remove: async (productId) => {
      // Сохраняем для возможного отката
      const prevItem = cart.items.find(i => i.productId === productId);
      
      // Оптимистичное обновление UI
      setCart((c) => removeFromCart(c, productId));
      setIsLoading(true);

      try {
        const response = await cartClient.removeItem(productId);
        if (!response.error) {
          show({ type: 'success', text: 'Товар удален из корзины' });
          // Перезагружаем корзину с сервера после успешного удаления
          await loadCartFromServer();
        } else {
          throw new Error(response.error);
        }
      } catch (e) {
        console.error('Failed to remove item from cart:', e);
        show({ type: 'error', text: 'Ошибка при удалении из корзины' });
        // Откатываем удаление при ошибке
        if (prevItem) {
          setCart((c) => addToCart(c, prevItem));
        }
      } finally {
        setIsLoading(false);
      }
    },
    update: async (productId, qty) => {
      // Сохраняем для возможного отката
      const prevQty = cart.items.find(i => i.productId === productId)?.qty || 0;
      
      // Оптимистичное обновление UI
      setCart((c) => setQty(c, productId, qty));
      setIsLoading(true);

      try {
        const response = await cartClient.updateItemQuantity(productId, qty);
        if (!response.error) {
          show({ type: 'success', text: 'Количество обновлено' });
          // Перезагружаем корзину с сервера после успешного обновления
          await loadCartFromServer();
        } else {
          throw new Error(response.error);
        }
      } catch (e) {
        console.error('Failed to update item quantity:', e);
        show({ type: 'error', text: 'Ошибка при изменении количества' });
        // Откатываем изменение при ошибке
        setCart((c) => setQty(c, productId, prevQty));
      } finally {
        setIsLoading(false);
      }
    },
    clear: async () => {
      setIsLoading(true);
      try {
        const response = await cartClient.clearCart();
        if (!response.error) {
          setCart({ items: [] });
          show({ type: 'success', text: 'Корзина очищена' });
        } else {
          throw new Error(response.error);
        }
      } catch (e) {
        console.error('Failed to clear cart:', e);
        show({ type: 'error', text: 'Ошибка при очистке корзины' });
      } finally {
        setIsLoading(false);
      }
    },
  }), [cart, isLoading, show]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("CartProvider is required");
  return v;
}
