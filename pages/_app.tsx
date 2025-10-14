import type { AppProps, NextWebVitalsMetric } from "next/app";
import { useEffect, useState } from "react";
import { CartProvider, useCart } from "../lib/cart_context";
import { ToastProvider } from "../lib/toast";
import { I18nProvider, useI18n } from "../lib/i18n";
import Head from "next/head";
import { initSentry, sendWebVital } from "../lib/monitoring";
import "../styles/globals.css";

export default function App({ Component, pageProps }: AppProps) {
  initSentry();
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      const onLoad = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
      window.addEventListener('load', onLoad);
      return () => window.removeEventListener('load', onLoad);
    }
  }, []);
  return (
    <I18nProvider>
      <ToastProvider>
        <CartProvider>
          <TopNav />
          <Head>
            {/* Preconnects for faster third-party origins */}
            {require('react').createElement('link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: '' })}
            {process.env.NEXT_PUBLIC_CORE_API_BASE_URL && require('react').createElement('link', { rel: 'preconnect', href: process.env.NEXT_PUBLIC_CORE_API_BASE_URL })}
            {/* Use createElement in dev to avoid jsxDEV edge in some toolchains */}
            {require('react').createElement('link', { rel: 'manifest', href: '/manifest.json' })}
            {require('react').createElement('meta', { name: 'theme-color', content: '#111827' })}
          </Head>
          <SkipLink />
          <LangSwitcher />
          <main id="main">
            <Component {...pageProps} />
          </main>
        </CartProvider>
      </ToastProvider>
    </I18nProvider>
  );
}

export function reportWebVitals(metric: NextWebVitalsMetric) {
  // Map next metric format to our sender
  void sendWebVital({ name: metric.name, value: metric.value as number, id: metric.id, label: metric.label });
}

function LangSwitcher() {
  const { lang, setLang } = useI18n();
  return (
    <div style={{ position: "fixed", bottom: 12, right: 12, background: "#fff", border: "1px solid #eee", borderRadius: 8, padding: 6 }}>
      <button onClick={() => setLang(lang === "ru" ? "en" : "ru")}>{lang.toUpperCase()}</button>
    </div>
  );
}

function TopNav() {
  const { cart } = useCart();
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    // Read session from localStorage on client
    try {
      const s = (typeof window !== 'undefined') ? window.localStorage.getItem('session') : null;
      if (s) {
        const parsed = JSON.parse(s);
        setEmail(parsed?.email || null);
      }
    } catch {}
  }, []);
  return (
    <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid #eee' }}>
      <a href="/" style={{ textDecoration: 'none', color: 'inherit', fontWeight: 600 }}>1sell</a>
      <nav style={{ display: 'flex', gap: 12 }}>
        <a href="/account" style={{ textDecoration: 'none' }}>{email ? email : 'Войти'}</a>
        <a href="/cart" style={{ textDecoration: 'none' }}>Корзина ({cart.items.length}{cart.total != null ? `, ${cart.total} RUB` : ''})</a>
      </nav>
    </header>
  );
}

function SkipLink() {
  const [focused, setFocused] = useState(false);
  const hidden: React.CSSProperties = { position: "absolute", left: -10000, top: "auto", width: 1, height: 1, overflow: "hidden" };
  const visible: React.CSSProperties = { position: "static", width: "auto", height: "auto" };
  return (
    <a
      href="#main"
      style={focused ? visible : hidden}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      Пропустить к содержимому
    </a>
  );
}


