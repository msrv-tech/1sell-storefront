import { createContext, useContext, useEffect, useMemo, useState } from "react";

type Dict = Record<string, string>;
const ru: Dict = {
  catalog: "Каталог",
  search: "Поиск",
  category: "Категория",
  add_to_cart: "В корзину",
  product: "Товар",
  offers: "Офферы",
  cart: "Корзина",
  back_to_catalog: "← Каталог",
  price: "Цена",
};
const en: Dict = {
  catalog: "Catalog",
  search: "Search",
  category: "Category",
  add_to_cart: "Add to cart",
  product: "Product",
  offers: "Offers",
  cart: "Cart",
  back_to_catalog: "← Catalog",
  price: "Price",
};

type I18nCtx = {
  lang: "ru" | "en";
  setLang: (l: "ru" | "en") => void;
  t: (k: keyof typeof ru) => string;
};

const Ctx = createContext<I18nCtx | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<"ru" | "en">("ru");
  // Restore language from localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("lang");
      if (saved === "ru" || saved === "en") {
        setLang(saved);
      }
    }
  }, []);
  // Persist selected language
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("lang", lang);
    }
  }, [lang]);
  const dict = lang === "ru" ? ru : en;
  const value = useMemo<I18nCtx>(() => ({ lang, setLang, t: (k) => dict[k] || String(k) }), [lang, dict]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("I18nProvider is required");
  return v;
}


