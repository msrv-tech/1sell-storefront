import { createContext, useContext, useMemo, useState } from "react";

type Dict = Record<string, string>;
const ru: Dict = {
  catalog: "Каталог",
  search: "Поиск",
  category: "Категория",
  add_to_cart: "В корзину",
  product: "Товар",
  offers: "Офферы",
  cart: "Корзина",
};
const en: Dict = {
  catalog: "Catalog",
  search: "Search",
  category: "Category",
  add_to_cart: "Add to cart",
  product: "Product",
  offers: "Offers",
  cart: "Cart",
};

type I18nCtx = {
  lang: "ru" | "en";
  setLang: (l: "ru" | "en") => void;
  t: (k: keyof typeof ru) => string;
};

const Ctx = createContext<I18nCtx | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<"ru" | "en">("ru");
  const dict = lang === "ru" ? ru : en;
  const value = useMemo<I18nCtx>(() => ({ lang, setLang, t: (k) => dict[k] || String(k) }), [lang, dict]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("I18nProvider is required");
  return v;
}


