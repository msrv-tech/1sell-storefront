import { createContext, useContext, useEffect, useMemo, useState } from "react";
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
  useEffect(() => { void ensureCartId(); }, []);
  useEffect(() => { writeCart(cart); }, [cart]);
  
  useEffect(() => { 
    (async () => {
      try {
        const serverCart = await serverCartLoad();
        if (serverCart && serverCart.items.length > 0) {
          // не замещаем локальную корзину, только подтягиваем цены, если их нет
          setCart((c) => {
            const merged = c.items.map((i) => {
              const srv = serverCart.items.find(s => s.productId === i.productId);
              return srv && typeof srv.price === 'number' && i.price == null ? { ...i, price: srv.price } : i;
            });
            return { items: merged, total: merged.reduce((s, i) => s + (i.price || 0) * i.qty, 0) };
          });
        }
      } catch (e) {
        if (e instanceof CartError) {
          handleCartError(e);
        }
      }
    })(); 
  }, []);

  const handleCartError = (error: CartError) => {
    let message = error.message;
    let type: 'error' | 'warning' = 'error';

    switch (error.code) {
      case 'unauthorized':
        message = 'Требуется авторизация для работы с корзиной';
        break;
      case 'forbidden':
        message = 'Нет прав для выполнения операции';
        break;
      case 'conflict':
        message = 'Корзина была изменена. Обновите страницу';
        type = 'warning';
        break;
      case 'validation':
        message = error.details?.message || 'Некорректные данные';
        break;
      default:
        message = 'Ошибка при работе с корзиной';
    }

    show({ type, text: message });
  };

  const value = useMemo<CartContextValue>(() => ({
    cart,
    isLoading,
    add: async ({ productId, title, qty = 1, price }) => {
      // Оптимистичное обновление UI
      setCart((c) => addToCart(c, { productId, title, qty, price }));
      setIsLoading(true);

      try {
        const currentQty = cart.items.find(i => i.productId === productId)?.qty || 0;
        await serverCartSyncItem({ 
          productId, 
          title, 
          qty: currentQty + qty, 
          price 
        });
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
