export type Session = { email: string; token?: string } | null;
const KEY = "sf_session_v1";
const EVENT = "sf-session-changed";

const broadcast = (session: Session) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { session } }));
};

export function getSession(): Session {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (s && typeof s === "object" && typeof (s as any).email === "string") return s;
    return null;
  } catch {
    return null;
  }
}

export function setSession(s: Session): void {
  if (typeof window === "undefined") return;
  if (!s) {
    window.localStorage.removeItem(KEY);
  } else {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  }
  broadcast(s);
}

export const sessionEventName = EVENT;


