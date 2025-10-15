import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { Cart, readCart, writeCart, addToCart, removeFromCart, setQty } from "./cart";
import { 
  ensureCartId, 
  serverCartDeleteItem, 
  serverCartLoad, 
  serverCartSyncItem,
  CartError 
} from "./cart_server";
import { useToast } from "./toast";

type CartContextValue = {
  cart: Cart;
  add: (p: { productId: string; title: string; qty?: number; price?: number }) => Promise<void>;
  remove: (productId: string) => Promise<void>;
  update: (productId: string, qty: number) => Promise<void>;
  clear: () => void;
  isLoading: boolean;
};

const Ctx = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart>({ items: [] });
  const [isLoading, setIsLoading] = useState(false);
  const { show } = useToast();

  useEffect(() => { setCart(readCart()); }, []);
  useEffect(() => { writeCart(cart); }, [cart]);
  
  const handleCartError = (error: CartError) => {
    let message = error.message;
    let type: 'error' | 'info' | 'success' = 'error';

    switch (error.code) {
      case 'unauthorized':
        message = 'Требуется авторизация для работы с корзиной';
        break;
      case 'forbidden':
        message = 'Нет прав для выполнения операции';
        break;
      case 'conflict':
        message = 'Корзина была изменена. Обновите страницу';
        type = 'info';
        break;
      case 'validation':
        message = error.details?.message || 'Некорректные данные';
        break;
      default:
        message = 'Ошибка при работе с корзиной';
    }

    show({ type, text: message });
  };

  const loadCartFromServer = useCallback(async () => {
    try {
      const serverCart = await serverCartLoad();
      if (serverCart) {
        // Преобразуем серверную корзину в локальную
        setCart({
          items: serverCart.items.map(i => ({
            productId: (i as any).offer_id || i.productId || '', // Используем offer_id из Core API
            title: i.title || `Товар ${(i as any).offer_id || i.productId}`,
            qty: i.qty,
            price: i.price
          })),
          total: serverCart.total
        });
      }
    } catch (e) {
      if (e instanceof CartError) {
        handleCartError(e);
      }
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
        await serverCartSyncItem({ 
          productId: offerId, 
          title, 
          qty: currentQty + qty, 
          price 
        });
        
        // Перезагружаем корзину с сервера после успешного добавления
        await loadCartFromServer();
        
        show({ type: 'success', text: 'Добавлено в корзину' });
      } catch (e) {
        if (e instanceof CartError) {
          handleCartError(e);
          // Откатываем изменения при ошибке
          setCart((c) => {
            const item = c.items.find(i => i.productId === productId);
            if (item && item.qty > qty) {
              return setQty(c, productId, item.qty - qty);
            } else {
              return removeFromCart(c, productId);
            }
          });
        }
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
        await serverCartDeleteItem(productId);
        // Перезагружаем корзину с сервера после успешного удаления
        await loadCartFromServer();
      } catch (e) {
        if (e instanceof CartError) {
          handleCartError(e);
          // Откатываем удаление при ошибке
          if (prevItem) {
            setCart((c) => addToCart(c, prevItem));
          }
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
        const item = cart.items.find(i => i.productId === productId);
        if (item) {
          await serverCartSyncItem({ 
            productId, 
            title: item.title, 
            qty, 
            price: item.price 
          });
          // Перезагружаем корзину с сервера после успешного обновления
          await loadCartFromServer();
        }
      } catch (e) {
        if (e instanceof CartError) {
          handleCartError(e);
          // Откатываем изменение при ошибке
          setCart((c) => setQty(c, productId, prevQty));
        }
      } finally {
        setIsLoading(false);
      }
    },
    clear: () => setCart({ items: [] }),
  }), [cart, isLoading, show]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("CartProvider is required");
  return v;
}
