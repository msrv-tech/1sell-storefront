import { useRouter } from "next/router";
import { useEffect, useState } from "react";

export default function ProviderPayPage() {
  const router = useRouter();
  const { token } = router.query as { token?: string };
  const [confirming, setConfirming] = useState(false);

  async function confirm() {
    if (!token) return;
    setConfirming(true);
    try {
      await fetch('/api/payments/provider/confirm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) });
      const ret = router.query.return_url ? String(router.query.return_url) : '/checkout';
      await router.replace(ret + (ret.includes('?') ? '&' : '?') + 'paid=1');
    } finally {
      setConfirming(false);
    }
  }

  useEffect(() => {
    // auto confirm for demo after mount
    if (token) void confirm();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
      <h1>Оплата у провайдера</h1>
      <p>Токен: {token}</p>
      <button onClick={confirm} disabled={confirming}>{confirming ? 'Подтверждаем...' : 'Подтвердить'}</button>
    </div>
  );
}


