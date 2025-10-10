import type { AppProps } from "next/app";
import { CartProvider } from "../lib/cart_context";
import { ToastProvider } from "../lib/toast";
import { I18nProvider, useI18n } from "../lib/i18n";
import Head from "next/head";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <I18nProvider>
      <ToastProvider>
        <CartProvider>
          <Head>
            <link rel="manifest" href="/manifest.json" />
            <meta name="theme-color" content="#111827" />
          </Head>
          <a href="#main" style={{ position: "absolute", left: -10000, top: "auto", width: 1, height: 1, overflow: "hidden", focus: { position: "static", width: "auto", height: "auto" } as any }}>Пропустить к содержимому</a>
          <LangSwitcher />
          <main id="main">
            <Component {...pageProps} />
          </main>
        </CartProvider>
      </ToastProvider>
    </I18nProvider>
  );
}

function LangSwitcher() {
  const { lang, setLang } = useI18n();
  return (
    <div style={{ position: "fixed", bottom: 12, right: 12, background: "#fff", border: "1px solid #eee", borderRadius: 8, padding: 6 }}>
      <button onClick={() => setLang(lang === "ru" ? "en" : "ru")}>{lang.toUpperCase()}</button>
    </div>
  );
}


