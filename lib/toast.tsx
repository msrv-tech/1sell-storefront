import { createContext, useCallback, useContext, useMemo, useState } from "react";

export type Toast = { id: number; type: "info" | "error" | "success"; text: string };

type ToastContextValue = {
  show: (t: Omit<Toast, "id">) => void;
};

const Ctx = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const show = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    const text =
      typeof t.text === "string"
        ? t.text
        : t.text == null
          ? ""
          : (() => {
              try {
                if (typeof t.text === "object") {
                  return JSON.stringify(t.text);
                }
                return String(t.text);
              } catch {
                return String(t.text);
              }
            })();
    setItems((prev) => [...prev, { id, ...t, text }]);
    setTimeout(() => setItems((prev) => prev.filter((i) => i.id !== id)), 3500);
  }, []);

  const value = useMemo<ToastContextValue>(() => ({ show }), [show]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div role="region" aria-label="Уведомления" aria-live="polite" aria-atomic="true" style={{ position: "fixed", top: 16, right: 16, display: "flex", flexDirection: "column", gap: 8, zIndex: 1000 }}>
        {items.map((i) => (
          <div role="status" key={i.id} style={{ padding: "8px 12px", borderRadius: 8, color: "#fff", background: i.type === "error" ? "#c0392b" : i.type === "success" ? "#27ae60" : "#34495e", boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }}>
            {i.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const v = useContext(Ctx);
  if (!v) throw new Error("ToastProvider is required");
  return v;
}


