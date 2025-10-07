import type { AppProps } from "next/app";
import { CartProvider } from "../lib/cart_context";
import { ToastProvider } from "../lib/toast";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ToastProvider>
      <CartProvider>
        <Component {...pageProps} />
      </CartProvider>
    </ToastProvider>
  );
}


